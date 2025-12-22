import { Router, Request, Response } from 'express';
import { LLMService } from '../services/llmService';
import { validateChatMessage, handleValidationErrors } from '../middleware/validation';
import { createConversationRepo } from '../repositories/conversationRepo.factory';

export function createChatRouter(llmService: LLMService): Router {
  const router = Router();
  const repo = createConversationRepo();

  router.post(
    '/message',
    validateChatMessage,
    handleValidationErrors,
    async (req: Request, res: Response) => {
      try {
        const { message, sessionId } = req.body;

        const validation = LLMService.validateMessage(message);
        if (!validation.valid) {
          return res.status(400).json({ error: validation.error });
        }

        const messageToProcess = validation.truncated || message;
        let conversationId = sessionId;

        if (!conversationId) {
          conversationId = await repo.createConversation();
        } else {
          const conversation = await repo.getConversation(conversationId);
          if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
          }
        }

        await repo.addMessage(conversationId, 'user', messageToProcess);

        const conversation = await repo.getConversation(conversationId);
        
        // Map Firestore messages to format expected by LLMService
        const history = (conversation?.messages || []).map((msg) => ({
          text: msg.content,
          sender: msg.role === 'user' ? 'customer' : 'support',
        }));

        const aiReply = await llmService.generateReply(messageToProcess, history);

        await repo.addMessage(conversationId, 'assistant', aiReply);

        const updatedConversation = await repo.getConversation(conversationId);

        res.json({
          reply: aiReply,
          sessionId: conversationId,
          chatName: updatedConversation?.name,
          ...(validation.truncated && {
            warning: validation.error,
          }),
        });
      } catch (error: any) {
        console.error('❌ Chat error:', error);
        res.status(500).json({
          error: error.message || 'Failed to process message',
        });
      }
    }
  );

  router.get('/history/:sessionId', async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;

      const conversation = await repo.getConversation(sessionId);
      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }

      res.json({
        sessionId,
        chatName: conversation.name,
        messages: conversation.messages.map((msg) => ({
          sender: msg.role === 'user' ? 'user' : 'ai',
          text: msg.content,
          timestamp: msg.timestamp ? new Date(msg.timestamp.toMillis()).toISOString() : new Date().toISOString(),
        })),
      });
    } catch (error: any) {
      console.error('❌ History error:', error);
      res.status(500).json({
        error: 'Failed to retrieve conversation history',
      });
    }
  });

  router.get('/list', async (req: Request, res: Response) => {
    try {
      const conversations = await repo.listConversations();

      const result = conversations.map((conv) => ({
        id: conv.id,
        name: conv.name || 'Chat',
        createdAt: conv.createdAt.toMillis?.() || new Date().getTime(),
        updatedAt: conv.updatedAt.toMillis?.() || new Date().getTime(),
      }));

      res.json({ conversations: result });
    } catch (error: any) {
      console.error('❌ List error:', error);
      res.status(500).json({
        error: 'Failed to retrieve conversations',
      });
    }
  });

  return router;
}

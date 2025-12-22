import { Router, Request, Response } from 'express';
import { LLMService } from '../services/llmService';
import { validateChatMessage, handleValidationErrors } from '../middleware/validation';
import {
  createConversation,
  getConversation,
  addMessage,
  type Conversation,
} from '../repositories/conversationRepo';

export function createChatRouter(llmService: LLMService): Router {
  const router = Router();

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
          conversationId = await createConversation();
        } else {
          const conversation = await getConversation(conversationId);
          if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
          }
        }

        await addMessage(conversationId, 'user', messageToProcess);

        const conversation: Conversation | null = await getConversation(conversationId);
        
        // Map Firestore messages to format expected by LLMService
        const history = (conversation?.messages || []).map((msg) => ({
          text: msg.content,
          sender: msg.role === 'user' ? 'customer' : 'support',
        }));

        const aiReply = await llmService.generateReply(messageToProcess, history);

        await addMessage(conversationId, 'assistant', aiReply);

        res.json({
          reply: aiReply,
          sessionId: conversationId,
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

      const conversation: Conversation | null = await getConversation(sessionId);
      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }

      res.json({
        sessionId,
        messages: conversation.messages.map((msg) => ({
          sender: msg.role,
          text: msg.content,
          timestamp: conversation.updatedAt,
        })),
      });
    } catch (error: any) {
      console.error('❌ History error:', error);
      res.status(500).json({
        error: 'Failed to retrieve conversation history',
      });
    }
  });

  return router;
}

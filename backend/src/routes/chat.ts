import { Router, Request, Response } from 'express';
import { ConversationRepository, MessageRepository } from '../db/repositories';
import { LLMService } from '../services/llmService';
import { Database } from '../db/database';
import { validateChatMessage, handleValidationErrors } from '../middleware/validation';

export function createChatRouter(db: Database, llmService: LLMService): Router {
  const router = Router();
  const conversationRepo = new ConversationRepository(db);
  const messageRepo = new MessageRepository(db);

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
          const conversation = await conversationRepo.create();
          conversationId = conversation.id;
        } else {
          const conversation = await conversationRepo.findById(conversationId);
          if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
          }
        }

        await messageRepo.create(conversationId, 'user', messageToProcess);

        const history = await messageRepo.findByConversationId(conversationId);

        const aiReply = await llmService.generateReply(messageToProcess, history);

        await messageRepo.create(conversationId, 'ai', aiReply);

        await conversationRepo.updateTimestamp(conversationId);

        res.json({
          reply: aiReply,
          sessionId: conversationId,
          ...(validation.truncated && {
            warning: validation.error,
          }),
        });
      } catch (error: any) {
        res.status(500).json({
          error: error.message || 'Failed to process message',
        });
      }
    }
  );

  router.get('/history/:sessionId', async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;

      const conversation = await conversationRepo.findById(sessionId);
      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }

      const messages = await messageRepo.findByConversationId(sessionId);

      res.json({
        sessionId,
        messages: messages.map((msg) => ({
          sender: msg.sender,
          text: msg.text,
          timestamp: msg.timestamp,
        })),
      });
    } catch (error: any) {
      res.status(500).json({
        error: 'Failed to retrieve conversation history',
      });
    }
  });

  return router;
}

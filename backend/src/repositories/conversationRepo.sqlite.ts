// SQLite implementation for local development
import { createDatabase } from '../db/database';
import { ConversationRepository, MessageRepository } from '../db/repositories';
import { Conversation } from './types';
import { Timestamp } from '@google-cloud/firestore';

const DB_PATH = process.env.DB_PATH || './data/chat.db';
const db = createDatabase(DB_PATH);
const conversationRepo = new ConversationRepository(db);
const messageRepo = new MessageRepository(db);

export async function createConversation(): Promise<string> {
  const conv = await conversationRepo.create();
  return String(conv.id);
}

export async function getConversation(id: string): Promise<Conversation | null> {
  const conversation = await conversationRepo.findById(id);
  if (!conversation) return null;

  const messages = await messageRepo.findByConversationId(id);
    const now = Timestamp.now();
  
  return {
    id: String(conversation.id),
    messages: messages.map(msg => ({
      role: msg.sender === 'user' ? 'user' : 'assistant',
      content: msg.text,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

export async function addMessage(
  conversationId: string,
  role: 'user' | 'assistant',
  content: string
): Promise<void> {
  await messageRepo.create(conversationId, role === 'user' ? 'user' : 'ai', content);
  await conversationRepo.updateTimestamp(conversationId);
}

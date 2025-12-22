import { Timestamp } from '@google-cloud/firestore';

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface Conversation {
  id: string;
  messages: ConversationMessage[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ConversationRepository {
  createConversation(): Promise<string>;
  getConversation(id: string): Promise<Conversation | null>;
  addMessage(conversationId: string, role: 'user' | 'assistant', content: string): Promise<void>;
}

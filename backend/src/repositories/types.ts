import { Timestamp } from '@google-cloud/firestore';

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: Timestamp;
}

export interface Conversation {
  id: string;
  name?: string;
  messages: ConversationMessage[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ConversationRepository {
  createConversation(): Promise<string>;
  getConversation(id: string): Promise<Conversation | null>;
  addMessage(conversationId: string, role: 'user' | 'assistant', content: string): Promise<void>;
  listConversations(): Promise<Array<{ id: string; name?: string; createdAt: Timestamp; updatedAt: Timestamp }>>;
}

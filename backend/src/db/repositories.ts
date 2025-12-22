import { Database } from './database';
import { randomUUID } from 'crypto';

export interface Conversation {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: number;
  conversation_id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export class ConversationRepository {
  constructor(private db: Database) {}

  async create(): Promise<Conversation> {
    const id = randomUUID();
    const now = new Date().toISOString();

    await this.db.run(
      'INSERT INTO conversations (id, created_at, updated_at) VALUES (?, ?, ?)',
      [id, now, now]
    );

    return {
      id,
      created_at: now,
      updated_at: now,
    };
  }

  async findById(id: string): Promise<Conversation | undefined> {
    return this.db.get<Conversation>(
      'SELECT * FROM conversations WHERE id = ?',
      [id]
    );
  }

  async findAll(): Promise<Conversation[]> {
    return this.db.all<Conversation>(
      'SELECT * FROM conversations ORDER BY updated_at DESC LIMIT 50',
      []
    );
  }

  async updateTimestamp(id: string): Promise<void> {
    const now = new Date().toISOString();
    await this.db.run(
      'UPDATE conversations SET updated_at = ? WHERE id = ?',
      [now, id]
    );
  }
}

export class MessageRepository {
  constructor(private db: Database) {}

  async create(
    conversationId: string,
    sender: 'user' | 'ai',
    text: string
  ): Promise<Message> {
    const timestamp = new Date().toISOString();

    await this.db.run(
      'INSERT INTO messages (conversation_id, sender, text, timestamp) VALUES (?, ?, ?, ?)',
      [conversationId, sender, text, timestamp]
    );

    const message = await this.db.get<Message>(
      'SELECT * FROM messages WHERE conversation_id = ? AND timestamp = ? ORDER BY id DESC LIMIT 1',
      [conversationId, timestamp]
    );

    if (!message) {
      throw new Error('Failed to create message');
    }

    return message;
  }

  async findByConversationId(conversationId: string): Promise<Message[]> {
    return this.db.all<Message>(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp ASC',
      [conversationId]
    );
  }

  async getRecentMessages(conversationId: string, limit: number = 10): Promise<Message[]> {
    return this.db.all<Message>(
      'SELECT * FROM messages WHERE conversation_id = ? ORDER BY timestamp DESC LIMIT ?',
      [conversationId, limit]
    );
  }
}

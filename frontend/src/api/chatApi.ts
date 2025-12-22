export interface Message {
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export interface ChatResponse {
  reply: string;
  sessionId: string;
  chatName?: string;
  warning?: string;
}

export interface HistoryResponse {
  sessionId: string;
  chatName?: string;
  messages: Message[];
}

export interface ConversationItem {
  id: string;
  name: string;
  createdAt: any;
  messageCount: number;
}

export interface ConversationListResponse {
  conversations: ConversationItem[];
}

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

export class ChatAPI {
  static async sendMessage(message: string, sessionId?: string): Promise<ChatResponse> {
    const response = await fetch(`${API_URL}/chat/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message, sessionId }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to send message');
    }

    // Ensure we wait for the complete response
    const data = await response.json();
    return data;
  }

  static async getHistory(sessionId: string): Promise<HistoryResponse> {
    const response = await fetch(`${API_URL}/chat/history/${sessionId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch history');
    }

    return response.json();
  }

  static async listConversations(): Promise<ConversationListResponse> {
    const response = await fetch(`${API_URL}/chat/list`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch conversations');
    }

    return response.json();
  }
}

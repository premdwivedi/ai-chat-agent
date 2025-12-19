export interface Message {
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export interface ChatResponse {
  reply: string;
  sessionId: string;
  warning?: string;
}

export interface HistoryResponse {
  sessionId: string;
  messages: Message[];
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

    return response.json();
  }

  static async getHistory(sessionId: string): Promise<HistoryResponse> {
    const response = await fetch(`${API_URL}/chat/history/${sessionId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch history');
    }

    return response.json();
  }
}

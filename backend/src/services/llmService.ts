import { GoogleGenerativeAI } from '@google/generative-ai';
import { STORE_FAQ } from '../config/faq';

export interface LLMConfig {
  apiKey: string;
  model?: string;
  maxTokens?: number;
}

export interface ChatMessage {
  text: string;
  sender: string;
}

export class LLMService {
  private genAI: GoogleGenerativeAI;
  private model: any;
  private readonly maxHistoryMessages = 10;
  private readonly maxTokens: number;

  constructor(config: LLMConfig) {
    if (!config.apiKey) {
      throw new Error('Gemini API key is required');
    }

    this.genAI = new GoogleGenerativeAI(config.apiKey);
    this.model = this.genAI.getGenerativeModel({
      model: config.model || 'gemini-2.5-flash',
    });
    this.maxTokens = config.maxTokens || 500;
  }

  async generateReply(
    userMessage: string,
    conversationHistory: ChatMessage[]
  ): Promise<string> {
    try {
      const systemPrompt = this.buildSystemPrompt();
      const historyContext = this.buildHistoryContext(conversationHistory);
      
      const fullPrompt = `${systemPrompt}

${historyContext}

Customer: ${userMessage}

Support Agent:`;

      const result = await this.model.generateContent(fullPrompt);
      const response = await result.response;
      const text = response.text();

      if (!text || text.trim().length === 0) {
        throw new Error('Empty response from LLM');
      }

      return text.trim();
    } catch (error: any) {
      
      if (error.message?.includes('API key')) {
        throw new Error('Invalid or missing API key. Please check your Gemini API configuration.');
      } else if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
        throw new Error('API rate limit exceeded. Please try again in a moment.');
      } else if (error.message?.includes('timeout')) {
        throw new Error('Request timed out. Please try again.');
      } else if (error.message?.includes('SAFETY')) {
        return "I apologize, but I can't respond to that message. Please rephrase your question about our store, products, or policies.";
      }
      
      throw new Error('Unable to generate response. Please try again later.');
    }
  }

  private buildSystemPrompt(): string {
    return `You are a helpful and professional customer support agent for an e-commerce store. Your role is to:
- Answer customer questions clearly and concisely
- Be polite, friendly, and professional at all times
- Provide accurate information based on the store policies below
- If you don't know something, admit it and offer to connect them with human support
- Keep responses brief but complete (2-4 sentences unless more detail is needed)

Here is the store information you should use to answer questions:

${STORE_FAQ}

Previous conversation:`;
  }

  private buildHistoryContext(history: ChatMessage[]): string {
    const recentHistory = history.slice(-this.maxHistoryMessages);
    
    if (recentHistory.length === 0) {
      return '(This is the start of the conversation)';
    }

    return recentHistory
      .map((msg) => {
        const label = msg.sender === 'user' || msg.sender === 'customer' ? 'Customer' : 'Support Agent';
        return `${label}: ${msg.text}`;
      })
      .join('\n');
  }

  static validateMessage(message: string): { valid: boolean; error?: string; truncated?: string } {
    const trimmed = message.trim();
    
    if (!trimmed) {
      return { valid: false, error: 'Message cannot be empty' };
    }

    const maxLength = 2000;
    if (trimmed.length > maxLength) {
      return {
        valid: true,
        truncated: trimmed.substring(0, maxLength),
        error: `Message was truncated to ${maxLength} characters`,
      };
    }

    return { valid: true };
  }
}

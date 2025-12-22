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
      model: config.model || 'gemini-2.5-pro',
      generationConfig: {
        maxOutputTokens: config.maxTokens || 2048,
      },
    });
    this.maxTokens = config.maxTokens || 2048;
  }

  async generateReply(
    userMessage: string,
    conversationHistory: ChatMessage[]
  ): Promise<string> {
    try {
      const contents = this.buildContents(userMessage, conversationHistory);

      // Use streaming for better handling of thinking tokens in gemini-2.5
      let fullText = '';
      const stream = await this.model.generateContentStream({ contents });

      for await (const chunk of stream.stream) {
        const candidate = chunk.candidates?.[0];
        if (candidate?.content?.parts) {
          for (const part of candidate.content.parts) {
            if (part.text) {
              fullText += part.text;
            }
          }
        }
      }

      if (!fullText || fullText.trim().length === 0) {
        const response = await stream.response;
        const firstCandidate: any = response.candidates?.[0];
        const blockReason = response.promptFeedback?.blockReason || firstCandidate?.finishReason;

        console.warn('⚠️ Gemini returned empty text', {
          blockReason,
          safetyRatings: firstCandidate?.safetyRatings,
          promptFeedback: response.promptFeedback,
        });

        return "I couldn't generate a response for that. Please rephrase your question about our store, products, or policies.";
      }

      return fullText.trim();
    } catch (error: any) {
      console.error('🔴 Gemini API Error:', {
        message: error.message,
        code: error.code,
        status: error.status,
        fullError: error.toString(),
      });
      
      if (error.message?.includes('API key')) {
        throw new Error('Invalid or missing API key. Please check your Gemini API configuration.');
      } else if (error.message?.includes('quota') || error.message?.includes('rate limit')) {
        throw new Error('API rate limit exceeded. Please try again in a moment.');
      } else if (error.message?.includes('timeout')) {
        throw new Error('Request timed out. Please try again.');
      } else if (error.message?.includes('SAFETY')) {
        return "I apologize, but I can't respond to that message. Please rephrase your question about our store, products, or policies.";
      }
      
      throw new Error(`Unable to generate response: ${error.message || 'Unknown error'}`);
    }
  }

  private buildContents(latestMessage: string, history: ChatMessage[]) {
    const systemPrompt = `You are a helpful and professional customer support agent for an e-commerce store. Keep answers concise (2-4 sentences). If unsure, say so and offer human support. Use this store info:\n\n${STORE_FAQ}`;

    const recent = history.slice(-this.maxHistoryMessages);

    const historyParts = recent.map((h) => ({
      role: h.sender === 'user' || h.sender === 'customer' ? 'user' : 'model',
      parts: [{ text: h.text }],
    }));

    const userTurn = {
      role: 'user',
      parts: [{ text: latestMessage }],
    };

    return [
      { role: 'user', parts: [{ text: systemPrompt }] },
      ...historyParts,
      userTurn,
    ];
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

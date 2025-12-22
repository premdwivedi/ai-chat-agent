import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import { LLMService } from './services/llmService';
import { createChatRouter } from './routes/chat';
import { errorHandler, notFoundHandler } from './middleware/validation';
import { runMigrations } from './db/migrate';

dotenv.config();

/**
 * Cloud Run ALWAYS sets PORT.
 * Default to 8080 for local safety.
 */
const PORT = Number(process.env.PORT) || 8080;

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
console.log('🚀 GEMINI_API_KEY loaded:', !!GEMINI_API_KEY);

const app = express();

/* ---------- Middleware ---------- */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* ---------- Health Check ---------- */
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

/**
 * IMPORTANT:
 * Start listening IMMEDIATELY so Cloud Run sees the port open.
 */
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server listening on port ${PORT}`);
});

/* ---------- Async initialization AFTER listen ---------- */
(async () => {
  try {
    if (!GEMINI_API_KEY) {
      console.error('❌ GEMINI_API_KEY is missing');
      return;
    }

    // Run SQLite migrations in development
    if (process.env.NODE_ENV !== 'production') {
      console.log('▶ Running SQLite migrations...');
      await runMigrations();
    }

    console.log('▶ Initializing Gemini LLM...');
    const llmService = new LLMService({
      apiKey: GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || 'gemini-2.5-pro',
      maxTokens: 500,
    });

    console.log('▶ Registering routes...');
    app.use('/chat', createChatRouter(llmService));

    app.use(notFoundHandler);
    app.use(errorHandler);

    process.on('SIGINT', async () => {
      console.log('🛑 Shutting down gracefully...');
      process.exit(0);
    });

    console.log('✅ Backend fully initialized');
  } catch (error) {
    console.error('❌ Backend initialization failed:', error);
  }
})();

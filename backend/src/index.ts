import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import { createDatabase } from './db/database';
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

/**
 * Cloud Run filesystem is ephemeral.
 * Use in-memory DB unless explicitly overridden.
 */
const DB_PATH = process.env.DB_PATH || ':memory:';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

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

    console.log('▶ Running migrations...');
    await runMigrations();

    console.log('▶ Creating database...');
    const db = createDatabase(DB_PATH);

    console.log('▶ Initializing Gemini LLM...');
    const llmService = new LLMService({
      apiKey: GEMINI_API_KEY,
      model: 'gemini-2.5-flash',
      maxTokens: 500,
    });

    console.log('▶ Registering routes...');
    app.use('/chat', createChatRouter(db, llmService));

    app.use(notFoundHandler);
    app.use(errorHandler);

    process.on('SIGINT', async () => {
      console.log('🛑 Shutting down gracefully...');
      await db.close();
      process.exit(0);
    });

    console.log('✅ Backend fully initialized');
  } catch (error) {
    console.error('❌ Backend initialization failed:', error);
  }
})();

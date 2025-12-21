import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createDatabase } from './db/database';
import { LLMService } from './services/llmService';
import { createChatRouter } from './routes/chat';
import { errorHandler, notFoundHandler } from './middleware/validation';
import { runMigrations } from './db/migrate';

dotenv.config();

const PORT = Number(process.env.PORT) || 8080;
const DB_PATH = process.env.DB_PATH || ':memory:';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  process.exit(1);
}

async function startServer() {
  try {
    await runMigrations();

    const db = createDatabase(DB_PATH);

    const llmService = new LLMService({
      apiKey: GEMINI_API_KEY!,
      model: 'gemini-2.5-flash',
      maxTokens: 500,
    });

    const app = express();

    app.use(cors());
    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));

    app.get('/health', (req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    app.use('/chat', createChatRouter(db, llmService));

    app.use(notFoundHandler);
    app.use(errorHandler);

    app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
    });


    process.on('SIGINT', async () => {
      await db.close();
      process.exit(0);
    });
  } catch (error) {
    process.exit(1);
  }
}

startServer();

# AI Live Chat Support Agent

A small web app with a Node.js + TypeScript backend and a React + TypeScript frontend. It provides a chat interface where an AI agent answers user questions using the Google Gemini API. Conversations and messages are persisted in SQLite.

## Architecture Overview

Backend
```
backend/
├── src/
│   ├── db/
│   │   ├── database.ts
│   │   ├── migrate.ts
│   │   └── repositories.ts
│   ├── services/
│   │   └── llmService.ts
│   ├── routes/
│   │   └── chat.ts
│   ├── middleware/
│   │   └── validation.ts
│   ├── config/
│   │   └── faq.ts
│   └── index.ts
```

Frontend
```
frontend/
├── src/
│   ├── api/
│   │   └── chatApi.ts
│   ├── components/
│   │   ├── ChatMessage.tsx
│   │   ├── ChatInput.tsx
│   │   └── TypingIndicator.tsx
│   ├── App.tsx
│   └── index.tsx
```

Data Model
```
conversations(id TEXT PRIMARY KEY, created_at DATETIME, updated_at DATETIME)
messages(id INTEGER PRIMARY KEY AUTOINCREMENT, conversation_id TEXT, sender TEXT, text TEXT, timestamp DATETIME)
```

## Setup

Prerequisites
- Node.js 18+
- Google Gemini API key

Environment
- Backend (.env)
```
GEMINI_API_KEY=your_gemini_api_key_here
PORT=3001
NODE_ENV=development
DB_PATH=./data/chat.db
```

- Frontend (.env)
```
REACT_APP_API_URL=http://localhost:3001
```

Install
```
cd "e:/New folder/ai-agent"

cd backend
npm install
copy .env.example .env

cd ../frontend
npm install
copy .env.example .env
```

Run
```
# Terminal 1
cd "e:/New folder/ai-agent/backend"
npm run dev

# Terminal 2
cd "e:/New folder/ai-agent/frontend"
npm start
```

## API

POST /chat/message
```
Request: { "message": string, "sessionId?": string }
Response: { "reply": string, "sessionId": string, "warning?": string }
```

GET /chat/history/:sessionId
```
Response: { "sessionId": string, "messages": { sender: 'user'|'ai', text: string, timestamp: string }[] }
```

GET /health
```
Response: { "status": "ok", "timestamp": string }
```

## LLM
- Provider: Google Gemini (@google/generative-ai)
- Model: configured in code. Server initializes `gemini-2.5-flash`. The service supports a default of `gemini-1.5-flash-latest` if no model is provided.
- Prompt: system prompt includes store FAQs from config/faq.ts and recent conversation history.

## Notes
- Migrations run automatically on backend start and create SQLite DB at backend/data/chat.db.
- Messages are validated (non-empty, ≤ 2000 chars) and may be truncated with a warning.

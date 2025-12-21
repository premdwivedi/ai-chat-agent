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

## Docker (Local)

Build and run both services with Docker Compose:

```
cd "e:/New folder/ai-agent"
docker compose up --build
```

Backend: http://localhost:3001
Frontend: http://localhost:3000

Environment setup:
Copy [backend/.env.example](backend/.env.example) to [backend/.env](backend/.env) and set `GEMINI_API_KEY`.
`REACT_APP_API_URL` is baked at build time for CRA. Compose builds the frontend with `http://localhost:3001` by default; change via `args.REACT_APP_API_URL` in [docker-compose.yml](docker-compose.yml).

Data persistence:
SQLite file is stored at `/app/data/chat.db` inside the backend container and mounted to a Docker volume (`backend_data`).

## Free Deployment

### Recommended (simple + free)
Backend: Render (Free Web Service)
Frontend: Vercel (Free)

Steps:
1. Push this repo to GitHub (private recommended).
2. Backend on Render:
	- Create a new Web Service from your repo’s `backend/` folder.
	- Build: `npm install && npm run build`
	- Start: `node dist/index.js`
	- Environment: add `GEMINI_API_KEY` (do NOT commit secrets), `PORT=3001`, `NODE_ENV=production`, `DB_PATH=./data/chat.db`.
	- Note: Free plan storage is ephemeral; for persistent SQLite, prefer Railway.
3. Frontend on Vercel:
	- Import the repo, set root to `frontend/`.
	- Environment variable: `REACT_APP_API_URL` pointing to your backend URL.
	- Build: `npm run build` (CRA default).

### Alternative (Docker-first)
Backend: Fly.io using the Dockerfile in [backend/Dockerfile](backend/Dockerfile)
Frontend: Render or Vercel

Fly.io quick start:
```
flyctl apps create your-backend-app
flyctl deploy --dockerfile backend/Dockerfile
flyctl secrets set GEMINI_API_KEY=your_key_here PORT=3001 NODE_ENV=production DB_PATH=/app/data/chat.db
```
Note: Configure a volume for SQLite if you need persistent data.

### Persistent DB on Free Tier
Railway is a good option to host the backend with a persistent volume on the free tier. Configure environment variables there and point the frontend’s `REACT_APP_API_URL` to the Railway service URL.

## Security
The Gemini API key must never be committed. Use [backend/.env](backend/.env) locally and platform secrets in production.
If the key was exposed, rotate it in the Google AI Studio/Console immediately, then update your environment.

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

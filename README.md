# Customer Chatbot Platform (SaaS-style, JS)

Production-grade chatbot platform with OTP auth, admin ingestion workflow, 2-stage RAG retrieval, WebSocket chat send, and SSE token streaming.

## Stack
- Backend: Node.js, Express, Prisma, SQL Server, Socket.IO, SSE, LangChain, Pinecone, OpenAI, Twilio, Nodemailer
- Frontend: React, TailwindCSS, Socket.IO client

## Features Implemented
- Admin login with OTP (email/SMS)
- User login with OTP (SMS/email channel supported)
- PDF upload and ingestion trigger
- Ingestion status and file listing
- Admin conversations overview
- ChatGPT-style user chat with sidebar conversations
- New chat creates new `conversationId`
- `conversationId` mapped as WebSocket room
- Message persistence in SQL Server via Prisma
- Streaming AI response via SSE

## Strict RAG Pipeline
1. Upload PDF
2. Extract full text
3. Use first 1500 chars
4. LLM generates `{ summary, topics[] }` (no hardcoding)
5. Store 1 description vector (`type=description`)
6. Chunk full text (500 tokens, overlap 100)
7. Store chunk vectors (`type=chunk`) with chunk text in metadata
8. Query flow:
   - Stage 1 description search (`topK=2`, filter by `type=description`, `user_id`)
   - Stage 2 chunk search (`topK=4`, filter by `type=chunk`, `user_id`, `file_id in stage1`)

## Setup
1. Install dependencies:
   - `npm install`
   - `npm --workspace backend install`
   - `npm --workspace frontend install`
2. Copy env files:
   - `backend/.env.example` -> `backend/.env`
   - `frontend/.env.example` -> `frontend/.env`
3. Prepare database:
   - `npm --workspace backend run prisma:generate`
   - `npm --workspace backend run prisma:migrate`
4. Run:
   - `npm run dev`

## API Structure
- `backend/src/controllers`
- `backend/src/services`
- `backend/src/routes`
- `backend/src/prisma`
- `backend/src/rag`
- `backend/src/socket`
- `backend/src/sse`

## Notes
- Single Pinecone index is used for both description and chunk vectors.
- Every query path filters by `user_id`.
- Max 2 PDFs are selected in stage 1 retrieval.

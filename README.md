# RAG Knowledge Assistant

An open-source interview portfolio project that answers questions from uploaded PDFs using Retrieval-Augmented Generation (RAG).

## RAG pipeline

1. **Upload and extract** — NestJS accepts a PDF and `pdf-parse` extracts text.
2. **Chunk** — Text is split into overlapping chunks so context is not lost at boundaries.
3. **Embed** — OpenAI `text-embedding-3-small` converts each chunk into a 1536-dimensional vector.
4. **Store** — Qdrant stores vectors plus payload metadata (document name, page, text).
5. **Retrieve** — The question is embedded and similar vectors are returned using cosine similarity.
6. **Generate** — GPT-4o receives the question and retrieved context, and is instructed to answer only from that context and cite sources.

## Architecture

```mermaid
flowchart LR
  A[Angular] -->|PDF / question| B[NestJS API]
  B --> C[PDF parser]
  C --> D[OpenAI embeddings]
  D --> E[(Qdrant)]
  B -->|JWT| F[PostgreSQL]
  E --> B
  B --> G[GPT-4o]
  G -->|answer + citations| A
```

PostgreSQL is provisioned in Docker for relational user/document/chat metadata. The MVP authentication flow is intentionally isolated and should be replaced with PostgreSQL-backed user registration/password verification before production.

## Stack

- Angular 20
- NestJS 11
- PostgreSQL 16
- Qdrant
- OpenAI Embeddings and GPT-4o
- PDF parsing
- Docker Compose
- GitHub Actions

## Run locally

Prerequisites: Node.js 22+, Docker Desktop.

```powershell
npm install
Copy-Item .env.example .env
npm run start:backend
npm run start:frontend
```

Open `http://localhost:4200`. In the MVP, APIs use an in-memory fallback when `OPENAI_API_KEY` or Qdrant is absent; Docker mode enables Qdrant.

For all infrastructure:

```powershell
docker compose up --build
```

Set `OPENAI_API_KEY` in `.env` to enable embeddings and GPT-4o.

## API

- `POST /documents/upload` — multipart PDF field named `file`
- `GET /documents` — uploaded document metadata
- `POST /rag/query` — JSON `{ "question": "..." }`
- `POST /auth/login` — JSON `{ "email": "...", "password": "..." }`

## Security and production TODOs

- Replace demo login with PostgreSQL users and bcrypt password verification.
- Add JWT guards and ownership checks for documents and chats.
- Add PDF malware/size validation and asynchronous ingestion jobs.
- Persist documents, chunks, and chat history in PostgreSQL.
- Add rate limits, retries, observability, and evaluation datasets.
- Add streaming responses and hybrid retrieval.

## Interview talking points

- **Why RAG?** It grounds generated answers in private/current documents and reduces hallucinations.
- **Chunking trade-offs:** chunk size affects recall versus context cost; overlap preserves cross-boundary meaning.
- **Vector search:** embeddings map text into semantic space and cosine similarity finds nearest chunks.
- **Qdrant vs PostgreSQL:** Qdrant stores/searches vectors; PostgreSQL stores authoritative relational data and access control.
- **Citations:** payload metadata lets the API return document and page references alongside generated text.
- **Evaluation:** measure retrieval recall, answer faithfulness, response latency, and cost.

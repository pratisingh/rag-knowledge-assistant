# RAG Knowledge Assistant

- Angular frontend in `frontend/`; NestJS backend in `backend/`.
- Use npm workspaces and keep OpenAI credentials server-side only.
- RAG flow: PDF extraction, chunking, OpenAI embeddings, Qdrant retrieval, GPT-4o synthesis, citation payloads.
- PostgreSQL stores relational application data; Qdrant stores vectors.
- Keep demo authentication clearly isolated from production auth requirements.
- Preserve Docker Compose and CI compatibility.
- Run `npm run build` and `npm test` after backend changes.

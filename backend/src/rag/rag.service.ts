import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import { QdrantClient } from '@qdrant/js-client-rest';

export interface ChunkRecord {
  id: number;
  documentName: string;
  page: number;
  text: string;
  embedding?: number[];
}

@Injectable()
export class RagService {
  private readonly logger = new Logger(RagService.name);
  private readonly chunks: ChunkRecord[] = [];
  private readonly openai = process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-your-key'
    ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    : null;
  private readonly qdrant = process.env.QDRANT_URL ? new QdrantClient({ url: process.env.QDRANT_URL }) : null;

  async ensureCollection() {
    if (!this.qdrant) return;
    try {
      await this.qdrant.getCollection('knowledge');
    } catch {
      await this.qdrant.createCollection('knowledge', { vectors: { size: 1536, distance: 'Cosine' } });
    }
  }

  async embed(text: string): Promise<number[] | null> {
    if (!this.openai) return null;
    try {
      const result = await this.openai.embeddings.create({ model: 'text-embedding-3-small', input: text });
      return result.data[0].embedding;
    } catch (error) {
      this.logger.warn(`OpenAI embedding failed: ${error instanceof Error ? error.message : 'unknown error'}`);
      return null;
    }
  }

  async addChunk(record: ChunkRecord) {
    const embedding = await this.embed(record.text);
    const stored = { ...record, embedding: embedding || undefined };
    this.chunks.push(stored);

    await this.ensureCollection();
    if (embedding && this.qdrant) {
      await this.qdrant.upsert('knowledge', {
        points: [{ id: record.id, vector: embedding, payload: { documentName: record.documentName, page: record.page, text: record.text } }],
      });
    }
  }

  async answer(question: string) {
    if (!question.trim()) return { answer: 'Please enter a question.', citations: [] };

    let contextChunks: ChunkRecord[] = [];
    const queryEmbedding = await this.embed(question);

    if (queryEmbedding && this.qdrant) {
      try {
        const result = await this.qdrant.query('knowledge', { query: queryEmbedding, limit: 5, with_payload: true });
        contextChunks = (result.points || []).map((item) => ({
          id: Number(item.id),
          documentName: String(item.payload?.documentName || 'Unknown'),
          page: Number(item.payload?.page || 1),
          text: String(item.payload?.text || ''),
        }));
      } catch (error) {
        this.logger.warn(`Qdrant query failed: ${error instanceof Error ? error.message : 'unknown error'}`);
      }
    }

    if (!contextChunks.length) {
      const terms = question.toLowerCase().split(/\W+/).filter((term) => term.length > 2);
      contextChunks = this.chunks
        .map((chunk) => ({ ...chunk, score: terms.reduce((score, term) => score + (chunk.text.toLowerCase().includes(term) ? 1 : 0), 0) }))
        .filter((chunk) => chunk.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
    }

    if (!contextChunks.length) {
      return { answer: 'I could not find relevant content in the uploaded documents. Upload a PDF or try a more specific question.', citations: [] };
    }

    const citations = contextChunks.map((chunk) => ({ documentName: chunk.documentName, page: chunk.page, excerpt: chunk.text.slice(0, 240) }));

    if (!this.openai) {
      return { answer: `Relevant context found:\n\n${contextChunks.map((c) => c.text).join('\n\n').slice(0, 1600)}\n\nSet OPENAI_API_KEY to enable GPT-4o synthesis.`, citations };
    }

    const context = contextChunks.map((chunk, index) => `[${index + 1}] ${chunk.documentName} p.${chunk.page}: ${chunk.text}`).join('\n\n');
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        temperature: 0.2,
        messages: [
          { role: 'system', content: 'Answer only from the provided context. Cite sources as [1], [2], etc. If the context is insufficient, say so.' },
          { role: 'user', content: `Question: ${question}\n\nContext:\n${context}` },
        ],
      });
      return { answer: response.choices[0]?.message?.content || 'No answer generated.', citations };
    } catch (error) {
      this.logger.warn(`GPT-4o synthesis failed: ${error instanceof Error ? error.message : 'unknown error'}`);
      return { answer: 'The retrieved context was found, but GPT-4o synthesis is unavailable. Check OPENAI_API_KEY and try again.', citations };
    }
  }

  getChunkCount() {
    return this.chunks.length;
  }
}

import { BadRequestException, Injectable } from '@nestjs/common';
import { ChunkRecord, RagService } from '../rag/rag.service';

@Injectable()
export class DocumentsService {
  private readonly documents = new Map<string, { name: string; pages: number; chunks: number }>();

  constructor(private readonly rag: RagService) {}

  async ingest(file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('A PDF file is required');
    if (file.mimetype !== 'application/pdf') throw new BadRequestException('Only PDF files are supported');

    // pdf-parse is loaded at runtime to keep the HTTP upload boundary isolated.
    const pdfParse = require('pdf-parse');
    const parsed = await pdfParse(file.buffer);
    const text = String(parsed.text || '').replace(/\r/g, '').trim();
    if (!text) throw new BadRequestException('No text could be extracted from this PDF');

    const chunks = this.chunkText(text, 1000, 150);
    for (let i = 0; i < chunks.length; i++) {
      const record: ChunkRecord = {
        id: Date.now() + i,
        documentName: file.originalname,
        page: Math.max(1, Math.floor((i * 1000) / 3000) + 1),
        text: chunks[i],
      };
      await this.rag.addChunk(record);
    }

    this.documents.set(file.originalname, { name: file.originalname, pages: parsed.numpages || 1, chunks: chunks.length });
    return { name: file.originalname, pages: parsed.numpages || 1, chunks: chunks.length };
  }

  list() {
    return Array.from(this.documents.values());
  }

  private chunkText(text: string, size: number, overlap: number) {
    const chunks: string[] = [];
    for (let start = 0; start < text.length; start += size - overlap) {
      chunks.push(text.slice(start, start + size).trim());
      if (start + size >= text.length) break;
    }
    return chunks.filter(Boolean);
  }
}

import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { PDFParse } from 'pdf-parse';
import { ChunkRecord, RagService } from '../rag/rag.service';
import { chunkPages, TextPage } from './chunking';

export interface DocumentSummary {
  id: string;
  name: string;
  pages: number;
  chunks: number;
  uploadedAt: string;
}

const PDF_MAGIC = Buffer.from('%PDF-');

@Injectable()
export class DocumentsService {
  private readonly logger = new Logger(DocumentsService.name);
  /** Metadata keyed by owner. TODO: move to PostgreSQL so it survives restarts. */
  private readonly documentsByOwner = new Map<string, DocumentSummary[]>();

  constructor(private readonly rag: RagService) {}

  async ingest(ownerId: string, file?: Express.Multer.File): Promise<DocumentSummary> {
    // The client-supplied mimetype is untrusted, so verify the file signature as well.
    if (!file || !file.buffer?.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC)) {
      throw new BadRequestException('A valid PDF file is required');
    }

    const { pages, total } = await this.extractPages(file.buffer);
    const chunks = chunkPages(pages);
    if (!chunks.length) throw new BadRequestException('No text could be extracted from this PDF');

    const documentId = randomUUID();
    const records: ChunkRecord[] = chunks.map((chunk) => ({
      id: randomUUID(),
      ownerId,
      documentId,
      documentName: file.originalname,
      page: chunk.page,
      text: chunk.text,
    }));
    await this.rag.addChunks(records);

    const summary: DocumentSummary = {
      id: documentId,
      name: file.originalname,
      pages: total,
      chunks: records.length,
      uploadedAt: new Date().toISOString(),
    };
    this.documentsByOwner.set(ownerId, [...this.list(ownerId), summary]);
    return summary;
  }

  list(ownerId: string): DocumentSummary[] {
    return this.documentsByOwner.get(ownerId) ?? [];
  }

  private async extractPages(buffer: Buffer): Promise<{ pages: TextPage[]; total: number }> {
    // pdf.js takes ownership of the underlying buffer, so hand it a copy.
    const parser = new PDFParse({ data: new Uint8Array(buffer) });
    try {
      const { pages, total } = await parser.getText();
      return { pages, total };
    } catch (error) {
      this.logger.warn(`PDF parsing failed: ${error instanceof Error ? error.message : 'unknown error'}`);
      throw new BadRequestException('The PDF could not be read');
    } finally {
      await parser.destroy();
    }
  }
}

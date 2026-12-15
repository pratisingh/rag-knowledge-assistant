import { BadRequestException } from '@nestjs/common';
import { RagService } from '../rag/rag.service';
import { DocumentsService } from './documents.service';

// pdf.js loads its worker through dynamic import(), which Jest's VM sandbox does not support.
const mockGetText = jest.fn();
jest.mock('pdf-parse', () => ({
  PDFParse: jest.fn().mockImplementation(() => ({ getText: mockGetText, destroy: jest.fn() })),
}));

const pdf = (name = 'doc.pdf') =>
  ({ buffer: Buffer.from('%PDF-1.4 content'), originalname: name }) as Express.Multer.File;

describe('DocumentsService', () => {
  let addChunks: jest.Mock;
  let service: DocumentsService;

  beforeEach(() => {
    mockGetText.mockReset().mockResolvedValue({ total: 2, pages: [{ num: 1, text: 'Hello RAG world' }, { num: 2, text: '' }] });
    addChunks = jest.fn().mockResolvedValue(undefined);
    service = new DocumentsService({ addChunks } as unknown as RagService);
  });

  it('chunks text per page and indexes it for the owner', async () => {
    const summary = await service.ingest('alice', pdf('hello.pdf'));

    expect(summary).toMatchObject({ name: 'hello.pdf', pages: 2, chunks: 1 });
    expect(addChunks).toHaveBeenCalledWith([
      expect.objectContaining({ ownerId: 'alice', documentName: 'hello.pdf', page: 1, text: 'Hello RAG world' }),
    ]);
  });

  it('lists documents per owner only', async () => {
    await service.ingest('alice', pdf());

    expect(service.list('alice')).toHaveLength(1);
    expect(service.list('bob')).toEqual([]);
  });

  it('rejects missing files and files without a PDF signature', async () => {
    const html = { buffer: Buffer.from('<html></html>'), originalname: 'x.pdf' } as Express.Multer.File;

    await expect(service.ingest('alice', undefined)).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.ingest('alice', html)).rejects.toBeInstanceOf(BadRequestException);
    expect(addChunks).not.toHaveBeenCalled();
  });

  it('rejects unreadable PDFs and PDFs without text', async () => {
    mockGetText.mockRejectedValueOnce(new Error('corrupt'));
    await expect(service.ingest('alice', pdf())).rejects.toBeInstanceOf(BadRequestException);

    mockGetText.mockResolvedValueOnce({ total: 1, pages: [{ num: 1, text: '  ' }] });
    await expect(service.ingest('alice', pdf())).rejects.toBeInstanceOf(BadRequestException);
    expect(addChunks).not.toHaveBeenCalled();
  });
});

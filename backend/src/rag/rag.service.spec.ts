import { ConfigService } from '@nestjs/config';
import { ChunkRecord, RagService } from './rag.service';

const chunk = (overrides: Partial<ChunkRecord>): ChunkRecord => ({
  id: crypto.randomUUID(),
  ownerId: 'alice',
  documentId: 'doc-1',
  documentName: 'handbook.pdf',
  page: 1,
  text: '',
  ...overrides,
});

describe('RagService (in-memory fallback)', () => {
  let service: RagService;

  beforeEach(() => {
    // No OpenAI key and no Qdrant URL: the service must degrade to keyword search.
    service = new RagService(new ConfigService({}));
  });

  it('answers from matching chunks and returns citations', async () => {
    await service.addChunks([
      chunk({ text: 'Employees receive twenty five vacation days per year', page: 4 }),
      chunk({ text: 'The office is closed on public celebrations' }),
    ]);

    const result = await service.answer('alice', 'How many vacation days?');

    expect(result.citations).toEqual([
      { documentName: 'handbook.pdf', page: 4, excerpt: 'Employees receive twenty five vacation days per year' },
    ]);
    expect(result.answer).toContain('Relevant context found');
  });

  it('never returns another owner\'s chunks', async () => {
    await service.addChunks([chunk({ ownerId: 'alice', text: 'confidential salary bands' })]);

    const result = await service.answer('bob', 'salary bands');

    expect(result.citations).toEqual([]);
  });

  it('reports when nothing relevant is found', async () => {
    const result = await service.answer('alice', 'anything at all');

    expect(result.answer).toContain('could not find relevant content');
  });
});

import { chunkPages, chunkText } from './chunking';

describe('chunkText', () => {
  it('returns a single chunk for short text', () => {
    expect(chunkText('hello world')).toEqual(['hello world']);
  });

  it('splits long text into overlapping chunks that cover the whole input', () => {
    const text = 'a'.repeat(2500);
    const chunks = chunkText(text, 1000, 150);

    expect(chunks.map((chunk) => chunk.length)).toEqual([1000, 1000, 800]);
    expect(chunks.join('').length).toBeGreaterThanOrEqual(text.length);
  });

  it('returns nothing for blank text', () => {
    expect(chunkText('  \r\n ')).toEqual([]);
  });

  it('rejects an overlap that is not smaller than the chunk size', () => {
    expect(() => chunkText('text', 100, 100)).toThrow(RangeError);
  });
});

describe('chunkPages', () => {
  it('keeps the originating page number on every chunk', () => {
    const chunks = chunkPages([
      { num: 1, text: 'first page' },
      { num: 2, text: '' },
      { num: 3, text: 'x'.repeat(1500) },
    ]);

    expect(chunks.map((chunk) => chunk.page)).toEqual([1, 3, 3]);
  });
});

export interface TextPage {
  num: number;
  text: string;
}

export interface PageChunk {
  page: number;
  text: string;
}

export function chunkText(text: string, size = 1000, overlap = 150): string[] {
  if (overlap >= size) throw new RangeError('overlap must be smaller than size');

  const clean = text.replace(/\r/g, '').trim();
  const chunks: string[] = [];
  for (let start = 0; start < clean.length; start += size - overlap) {
    const chunk = clean.slice(start, start + size).trim();
    if (chunk) chunks.push(chunk);
    if (start + size >= clean.length) break;
  }
  return chunks;
}

/** Chunks each page independently so every chunk maps to an exact page for citations. */
export function chunkPages(pages: TextPage[], size = 1000, overlap = 150): PageChunk[] {
  return pages.flatMap((page) =>
    chunkText(page.text, size, overlap).map((text) => ({ page: page.num, text })),
  );
}

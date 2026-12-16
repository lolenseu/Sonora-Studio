export const MAX_TTS_WORDS = 10000;
export const CHUNK_TARGET_WORDS = 380;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function splitTextIntoChunks(
  text: string,
  maxWordsPerChunk = CHUNK_TARGET_WORDS
): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (countWords(clean) <= maxWordsPerChunk) {
    return [clean];
  }

  const paragraphs = clean
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const sentences: string[] = [];
  for (const para of paragraphs) {
    const parts = para.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g);
    if (parts) {
      for (const part of parts) {
        const trimmed = part.trim();
        if (trimmed) sentences.push(trimmed);
      }
    }
  }

  const chunks: string[] = [];
  let currentParts: string[] = [];
  let currentWords = 0;

  const flush = () => {
    if (currentParts.length > 0) {
      chunks.push(currentParts.join(" "));
      currentParts = [];
      currentWords = 0;
    }
  };

  for (const sentence of sentences) {
    const sWords = countWords(sentence);

    if (sWords > maxWordsPerChunk) {
      flush();
      const words = sentence.split(/\s+/);
      for (let i = 0; i < words.length; i += maxWordsPerChunk) {
        chunks.push(words.slice(i, i + maxWordsPerChunk).join(" "));
      }
      continue;
    }

    if (currentWords + sWords > maxWordsPerChunk && currentParts.length > 0) {
      flush();
    }

    currentParts.push(sentence);
    currentWords += sWords;
  }

  flush();
  return chunks;
}

export function groupDialogueTurns<T extends { text: string }>(
  turns: T[],
  maxWordsPerChunk = CHUNK_TARGET_WORDS
): T[][] {
  const groups: T[][] = [];
  let currentGroup: T[] = [];
  let currentWords = 0;

  for (const turn of turns) {
    const turnWords = countWords(turn.text);
    if (turnWords === 0) continue;

    if (
      currentWords + turnWords > maxWordsPerChunk &&
      currentGroup.length > 0
    ) {
      groups.push(currentGroup);
      currentGroup = [];
      currentWords = 0;
    }

    currentGroup.push(turn);
    currentWords += turnWords;
  }

  if (currentGroup.length > 0) {
    groups.push(currentGroup);
  }

  return groups;
}

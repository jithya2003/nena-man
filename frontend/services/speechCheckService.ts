/**
 * nena-man · frontend/services/speechCheckService.ts
 * Checks what a child said against the words on screen, using the M1 reading service.
 * There is no simulated result: without M1 this returns null and the child checks their
 * own recording.
 */

import { analyzeReadingWithAI } from '@/api/readingAIClient';
import type { WordResult } from '@/api/types';
import { USE_MOCK_READING_ANALYSIS } from '@/config/flags';

/** A child should not wait longer than this. */
const TIMEOUT_MS = 30000;

export interface CheckedWord {
  expected: string;
  /** What M1 recognised. Empty when it heard nothing. */
  heard: string;
  isRight: boolean;
}

const isM1Ready =
  !USE_MOCK_READING_ANALYSIS &&
  Boolean(process.env.EXPO_PUBLIC_READING_AI_BASE_URL) &&
  Boolean(process.env.EXPO_PUBLIC_READING_AI_API_KEY);

/** Ignores punctuation, spaces and invisible joiners. */
function plain(text: string): string {
  return text.replace(/[^඀-෿]/g, '');
}

function toCheckedWord({ expected, text, status }: WordResult): CheckedWord {
  const heard = status === 'omission' ? '' : text || '';
  // A hesitation is the right word said slowly, so it counts as right
  const isRight =
    status === 'correct' ||
    status === 'hesitation' ||
    (heard !== '' && plain(heard) === plain(expected));
  return { expected, heard, isRight };
}

/** One result per word, or null when M1 is not set up, fails or takes too long. */
export async function checkSpeech(
  audioUri: string,
  words: string[]
): Promise<CheckedWord[] | null> {
  if (!isM1Ready) return null;

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('M1 took too long')), TIMEOUT_MS);
  });
  try {
    const result = await Promise.race([analyzeReadingWithAI(audioUri, words.join(' ')), timeout]);
    const checked = (result.words || []).filter((w) => w.expected).map(toCheckedWord);
    // Without one result per word we cannot say which word was right
    return checked.length === words.length ? checked : null;
  } catch (err) {
    console.warn('[speechCheckService] M1 check failed:', err);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

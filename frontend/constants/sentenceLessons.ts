/**
 * nena-man · frontend/constants/sentenceLessons.ts
 * Sentences, pictures and steps for the sentence lessons.
 */

import { shuffle } from '@/utils/shuffle';

export interface Sentence {
  words: [string, string, string];
  /** Pictures for the first and second word. */
  pictures: [string, string];
}

const SENTENCES: Sentence[] = [
  { words: ['පූසා', 'කිරි', 'බොනවා'], pictures: ['🐱', '🥛'] },
  { words: ['හාවා', 'කැරට්', 'කනවා'], pictures: ['🐰', '🥕'] },
  { words: ['අම්මා', 'පොත', 'කියවනවා'], pictures: ['👩', '📖'] },
  { words: ['බල්ලා', 'බෝලය', 'අල්ලනවා'], pictures: ['🐶', '⚽'] },
  { words: ['ළමයා', 'පාසලට', 'යනවා'], pictures: ['🧒', '🏫'] },
];

/** Shown on the path: one stop per sentence, then a review. */
export const SENTENCE_STOPS = [...SENTENCES.map((s) => s.pictures[0]), '🏆'];

export type SentenceStep =
  | { type: 'speak'; words: string[]; picture: string }
  | { type: 'order'; sentence: Sentence; tiles: string[] }
  | { type: 'understand'; sentence: Sentence; answer: string; options: string[] };

export function scene(sentence: Sentence): string {
  return sentence.pictures.join('');
}

function speakSentence(sentence: Sentence): SentenceStep {
  return { type: 'speak', words: sentence.words, picture: scene(sentence) };
}

/** Words in a new order, so the sentence is never already made. */
function order(sentence: Sentence): SentenceStep {
  let tiles = shuffle(sentence.words);
  while (tiles.join() === sentence.words.join()) tiles = shuffle(sentence.words);
  return { type: 'order', sentence, tiles };
}

/** Each wrong picture shares half of the sentence, so both words have to be read. */
function understand(sentence: Sentence): SentenceStep {
  const [first, second] = sentence.pictures;
  const [other] = shuffle(SENTENCES.filter((s) => s !== sentence));
  const answer = scene(sentence);
  return {
    type: 'understand',
    sentence,
    answer,
    options: shuffle([answer, first + other.pictures[1], other.pictures[0] + second]),
  };
}

export function buildSentenceSteps(lessonIndex: number): SentenceStep[] {
  const sentence = SENTENCES[lessonIndex];
  if (!sentence) {
    const [a, b, c] = shuffle(SENTENCES);
    return [order(a), speakSentence(a), understand(b), speakSentence(c), understand(c)];
  }
  return [
    { type: 'speak', words: [sentence.words[0]], picture: sentence.pictures[0] },
    { type: 'speak', words: [sentence.words[1]], picture: sentence.pictures[1] },
    order(sentence),
    speakSentence(sentence),
    understand(sentence),
  ];
}

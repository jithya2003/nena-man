/**
 * nena-man · frontend/constants/soundLessons.ts
 * Words, pictures and steps for the sound lessons. Each lesson goes from hearing the
 * parts of a word to reading it.
 */

import { shuffle } from '@/utils/shuffle';

export interface SoundWord {
  picture: string;
  /** Spoken parts of the word, in order. Joined together they spell it. */
  parts: string[];
}

const WORDS = {
  flower: { picture: '🌸', parts: ['ම', 'ල'] },
  hand: { picture: '✋', parts: ['අ', 'ත'] },
  tooth: { picture: '🦷', parts: ['ද', 'ත'] },
  tree: { picture: '🌳', parts: ['ග', 'ස'] },
  eye: { picture: '👁️', parts: ['ඇ', 'ස'] },
  sun: { picture: '☀️', parts: ['ඉ', 'ර'] },
  ear: { picture: '👂', parts: ['ක', 'න'] },
  king: { picture: '🤴', parts: ['ර', 'ජා'] },
  snake: { picture: '🐍', parts: ['න', 'යා'] },
  elephant: { picture: '🐘', parts: ['අ', 'ලි', 'යා'] },
  star: { picture: '⭐', parts: ['ත', 'රු', 'ව'] },
  chair: { picture: '🪑', parts: ['පු', 'ටු', 'ව'] },
  monkey: { picture: '🐒', parts: ['ව', 'ඳු', 'රා'] },
  water: { picture: '💧', parts: ['ව', 'තු', 'ර'] },
  key: { picture: '🔑', parts: ['ය', 'තු', 'ර'] },
  spider: { picture: '🕷️', parts: ['ම', 'කු', 'ළු', 'වා'] },
  crab: { picture: '🦀', parts: ['ක', 'කු', 'ළු', 'වා'] },
  shoe: { picture: '👟', parts: ['ස', 'පත්', 'තු', 'ව'] },
  butterfly: { picture: '🦋', parts: ['ස', 'ම', 'න', 'ල', 'යා'] },
} satisfies Record<string, SoundWord>;

/** The target, the word that shares its sound, and two that do not. */
type SoundMatch = [SoundWord, SoundWord, SoundWord, SoundWord];

interface SoundLesson {
  word: SoundWord;
  firstSound: SoundMatch;
  lastSound: SoundMatch;
  /** Other pictures offered when the child reads the word. */
  readWith: [SoundWord, SoundWord];
}

/** Short words first, then longer ones. */
const SOUND_LESSONS: SoundLesson[] = [
  {
    word: WORDS.flower,
    firstSound: [WORDS.flower, WORDS.spider, WORDS.tree, WORDS.sun],
    lastSound: [WORDS.hand, WORDS.tooth, WORDS.flower, WORDS.ear],
    readWith: [WORDS.tree, WORDS.ear],
  },
  {
    word: WORDS.hand,
    firstSound: [WORDS.hand, WORDS.elephant, WORDS.ear, WORDS.king],
    lastSound: [WORDS.tree, WORDS.eye, WORDS.flower, WORDS.sun],
    readWith: [WORDS.tooth, WORDS.flower],
  },
  {
    word: WORDS.elephant,
    firstSound: [WORDS.ear, WORDS.crab, WORDS.flower, WORDS.snake],
    lastSound: [WORDS.elephant, WORDS.snake, WORDS.star, WORDS.tree],
    readWith: [WORDS.hand, WORDS.snake],
  },
  {
    word: WORDS.star,
    firstSound: [WORDS.monkey, WORDS.water, WORDS.star, WORDS.hand],
    lastSound: [WORDS.star, WORDS.chair, WORDS.ear, WORDS.elephant],
    readWith: [WORDS.chair, WORDS.key],
  },
  {
    word: WORDS.monkey,
    firstSound: [WORDS.butterfly, WORDS.shoe, WORDS.crab, WORDS.water],
    lastSound: [WORDS.key, WORDS.sun, WORDS.flower, WORDS.snake],
    readWith: [WORDS.water, WORDS.key],
  },
];

/** Shown on the path: one stop per lesson, then a review. */
export const SOUND_STOPS = [...SOUND_LESSONS.map((l) => l.word.picture), '🏆'];

export type SoundStep =
  | { type: 'clap'; word: SoundWord }
  | {
      type: 'matchSound';
      position: 'first' | 'last';
      word: SoundWord;
      answer: SoundWord;
      options: SoundWord[];
    }
  | { type: 'build'; word: SoundWord; tiles: string[] }
  | { type: 'read'; word: SoundWord; options: SoundWord[] };

export function spell(word: SoundWord): string {
  return word.parts.join('');
}

function matchSound(position: 'first' | 'last', match: SoundMatch): SoundStep {
  const [word, answer, ...others] = match;
  return { type: 'matchSound', position, word, answer, options: shuffle([answer, ...others]) };
}

/** Parts in a new order, so the word is never already built. */
function build(word: SoundWord): SoundStep {
  let tiles = shuffle(word.parts);
  while (tiles.join('') === spell(word)) tiles = shuffle(word.parts);
  return { type: 'build', word, tiles };
}

export function buildSoundSteps(lessonIndex: number): SoundStep[] {
  const lesson = SOUND_LESSONS[lessonIndex];
  if (!lesson) {
    const [a, b, c] = shuffle(SOUND_LESSONS);
    return [
      { type: 'clap', word: WORDS.butterfly },
      matchSound('first', a.firstSound),
      matchSound('last', b.lastSound),
      build(WORDS.water),
      { type: 'read', word: c.word, options: shuffle([c.word, ...c.readWith]) },
    ];
  }
  return [
    { type: 'clap', word: lesson.word },
    matchSound('first', lesson.firstSound),
    matchSound('last', lesson.lastSound),
    build(lesson.word),
    { type: 'read', word: lesson.word, options: shuffle([lesson.word, ...lesson.readWith]) },
  ];
}

/**
 * nena-man · frontend/constants/letterLessons.ts
 * Letters, pictures and steps for the picture-based letter lessons.
 */

import { shuffle } from '@/utils/shuffle';

export interface PictureWord {
  picture: string;
  /** Always starts with the plain letter it teaches, with no vowel sign on it. */
  word: string;
}

interface LetterLesson {
  letter: string;
  words: [PictureWord, PictureWord];
  /** Letters that are easy to mix up with this one. */
  similar: [string, string];
}

const LETTER_LESSONS: LetterLesson[] = [
  {
    letter: 'අ',
    words: [
      { picture: '🐘', word: 'අලියා' },
      { picture: '✋', word: 'අත' },
    ],
    similar: ['ආ', 'ඇ'],
  },
  {
    letter: 'ක',
    words: [
      { picture: '🦀', word: 'කකුළුවා' },
      { picture: '👂', word: 'කන' },
    ],
    similar: ['ග', 'න'],
  },
  {
    letter: 'ම',
    words: [
      { picture: '🌸', word: 'මල' },
      { picture: '🕷️', word: 'මකුළුවා' },
    ],
    similar: ['ප', 'ව'],
  },
  {
    letter: 'ර',
    words: [
      { picture: '🤴', word: 'රජා' },
      { picture: '🔴', word: 'රතු' },
    ],
    similar: ['ට', 'ද'],
  },
  {
    letter: 'ස',
    words: [
      { picture: '🦋', word: 'සමනලයා' },
      { picture: '👟', word: 'සපත්තුව' },
    ],
    similar: ['හ', 'ශ'],
  },
];

export interface MatchPair extends PictureWord {
  letter: string;
}

export type LessonStep =
  | { type: 'meet'; letter: string; words: PictureWord[] }
  | { type: 'pickPicture'; letter: string; answer: PictureWord; options: PictureWord[] }
  | { type: 'findLetter'; letter: string; tiles: string[] }
  | { type: 'pickLetter'; letter: string; answer: PictureWord; options: string[] }
  | { type: 'match'; letters: string[]; pairs: MatchPair[] };

/** Shown on the path: one stop per letter, then a review of all of them. */
export const LETTER_STOPS = [...LETTER_LESSONS.map((l) => l.letter), '🏆'];

function pickPicture(lesson: LetterLesson, wordIndex: 0 | 1): LessonStep {
  const answer = lesson.words[wordIndex];
  const others = shuffle(LETTER_LESSONS.filter((l) => l !== lesson)).slice(0, 2);
  return {
    type: 'pickPicture',
    letter: lesson.letter,
    answer,
    options: shuffle([answer, ...others.map((l) => shuffle(l.words)[0])]),
  };
}

function pickLetter(lesson: LetterLesson, wordIndex: 0 | 1): LessonStep {
  return {
    type: 'pickLetter',
    letter: lesson.letter,
    answer: lesson.words[wordIndex],
    options: shuffle([lesson.letter, ...lesson.similar]),
  };
}

function findLetter({ letter, similar }: LetterLesson): LessonStep {
  return {
    type: 'findLetter',
    letter,
    tiles: shuffle([letter, letter, letter, similar[0], similar[0], similar[1]]),
  };
}

function match(lessons: LetterLesson[]): LessonStep {
  const pairs = lessons.map((l) => ({ letter: l.letter, ...shuffle(l.words)[0] }));
  return {
    type: 'match',
    letters: shuffle(pairs.map((p) => p.letter)),
    pairs: shuffle(pairs),
  };
}

export function buildLessonSteps(lessonIndex: number): LessonStep[] {
  const lesson = LETTER_LESSONS[lessonIndex];
  if (!lesson) {
    const [a, b, c, d, e] = shuffle(LETTER_LESSONS);
    return [pickPicture(a, 0), pickLetter(b, 1), findLetter(c), pickLetter(d, 0), match([e, a, b])];
  }
  const others = shuffle(LETTER_LESSONS.filter((l) => l !== lesson)).slice(0, 2);
  return [
    { type: 'meet', letter: lesson.letter, words: lesson.words },
    pickPicture(lesson, 0),
    findLetter(lesson),
    pickLetter(lesson, 1),
    match([lesson, ...others]),
  ];
}

/**
 * nena-man · frontend/constants/wordLessons.ts
 * Words, pictures and steps for the word lessons. Each lesson practises one group of
 * vowel signs (pillam).
 */

import { shuffle } from '@/utils/shuffle';

export interface LessonWord {
  picture: string;
  /** Joined together, these spell the word. */
  parts: string[];
  /** Which part the child fills in, and two wrong choices for it. */
  gap: number;
  gapOthers: [string, string];
  /** Real words that look similar. */
  lookalikes: [string, string];
}

type WordGroup = [LessonWord, LessonWord, LessonWord];

const WORD_GROUPS: WordGroup[] = [
  // No vowel signs
  [
    { picture: '🌸', parts: ['ම', 'ල'], gap: 1, gapOthers: ['ද', 'ක'], lookalikes: ['වල', 'මස'] },
    { picture: '🌳', parts: ['ග', 'ස'], gap: 0, gapOthers: ['ක', 'ප'], lookalikes: ['ගල', 'රස'] },
    { picture: '👂', parts: ['ක', 'න'], gap: 1, gapOthers: ['ප', 'ස'], lookalikes: ['කල', 'කර'] },
  ],
  // ා
  [
    {
      picture: '🐰',
      parts: ['හා', 'වා'],
      gap: 0,
      gapOthers: ['හි', 'හු'],
      lookalikes: ['හාල්', 'මාමා'],
    },
    {
      picture: '🤴',
      parts: ['ර', 'ජා'],
      gap: 1,
      gapOthers: ['ජි', 'ජෙ'],
      lookalikes: ['රට', 'රජය'],
    },
    {
      picture: '🦆',
      parts: ['තා', 'රා', 'වා'],
      gap: 1,
      gapOthers: ['රි', 'රු'],
      lookalikes: ['තාත්තා', 'තරුව'],
    },
  ],
  // ි
  [
    {
      picture: '🥛',
      parts: ['කි', 'රි'],
      gap: 1,
      gapOthers: ['ර', 'රු'],
      lookalikes: ['කිඹුලා', 'ගිරවා'],
    },
    {
      picture: '🍇',
      parts: ['මි', 'දි'],
      gap: 0,
      gapOthers: ['ම', 'මු'],
      lookalikes: ['මිටි', 'මුදු'],
    },
    {
      picture: '🏠',
      parts: ['නි', 'ව', 'ස'],
      gap: 0,
      gapOthers: ['න', 'නු'],
      lookalikes: ['නිවාඩු', 'දවස'],
    },
  ],
  // ු
  [
    {
      picture: '☂️',
      parts: ['කු', 'ඩ', 'ය'],
      gap: 0,
      gapOthers: ['ක', 'කි'],
      lookalikes: ['කඩය', 'කූඩය'],
    },
    {
      picture: '🪑',
      parts: ['පු', 'ටු', 'ව'],
      gap: 0,
      gapOthers: ['ප', 'පි'],
      lookalikes: ['පුතා', 'කූඩුව'],
    },
    {
      picture: '🐓',
      parts: ['කු', 'කු', 'ළා'],
      gap: 1,
      gapOthers: ['ක', 'කි'],
      lookalikes: ['කකුල', 'කකුළුවා'],
    },
  ],
  // ෙ and ො
  [
    {
      picture: '📖',
      parts: ['පො', 'ත'],
      gap: 0,
      gapOthers: ['ප', 'පෙ'],
      lookalikes: ['පොල්', 'පෙත'],
    },
    {
      picture: '🚪',
      parts: ['දො', 'ර'],
      gap: 0,
      gapOthers: ['ද', 'දෙ'],
      lookalikes: ['දර', 'දෙක'],
    },
    {
      picture: '🍌',
      parts: ['කෙ', 'සෙල්'],
      gap: 0,
      gapOthers: ['ක', 'කො'],
      lookalikes: ['කෙස්', 'කෙටි'],
    },
  ],
];

/** Shown on the path: one stop per group, then a review. */
export const WORD_STOPS = [...WORD_GROUPS.map(([word]) => word.picture), '🏆'];

export type WordStep =
  | { type: 'meet'; words: LessonWord[] }
  | { type: 'pickWord'; word: LessonWord; options: string[] }
  | { type: 'fillPart'; word: LessonWord; options: string[] }
  | { type: 'match'; left: string[]; right: LessonWord[] }
  | { type: 'read'; word: LessonWord; options: LessonWord[] };

export function spellWord(word: LessonWord): string {
  return word.parts.join('');
}

function pickWord(word: LessonWord): WordStep {
  return { type: 'pickWord', word, options: shuffle([spellWord(word), ...word.lookalikes]) };
}

function fillPart(word: LessonWord): WordStep {
  return { type: 'fillPart', word, options: shuffle([word.parts[word.gap], ...word.gapOthers]) };
}

function match(words: LessonWord[]): WordStep {
  return { type: 'match', left: shuffle(words.map(spellWord)), right: shuffle(words) };
}

export function buildWordSteps(lessonIndex: number): WordStep[] {
  const group = WORD_GROUPS[lessonIndex];
  if (!group) {
    // One word from each group
    const [a, b, c, d, e] = shuffle(WORD_GROUPS.map((words) => shuffle(words)[0]));
    return [
      pickWord(a),
      fillPart(b),
      pickWord(c),
      match([d, e, a]),
      { type: 'read', word: d, options: shuffle([d, b, e]) },
    ];
  }
  // A different word gets each task when the lesson is played again
  const [a, b, c] = shuffle(group);
  return [
    { type: 'meet', words: group },
    pickWord(a),
    fillPart(b),
    match(group),
    { type: 'read', word: c, options: shuffle(group) },
  ];
}

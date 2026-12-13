/**
 * nena-man · frontend/utils/lessonProgress.ts
 * How many stops a child has finished on each lesson path. Saved on this device only.
 */

import { LETTER_STOPS } from '@/constants/letterLessons';
import { SENTENCE_STOPS } from '@/constants/sentenceLessons';
import { SOUND_STOPS } from '@/constants/soundLessons';
import { WORD_STOPS } from '@/constants/wordLessons';
import { AppStorage } from '@/utils/storage';

export type LessonPathName = 'letter_path' | 'sound_path' | 'word_path' | 'sentence_path';

export interface LessonPathProgress {
  name: LessonPathName;
  completed: number;
  total: number;
}

const PATH_TOTALS: Record<LessonPathName, number> = {
  letter_path: LETTER_STOPS.length,
  sound_path: SOUND_STOPS.length,
  word_path: WORD_STOPS.length,
  sentence_path: SENTENCE_STOPS.length,
};

function storageKey(name: LessonPathName, childId: string): string {
  return `@nena_man_${name}_${childId}`;
}

export async function getCompletedStops(name: LessonPathName, childId: string): Promise<number> {
  const saved = Number(await AppStorage.getItem(storageKey(name, childId))) || 0;
  return Math.max(0, Math.min(saved, PATH_TOTALS[name]));
}

export function saveCompletedStops(
  name: LessonPathName,
  childId: string,
  completed: number
): Promise<void> {
  return AppStorage.setItem(storageKey(name, childId), String(completed));
}

export function getLessonProgress(childId: string): Promise<LessonPathProgress[]> {
  return Promise.all(
    (Object.keys(PATH_TOTALS) as LessonPathName[]).map(async (name) => ({
      name,
      completed: await getCompletedStops(name, childId),
      total: PATH_TOTALS[name],
    }))
  );
}

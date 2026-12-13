/**
 * nena-man · frontend/utils/practiceHints.ts
 * What to practise next, taken only from errors recorded in reading sessions.
 */

import type { ErrorType, ReadingSessionRecord } from '@/types';

export type ErrorCounts = Record<ErrorType, number>;

function toErrorType(type: string | undefined): ErrorType | null {
  const name = (type || '').toLowerCase();
  if (name.includes('substitution') || name === 'sub') return 'substitution';
  if (name.includes('omission') || name === 'omi') return 'omission';
  if (name.includes('reversal') || name === 'rev') return 'reversal';
  if (name.includes('hesitation') || name === 'pause') return 'hesitation';
  return null;
}

export function countErrors(sessions: ReadingSessionRecord[]): ErrorCounts {
  const counts: ErrorCounts = { substitution: 0, omission: 0, reversal: 0, hesitation: 0 };
  sessions.forEach((session) => {
    const analysis = session.results?.errorAnalysis;
    if (!analysis) return;
    let listedHesitations = 0;
    (analysis.errors || []).forEach((error) => {
      const type = toErrorType(error.type);
      if (type === 'hesitation') listedHesitations += 1;
      else if (type) counts[type] += 1;
    });
    // Both describe the same pauses, so they are not added together
    counts.hesitation += Math.max(listedHesitations, analysis.hesitationCount || 0);
  });
  return counts;
}

export function getMostCommonError(counts: ErrorCounts): ErrorType | null {
  const [type, count] = (Object.entries(counts) as [ErrorType, number][]).reduce((a, b) =>
    b[1] > a[1] ? b : a
  );
  return count > 0 ? type : null;
}

/** Words the child read wrongly, most recent first, without repeats. */
export function getMissedWords(sessions: ReadingSessionRecord[], limit = 5): string[] {
  const words = sessions
    .flatMap((s) => s.results?.errorAnalysis?.words || [])
    .filter((w) => w.status === 'error')
    .map((w) => (w.expected || '').trim())
    .filter(Boolean);
  return Array.from(new Set(words)).slice(0, limit);
}

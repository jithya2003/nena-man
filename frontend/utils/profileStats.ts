/**
 * nena-man · frontend/utils/profileStats.ts
 * Values shown on the student profile, worked out from saved reading sessions.
 */

import type { ReadingSessionRecord } from '@/types';

/** Generic names the app fills in when the real name is unknown. */
const PLACEHOLDER_NAMES = ['ශිෂ්‍යයා', 'ශිෂ්‍ය ගිණුම', 'සිසුවා', 'student', 'child'].map(normaliseName);

function normaliseName(name: string): string {
  // Sinhala text may or may not contain a zero-width joiner
  return name.replace(/‍/g, '').trim().toLowerCase();
}

/** The first candidate that is a real name, not an email address or a placeholder. */
export function getRealName(...candidates: Array<string | null | undefined>): string | null {
  for (const candidate of candidates) {
    const name = candidate?.trim();
    if (name && !name.includes('@') && !PLACEHOLDER_NAMES.includes(normaliseName(name))) {
      return name;
    }
  }
  return null;
}

function sessionTime(session: ReadingSessionRecord): number {
  return session.startTime || Date.parse(session.createdAt) || 0;
}

/** Calendar day in the device's own time zone. */
function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Consecutive local days with a session, ending today or yesterday. */
export function getLocalStreak(sessions: ReadingSessionRecord[], now: Date = new Date()): number {
  const days = new Set(
    sessions.map(sessionTime).filter(Boolean).map((time) => localDayKey(new Date(time)))
  );
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(localDayKey(day))) day.setDate(day.getDate() - 1);

  let streak = 0;
  while (days.has(localDayKey(day))) {
    streak += 1;
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

export type SkillKey = 'words' | 'sentences' | 'fluency';

export interface SkillScore {
  key: SkillKey;
  /** 0 to 100 */
  score: number;
}

export interface ProfileStats {
  sessionCount: number;
  streak: number;
  /** 0 to 100, or null when no session has an accuracy. */
  averageAccuracy: number | null;
  /** Average of the skill scores, or null when there are none. */
  overallProgress: number | null;
  /** Only skills that saved sessions measure, best first. */
  skills: SkillScore[];
  nextActivity: { id: string | null; title: string } | null;
}

function average(values: Array<number | null | undefined>): number | null {
  const numbers = values.filter((v): v is number => Number.isFinite(v));
  if (numbers.length === 0) return null;
  const mean = numbers.reduce((sum, v) => sum + v, 0) / numbers.length;
  return Math.max(0, Math.min(100, Math.round(mean)));
}

/** @param sessions Sessions for one child, newest first, as getChildSessions returns them. */
export function getProfileStats(sessions: ReadingSessionRecord[]): ProfileStats {
  const words = sessions.flatMap((s) => s.results?.errorAnalysis?.words || []);
  const sentenceSessions = sessions.filter((s) => /\S\s+\S/.test(s.textContent || ''));

  const scores: Record<SkillKey, number | null> = {
    words: average(words.map((w) => (w.status === 'correct' ? 100 : 0))),
    sentences: average(sentenceSessions.map((s) => s.overallAccuracy)),
    fluency: average(sessions.map((s) => s.results?.errorAnalysis?.fluencyScore)),
  };
  const skills = (Object.keys(scores) as SkillKey[])
    .flatMap((key) => {
      const score = scores[key];
      return score === null ? [] : [{ key, score }];
    })
    .sort((a, b) => b.score - a.score);

  const recommendation = sessions.find((s) => s.results?.recommendation?.nextActivity)?.results
    .recommendation;

  return {
    sessionCount: sessions.length,
    streak: getLocalStreak(sessions),
    averageAccuracy: average(sessions.map((s) => s.overallAccuracy)),
    overallProgress: average(skills.map((s) => s.score)),
    skills,
    nextActivity: recommendation
      ? { id: recommendation.nextActivityId || null, title: recommendation.nextActivity }
      : null,
  };
}

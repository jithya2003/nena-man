/**
 * nena-man · frontend/services/recommendationService.ts
 * Module 3: Adaptive Learning Recommendation Engine client for the parent and teacher screens.
 *
 * Nothing here is invented on the device:
 *   - Live mode asks the Flask engine (POST /api/v1/recommendation/next), sending only values
 *     that were recorded for the child.
 *   - Mock mode returns the demo recommendation saved with the child's latest session.
 *   - Without enough recorded data, or when the engine cannot be reached, there is no
 *     recommendation and the result says why.
 */

import axios from 'axios';
import { USE_MOCK_RECOMMENDATION } from '@/config/flags';
import type { M3Response, ReadingSessionRecord, XAIFactor } from '@/types';

const RAW_API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:5000';
const API_BASE_URL = RAW_API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export type RecommendationResult =
  | { status: 'ok'; data: M3Response }
  /** No session has the values the engine needs. */
  | { status: 'no_data'; data: null }
  /** The engine could not be reached or gave no usable answer. */
  | { status: 'unavailable'; data: null };

const NO_DATA: RecommendationResult = { status: 'no_data', data: null };
const UNAVAILABLE: RecommendationResult = { status: 'unavailable', data: null };

function toLines(rationale: string | string[] | null | undefined): string[] {
  const lines = Array.isArray(rationale) ? rationale : [rationale];
  return lines.filter((line): line is string => Boolean(line && line.trim()));
}

function getErrorCount(session: ReadingSessionRecord): number | null {
  const analysis = session.results?.errorAnalysis;
  if (Number.isFinite(analysis?.errorCount)) return analysis!.errorCount;
  return Array.isArray(analysis?.errors) ? analysis!.errors.length : null;
}

function getSavedRecommendation(sessions: ReadingSessionRecord[]): RecommendationResult {
  const saved = sessions.find((s) => s.results?.recommendation?.nextActivity)?.results
    .recommendation;
  if (!saved) return NO_DATA;
  return {
    status: 'ok',
    data: {
      recommendation: saved.difficultyAction,
      nextActivityId: saved.nextActivityId || '',
      nextActivityLabel: saved.nextActivity,
      targetPhonemeSkill: '',
      rationale: toLines(saved.rationale),
      confidence: null,
      xaiFactors: saved.xaiFactors || [],
      shapExplanation: saved.shapExplanation || undefined,
    },
  };
}

export const recommendationService = {
  /** @param sessions One child's sessions, newest first, as getChildSessions returns them. */
  async getNextRecommendation(
    childId: string,
    sessions: ReadingSessionRecord[]
  ): Promise<RecommendationResult> {
    if (USE_MOCK_RECOMMENDATION) return getSavedRecommendation(sessions);

    // The engine fills in missing accuracy (80%) and error counts itself and then quotes them
    // in its reason, so it is only asked when both were recorded.
    const measured = sessions.filter(
      (s) => Number.isFinite(s.overallAccuracy) && getErrorCount(s) !== null
    );
    const latest = measured[0];
    if (!latest) return NO_DATA;

    const pause = latest.results?.errorAnalysis?.pauseDuration;
    const difficulty = latest.results?.textDifficulty?.difficultyLevel;
    const behavior = latest.results?.behaviorState?.behavioralState;
    const hasPause = Number.isFinite(pause);

    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/v1/recommendation/next`,
        {
          child_id: childId,
          // As fractions: the engine reads any value up to 1 as a fraction
          reading_accuracy: latest.overallAccuracy! / 100,
          previous_accuracy: measured[1] ? measured[1].overallAccuracy! / 100 : undefined,
          error_count: getErrorCount(latest),
          text_difficulty: difficulty || undefined,
          behavior_state: behavior || undefined,
          response_latency_ms: hasPause ? pause! * 1000 : undefined,
        },
        { timeout: 7000 }
      );

      const raw = res.data;
      if (!raw?.recommendation || !raw?.nextActivityLabel) return UNAVAILABLE;

      // Factors the engine worked out from its own default values say nothing about this child
      const assumed = new Set<string | undefined>(['skill_id', 'attempt_count']);
      if (!hasPause) assumed.add('response_time_avg');
      if (!difficulty) assumed.add('text_difficulty').add('current_difficulty');
      if (!behavior) assumed.add('behaviour_state');
      if (!measured[1]) assumed.add('previous_accuracy').add('accuracy_trend');

      return {
        status: 'ok',
        data: {
          recommendation: raw.recommendation,
          difficultyAction: raw.recommendation,
          nextActivityId: raw.nextActivityId || '',
          nextActivityLabel: raw.nextActivityLabel,
          targetPhonemeSkill: raw.targetPhonemeSkill || '',
          rationale: toLines(raw.rationale),
          confidence: Number.isFinite(raw.confidence) ? raw.confidence : null,
          xaiFactors: ((raw.xaiFactors || []) as XAIFactor[]).filter(
            (factor) => !assumed.has(factor.featureKey)
          ),
          shapExplanation: raw.shapExplanation || undefined,
        },
      };
    } catch (err) {
      console.warn('[recommendationService] Engine request failed:', err);
      return UNAVAILABLE;
    }
  },

  /** The engine's own reason, or null when it gave none in Sinhala. */
  getSinhalaReason(data: M3Response): string | null {
    const lines = toLines(data.rationale).filter((line) => /[඀-෿]/.test(line));
    return lines.length > 0 ? lines.join(' ') : null;
  },

  /** Activity names come as "සිංහල නම (English name)". */
  getActivityName(label: string, isSinhala: boolean): string {
    const match = label.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    if (!match) return label;
    return isSinhala ? match[1] : match[2];
  },
};

export default recommendationService;

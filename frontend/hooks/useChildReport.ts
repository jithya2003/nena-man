import { useCallback, useEffect, useRef, useState } from 'react';
import { recommendationService, RecommendationResult } from '@/services/recommendationService';
import { sessionService } from '@/services/sessionService';
import type { ReadingSessionRecord } from '@/types';

/** Sessions used for averages and practice hints. */
const SESSION_LIMIT = 20;

export interface ChildReport {
  /** Newest first. */
  sessions: ReadingSessionRecord[];
  recommendation: RecommendationResult | null;
  isLoading: boolean;
  /** Only this device's copy could be read, so sessions may be missing. */
  isCloudUnavailable: boolean;
  reload: () => void;
}

/** One child's recorded sessions and the engine's recommendation for them. */
export function useChildReport(childId: string): ChildReport {
  const [sessions, setSessions] = useState<ReadingSessionRecord[]>([]);
  const [recommendation, setRecommendation] = useState<RecommendationResult | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(childId));
  const [isCloudUnavailable, setIsCloudUnavailable] = useState(false);
  const loadIdRef = useRef(0);

  const reload = useCallback(async () => {
    // A slow answer for one child must never appear under another child's name
    const loadId = ++loadIdRef.current;
    const isCurrent = () => loadId === loadIdRef.current;
    setSessions([]);
    setRecommendation(null);
    setIsCloudUnavailable(false);
    setIsLoading(Boolean(childId));
    if (!childId) return;

    let list: ReadingSessionRecord[] = [];
    try {
      list = await sessionService.getChildSessions(childId, SESSION_LIMIT, () => {
        if (isCurrent()) setIsCloudUnavailable(true);
      });
    } catch (err) {
      console.warn('[useChildReport] Could not read sessions:', err);
      if (isCurrent()) setIsCloudUnavailable(true);
    }
    if (!isCurrent()) return;
    setSessions(list);
    setIsLoading(false);

    const result = await recommendationService.getNextRecommendation(childId, list);
    if (isCurrent()) setRecommendation(result);
  }, [childId]);

  useEffect(() => {
    reload();
    return () => {
      loadIdRef.current += 1;
    };
  }, [reload]);

  return { sessions, recommendation, isLoading, isCloudUnavailable, reload };
}

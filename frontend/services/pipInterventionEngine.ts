/**
 * nena-man · frontend/services/pipInterventionEngine.ts
 * Module 4: Adaptive Behavioral-State Intervention Decision Engine (Sinhala UI)
 * Researcher: Pushpakumara A. S. P. L. T. (IT23177246)
 */

import type { BehavioralState, BehaviorStateResult } from '@/api/types';

export type PipEmotion =
  | 'happy'
  | 'excited'
  | 'sad'
  | 'calm'
  | 'thinking'
  | 'sleeping'
  | 'encouraging'
  | 'celebrating';

export type PipExpression = PipEmotion;

export type PipGameId =
  | 'breathing'
  | 'bubble'
  | 'star'
  | 'garden'
  | 'memory'
  | 'puzzle'
  | 'color';

export type PipGameRoute =
  | '/(child)/game-breathing'
  | '/(child)/game-bubble'
  | '/(child)/game-star'
  | '/(child)/game-garden'
  | '/(child)/game-memory'
  | '/(child)/game-puzzle'
  | '/(child)/game-color';

export interface PipGameMeta {
  id: PipGameId;
  title: string;
  shortInstruction: string;
  route: PipGameRoute;
  category: 'intervention' | 'optional';
  targetStates: BehavioralState[];
  accentColor: string;
  cardBg: string;
  pillBg: string;
  borderColor: string;
  borderBottomColor: string;
  pipMood: PipEmotion;
  pipIntro: string;
  recommendedDurationSec: number;
  durationLabelSi: string;
}

export const PIP_GAMES: PipGameMeta[] = [
  {
    id: 'breathing',
    title: 'හුස්ම ගමු',
    shortInstruction: 'හුස්ම ගන්න',
    route: '/(child)/game-breathing',
    category: 'intervention',
    targetStates: ['Frustrated'],
    accentColor: '#0284C7',
    cardBg: '#E0F2FE',
    pillBg: '#38BDF8',
    borderColor: '#BAE6FD',
    borderBottomColor: '#7DD3FC',
    pipMood: 'calm',
    pipIntro: 'අපි එකට හුස්ම ගමු!',
    recommendedDurationSec: 60,
    durationLabelSi: 'මිනිත්තු 1',
  },
  {
    id: 'bubble',
    title: 'බුබුළු පුපුරවමු',
    shortInstruction: 'බුබුළු ස්පර්ශ කරන්න',
    route: '/(child)/game-bubble',
    category: 'intervention',
    targetStates: ['Frustrated'],
    accentColor: '#DB2777',
    cardBg: '#FCE7F3',
    pillBg: '#F472B6',
    borderColor: '#FBCFE8',
    borderBottomColor: '#F9A8D4',
    pipMood: 'excited',
    pipIntro: 'බුබුළු ස්පර්ශ කරමු!',
    recommendedDurationSec: 60,
    durationLabelSi: 'මිනිත්තු 1',
  },
  {
    id: 'star',
    title: 'තරු සොයමු',
    shortInstruction: 'තරුව සොයන්න',
    route: '/(child)/game-star',
    category: 'intervention',
    targetStates: ['Distracted'],
    accentColor: '#4F46E5',
    cardBg: '#EDE9FE',
    pillBg: '#6366F1',
    borderColor: '#DDD6FE',
    borderBottomColor: '#C4B5FD',
    pipMood: 'thinking',
    pipIntro: 'දිලිසෙන තරුව සොයමු!',
    recommendedDurationSec: 45,
    durationLabelSi: 'තත්පර 45',
  },
  {
    id: 'garden',
    title: 'නිදහස් උයන',
    shortInstruction: 'උයන බලමු',
    route: '/(child)/game-garden',
    category: 'intervention',
    targetStates: ['Overwhelmed'],
    accentColor: '#16A34A',
    cardBg: '#DCFCE7',
    pillBg: '#4ADE80',
    borderColor: '#BBF7D0',
    borderBottomColor: '#86EFAC',
    pipMood: 'calm',
    pipIntro: 'නිදහස් උයනට යමු!',
    recommendedDurationSec: 60,
    durationLabelSi: 'මිනිත්තු 1',
  },
  {
    id: 'memory',
    title: 'මතක තරගය',
    shortInstruction: 'යුගල සොයන්න',
    route: '/(child)/game-memory',
    category: 'optional',
    targetStates: [],
    accentColor: '#D97706',
    cardBg: '#FEF3C7',
    pillBg: '#FBBF24',
    borderColor: '#FDE68A',
    borderBottomColor: '#FCD34D',
    pipMood: 'happy',
    pipIntro: 'සමාන රූප සොයමු!',
    recommendedDurationSec: 90,
    durationLabelSi: 'මිනිත්තු 1.5',
  },
  {
    id: 'puzzle',
    title: 'පින්තූර සකසමු',
    shortInstruction: 'රූප තෝරන්න',
    route: '/(child)/game-puzzle',
    category: 'optional',
    targetStates: [],
    accentColor: '#2563EB',
    cardBg: '#DBEAFE',
    pillBg: '#60A5FA',
    borderColor: '#BFDBFE',
    borderBottomColor: '#93C5FD',
    pipMood: 'encouraging',
    pipIntro: 'පින්තූර සකසමු!',
    recommendedDurationSec: 90,
    durationLabelSi: 'මිනිත්තු 1.5',
  },
  {
    id: 'color',
    title: 'පාට කරමු',
    shortInstruction: 'පාට ගාන්න',
    route: '/(child)/game-color',
    category: 'optional',
    targetStates: [],
    accentColor: '#C026D3',
    cardBg: '#FAE8FF',
    pillBg: '#E879F9',
    borderColor: '#F5D0FE',
    borderBottomColor: '#F0ABFC',
    pipMood: 'happy',
    pipIntro: 'ලස්සනට පාට කරමු!',
    recommendedDurationSec: 120,
    durationLabelSi: 'මිනිත්තු 2',
  },
];

export const PIP_GAMES_BY_ID: Record<PipGameId, PipGameMeta> = PIP_GAMES.reduce(
  (acc, game) => {
    acc[game.id] = game;
    return acc;
  },
  {} as Record<PipGameId, PipGameMeta>
);

export const MIN_INTERVENTION_CONFIDENCE = 0.55;

export interface AdaptiveDecisionInput {
  behavioralState: BehavioralState;
  confidence: number;
  preferredFrustratedGame?: 'breathing' | 'bubble';
}

export interface AdaptiveDecisionResult {
  behavioralState: BehavioralState;
  confidence: number;
  confidenceAccepted: boolean;
  shouldIntervene: boolean;
  action: 'continue_reading' | 'launch_intervention' | 'monitor_low_confidence';
  selectedGame: PipGameMeta | null;
  alternativeGame: PipGameMeta | null;
  pipExpression: PipEmotion;
  pipMessage: string;
  stateLabelSi: string;
}

const STATE_LABELS_SI: Record<BehavioralState, string> = {
  Engaged: 'උනන්දුවෙන්',
  Distracted: 'අවධානය බිඳී',
  Frustrated: 'අපහසුතාවයෙන්',
  Overwhelmed: 'වෙහෙසකරයි',
  Overloaded: 'විවේකය අවශ්‍යයි',
};

/**
 * Deterministic rule engine mapping the 5 behavioral states to Sinhala Pip interventions.
 */
export function resolveAdaptiveIntervention(
  input: AdaptiveDecisionInput
): AdaptiveDecisionResult {
  const { behavioralState, confidence, preferredFrustratedGame = 'breathing' } = input;
  const clampedConfidence = Math.max(
    0,
    Math.min(1, Number.isFinite(confidence) ? confidence : 0)
  );
  const confidenceAccepted = clampedConfidence >= MIN_INTERVENTION_CONFIDENCE;
  const stateLabelSi = STATE_LABELS_SI[behavioralState] || behavioralState;

  if (behavioralState === 'Engaged') {
    return {
      behavioralState,
      confidence: clampedConfidence,
      confidenceAccepted,
      shouldIntervene: false,
      action: 'continue_reading',
      selectedGame: null,
      alternativeGame: null,
      pipExpression: 'happy',
      pipMessage: 'හරිම හොඳයි! දිගටම කියවමු!',
      stateLabelSi,
    };
  }

  if (!confidenceAccepted) {
    return {
      behavioralState,
      confidence: clampedConfidence,
      confidenceAccepted: false,
      shouldIntervene: false,
      action: 'monitor_low_confidence',
      selectedGame: null,
      alternativeGame: null,
      pipExpression: 'encouraging',
      pipMessage: 'කමක් නෑ! හෙමින් කියවමු.',
      stateLabelSi,
    };
  }

  switch (behavioralState) {
    case 'Distracted':
      return {
        behavioralState,
        confidence: clampedConfidence,
        confidenceAccepted: true,
        shouldIntervene: true,
        action: 'launch_intervention',
        selectedGame: PIP_GAMES_BY_ID.star,
        alternativeGame: null,
        pipExpression: 'thinking',
        pipMessage: 'තරු සොයමුද?',
        stateLabelSi,
      };

    case 'Frustrated': {
      const primary =
        preferredFrustratedGame === 'bubble'
          ? PIP_GAMES_BY_ID.bubble
          : PIP_GAMES_BY_ID.breathing;
      const secondary =
        preferredFrustratedGame === 'bubble'
          ? PIP_GAMES_BY_ID.breathing
          : PIP_GAMES_BY_ID.bubble;
      return {
        behavioralState,
        confidence: clampedConfidence,
        confidenceAccepted: true,
        shouldIntervene: true,
        action: 'launch_intervention',
        selectedGame: primary,
        alternativeGame: secondary,
        pipExpression: 'calm',
        pipMessage: 'ටිකක් හුස්ම ගමුද?',
        stateLabelSi,
      };
    }

    case 'Overwhelmed':
      return {
        behavioralState,
        confidence: clampedConfidence,
        confidenceAccepted: true,
        shouldIntervene: true,
        action: 'launch_intervention',
        selectedGame: PIP_GAMES_BY_ID.garden,
        alternativeGame: null,
        pipExpression: 'calm',
        pipMessage: 'නිදහස් උයනට යමු!',
        stateLabelSi,
      };

    case 'Overloaded':
      return {
        behavioralState,
        confidence: clampedConfidence,
        confidenceAccepted: true,
        shouldIntervene: true,
        action: 'launch_intervention',
        selectedGame: PIP_GAMES_BY_ID.garden,
        alternativeGame: null,
        pipExpression: 'calm',
        pipMessage: 'නිදහස් උයනට යමු!',
        stateLabelSi,
      };
  }
}

export function normalizeBackendBehaviorPayload(
  payload: Partial<BehaviorStateResult> & Record<string, any>
): AdaptiveDecisionInput {
  const rawState = String(
    payload?.behavioralState ?? payload?.behaviour_state ?? 'Engaged'
  ).trim();

  const validStates: BehavioralState[] = [
    'Engaged',
    'Distracted',
    'Frustrated',
    'Overwhelmed',
    'Overloaded',
  ];
  const matchedState =
    validStates.find((s) => s.toLowerCase() === rawState.toLowerCase()) ?? 'Engaged';

  const rawConfidence = Number(
    payload?.predictionConfidence ?? payload?.confidence ?? 0.5
  );

  const recommendedRoute = String(
    payload?.recommendedIntervention ?? payload?.intervention?.game ?? ''
  ).toLowerCase();

  return {
    behavioralState: matchedState,
    confidence: Number.isFinite(rawConfidence) ? rawConfidence : 0.5,
    preferredFrustratedGame: recommendedRoute.includes('bubble') ? 'bubble' : 'breathing',
  };
}

export const DEMO_BEHAVIOR_PRESETS: Array<{
  state: BehavioralState;
  confidence: number;
  labelSi: string;
  emoji: string;
  pillColor: string;
}> = [
    { state: 'Engaged', confidence: 0.92, labelSi: 'උනන්දු', emoji: '✨', pillColor: '#10B981' },
    { state: 'Distracted', confidence: 0.86, labelSi: 'අවධානය', emoji: '⭐', pillColor: '#6366F1' },
    { state: 'Frustrated', confidence: 0.88, labelSi: 'අපහසු', emoji: '🫧', pillColor: '#EC4899' },
    { state: 'Overwhelmed', confidence: 0.84, labelSi: 'වෙහෙස', emoji: '🌿', pillColor: '#22C55E' },
    { state: 'Overloaded', confidence: 0.90, labelSi: 'විවේක', emoji: '🌙', pillColor: '#8B5CF6' },
  ];

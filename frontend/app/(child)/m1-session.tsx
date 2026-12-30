import React, { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Modal,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Speech from 'expo-speech';
import {
  getTextDifficulty,
  TextDifficultyResult,
  splitSinhalaGraphemes,
  SplitWord,
  getApplicableSupportLevels,
  getNextValidSupportLevel,
  SupportLevelNumber,
} from '@/services/readingTextService';
import type { TextDifficultySuccessResponse, DifficultyLevel } from '@/api/types';
import { useAuth } from '@/context/AuthContext';
import { YeahDoodleAnimation } from '@/components/YeahDoodleAnimation';
import Svg, { Path } from 'react-native-svg';
import {
  ThemeColors,
  ThemeSpacing,
  ThemeRadius,
  ThemeShadow,
} from '@/constants/theme';
import AppText from '@/components/AppText';
import VoiceAssessmentModal from '@/components/VoiceAssessmentModal';
import RewardsModal from '@/components/RewardsModal';
import DevicePermissionModal from '@/components/DevicePermissionModal';
import { useReadingSession } from '@/hooks/useReadingSession';
import { useInteractionTracker } from '@/hooks/useInteractionTracker';
import { useConsentPrivacy } from '@/hooks/useConsentPrivacy';
import { cameraLandmarkService } from '@/services/cameraLandmarkService';
import { useLanguage } from '@/context/LanguageContext';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { LoadingView, ErrorView, OfflineBanner } from '@/components/shared-states';
import { USE_MOCK_READING_ANALYSIS } from '@/config/flags';
import RecordingPlayback from '@/components/RecordingPlayback';
import { Ionicons } from '@expo/vector-icons';
import SupportPath from '@/components/reading-support/SupportPath';
import {
  WordFocusCard,
  SyllableSplitCard,
  AudioSupportCard,
  SimplificationCard,
} from '@/components/reading-support/SupportActivityCard';
import { M2Colors, M2StepMeta } from '@/components/reading-support/tokens';
import DifficultyIndicator from '@/components/reading-support/DifficultyIndicator';
import ReadingEncouragement from '@/components/reading-support/ReadingEncouragement';
import { useReducedMotion } from '@/components/reading-support/useReducedMotion';

// Curated 3 Core Sentences for Interactive Demo with Reading Rate & Audio Comparison Metadata
const PRACTICE_SENTENCES = [
  {
    id: 'text_001',
    sinhala: 'මම මගේ රටට ගොඩාක් ආදරෙයි',
    simplifiedSinhala: 'මම මගේ රටට ආදරෙයි',
    english: 'I love my country very much',
    simplifiedEnglish: 'I love my country',
    syllables: ['ම', 'ම', 'ම', 'ගේ', 'ර', 'ට', 'ට', 'ගො', 'ඩා', 'ක්', 'ආ', 'ද', 'රෙ', 'යි'],
    splitWords: [
      { word: 'මම', parts: ['ම', 'ම'] },
      { word: 'මගේ', parts: ['ම', 'ගේ'] },
      { word: 'රටට', parts: ['ර', 'ට', 'ට'] },
      { word: 'ගොඩාක්', parts: ['ගො', 'ඩා', 'ක්'] },
      { word: 'ආදරෙයි', parts: ['ආ', 'ද', 'රෙ', 'යි'] },
    ],
    // Realistic simulated error for sentence 1
    simulatedSpoken: 'මම මගේ රටට ගොඩක් ආදරෙයි',
    simulatedErrors: [
      {
        type: 'substitution' as const,
        word: 'ගොඩාක්',
        detected: 'ගොඩක්',
        severity: 0.4,
        explanation: "'ගොඩාක්' වචනයේ 'ඩා' ස්වරය දිගු කර පැහැදිලිව ශබ්ද කළ යුතුය.",
        tip: "🗣️ 'ඩා' ශබ්දය දිගු කර 'ගොඩාක්' ලෙස උච්චාරණය කරන්න.",
      },
    ],
    targetLetterToPractice: 'ආ',
    practiceGameRoute: '/(child)/cooldown',
    // Feature 1: Reading Rate & Fluency Metrics
    wpm: 32,
    fluencyScore: 84,
    avgPauseDuration: '1.1s',
    syllablesPerSec: '2.4 syl/s',
    // Feature 2: Audio Comparison Metadata
    targetWord: 'ගොඩාක්',
    spokenWord: 'ගොඩක්',
    phoneticBreakdown: 'ගො-ඩා-ක් [go-daa-k]',
  },
  {
    id: 'text_002',
    sinhala: 'ලස්සන වනාන්තරයේ ගස් සහ මල් තිබේ',
    simplifiedSinhala: 'ලස්සන වනයේ ගස් තිබේ',
    english: 'There are trees and flowers in the beautiful forest',
    simplifiedEnglish: 'There are trees in the beautiful forest',
    syllables: ['ල', 'ස්ස', 'න', 'ව', 'නා', 'න්', 'ත', 'ර', 'යේ', 'ග', 'ස්', 'ස', 'හ', 'ම', 'ල්', 'ති', 'බේ'],
    splitWords: [
      { word: 'ලස්සන', parts: ['ල', 'ස්ස', 'න'] },
      { word: 'වනාන්තරයේ', parts: ['ව', 'නා', 'න්', 'ත', 'ර', 'යේ'] },
      { word: 'ගස්', parts: ['ග', 'ස්'] },
      { word: 'සහ', parts: ['ස', 'හ'] },
      { word: 'මල්', parts: ['ම', 'ල්'] },
      { word: 'තිබේ', parts: ['ති', 'බේ'] },
    ],
    // Realistic simulated error for sentence 2
    simulatedSpoken: 'ලස්සන වනන්තරයේ ගස් සහ මල් තිබේ',
    simulatedErrors: [
      {
        type: 'omission' as const,
        word: 'වනාන්තරයේ',
        detected: 'වනන්තරයේ',
        severity: 0.45,
        explanation: "'නා' අකුරේ ආ-කාර පිල්ලම මඟහැරී ඇත.",
        tip: "🗣️ 'නා' ශබ්දය පැහැදිලිව ඇසෙන සේ කියන්න.",
      },
    ],
    targetLetterToPractice: 'න',
    practiceGameRoute: '/(child)/cooldown',
    // Feature 1: Reading Rate & Fluency Metrics
    wpm: 25,
    fluencyScore: 68,
    avgPauseDuration: '1.6s',
    syllablesPerSec: '1.8 syl/s',
    // Feature 2: Audio Comparison Metadata
    targetWord: 'වනාන්තරයේ',
    spokenWord: 'වනන්තරයේ',
    phoneticBreakdown: 'ව-නා-න්-ත-ර-යේ [wa-naa-n-tha-ra-ye]',
  },
  {
    id: 'text_003',
    sinhala: 'කුඩා ළමයා රසවත් නැවුම් කිරි බොනවා',
    simplifiedSinhala: 'ළමයා කිරි බොනවා',
    english: 'The small child is drinking fresh tasty milk',
    simplifiedEnglish: 'The child drinks milk',
    syllables: ['කු', 'ඩා', 'ළ', 'ම', 'යා', 'කි', 'රි', 'බො', 'න', 'වා'],
    splitWords: [
      { word: 'කුඩා', parts: ['කු', 'ඩා'] },
      { word: 'ළමයා', parts: ['ළ', 'ම', 'යා'] },
      { word: 'රසවත්', parts: ['ර', 'ස', 'ව', 'ත්'] },
      { word: 'නැවුම්', parts: ['නැ', 'වු', 'ම්'] },
      { word: 'කිරි', parts: ['කි', 'රි'] },
      { word: 'බොනවා', parts: ['බො', 'න', 'වා'] },
    ],
    // Realistic simulated substitution error: 'කිරි' spoken as 'කිලි' (ර/ල confusion in dyslexia)
    simulatedSpoken: 'කුඩා ළමයා රසවත් නැවුම් කිලි බොනවා',
    simulatedErrors: [
      {
        type: 'substitution' as const,
        word: 'කිරි',
        detected: 'කිලි',
        severity: 0.52,
        explanation: "අකුරු මාරුව: 'කිරි' වෙනුවට 'කිලි' කියවීම (ර/ල අකුරු ශබ්ද පැටලීම).",
        tip: "🗣️ දිවේ අග උඩුතල්ලේ මෘදුව කම්පනය කර 'කිරි' ('ර') ලෙස උච්චාරණය කරන්න 👅",
      },
    ],
    targetLetterToPractice: 'ර',
    practiceGameRoute: '/(child)/cooldown',
    // Feature 1: Reading Rate & Fluency Metrics
    wpm: 28,
    fluencyScore: 74,
    avgPauseDuration: '1.4s',
    syllablesPerSec: '2.1 syl/s',
    // Feature 2: Audio Comparison Metadata
    targetWord: 'කිරි',
    spokenWord: 'කිලි',
    phoneticBreakdown: 'කි-රි [ki-ri]',
  },
];

// Error type metadata with colorblind-safe shape icons
const ERROR_META = {
  substitution: { icon: '🔷', label: 'අකුරු මාරුව (Substitution)', desc: 'වැරදි ශබ්දයක් හෝ අකුරක් ආදේශ වීම', color: '#7C3AED', bg: '#F5F3FF' },
  omission: { icon: '⬜', label: 'පිල්ලම් මඟහැරීම (Omission)', desc: 'අකුරක් හෝ පිල්ලමක් කියවීමේදී මඟහැරීම', color: '#B45309', bg: '#FEF3C7' },
  reversal: { icon: '🔄', label: 'අකුරු පෙරළිය (Reversal)', desc: 'අකුරු පිහිටීමේ අනුපිළිවෙල මාරුවීම', color: '#DC2626', bg: '#FEF2F2' },
  hesitation: { icon: '⏸️', label: 'පැකිලීම (Hesitation)', desc: 'වචනයක් කියවීමේදී දිගු වේලාවක් පැකිලීම', color: '#0369A1', bg: '#EFF6FF' },
} as const;

// Progressive Learning Support Ladder (Component: Sinhala Text Difficulty & Progressive Support)
// Approved progression sequence: 1. Highlight, 2. Akuru / Syllable Split, 3. Audio, 4. Text Simplification
// Visual Picture Cue has been removed per research specifications
interface SupportLadderConfig {
  level: 1 | 2 | 3 | 4;
  key: 'highlight' | 'syllable' | 'audio' | 'simplification';
  icon: string;
  label: string;
  sublabel: string;
  color: string;
  bg: string;
  border: string;
}

const SUPPORT_LADDER_ITEMS: SupportLadderConfig[] = [
  {
    level: 1,
    key: 'highlight',
    icon: '🌟',
    label: 'වචන ඉස්මතු කිරීම',
    sublabel: 'Word Focus Highlight',
    color: ThemeColors.accentDark,
    bg: '#FDF3E7',
    border: '#EED9BE',
  },
  {
    level: 2,
    key: 'syllable',
    icon: '🔤',
    label: 'අකුරු වෙන් කිරීම',
    sublabel: 'Akuru / Syllable Split',
    color: ThemeColors.m1,
    bg: '#EAF7EE',
    border: '#BCE6CB',
  },
  {
    level: 3,
    key: 'audio',
    icon: '🔊',
    label: 'ශ්‍රව්‍ය සහාය',
    sublabel: 'Audio Support',
    color: ThemeColors.success,
    bg: '#EAF7EE',
    border: '#BCE6CB',
  },
  {
    level: 4,
    key: 'simplification',
    icon: '✨',
    label: 'AI වාක්‍ය සරල කිරීම',
    sublabel: 'Text Simplification',
    color: ThemeColors.accent,
    bg: '#FDF4E9',
    border: '#EED9BE',
  },
];

/**
 * Safely resolves an available Sinhala Web SpeechSynthesisVoice in the browser.
 * Handles asynchronous voice population via `onvoiceschanged` if voices are not populated yet.
 * Returns { voice, availableLangs }.
 */
const getSinhalaWebVoice = async (): Promise<{
  voice: SpeechSynthesisVoice | null;
  availableLangs: string[];
}> => {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { voice: null, availableLangs: [] };
  }

  const findVoice = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
    if (!voices || voices.length === 0) return null;
    // Prefer exact 'si-LK'
    const exact = voices.find(
      (v) => v.lang.toLowerCase() === 'si-lk' || v.lang.toLowerCase() === 'si_lk'
    );
    if (exact) return exact;
    // Prefer any starting with 'si'
    return voices.find((v) => v.lang.toLowerCase().startsWith('si')) || null;
  };

  let voices = window.speechSynthesis.getVoices();
  if (voices && voices.length > 0) {
    const langs = Array.from(new Set(voices.map((v) => v.lang)));
    return { voice: findVoice(voices), availableLangs: langs };
  }

  // Handle asynchronous voice population
  return new Promise((resolve) => {
    let resolved = false;
    const timeout = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        const currentVoices = window.speechSynthesis.getVoices() || [];
        const langs = Array.from(new Set(currentVoices.map((v) => v.lang)));
        resolve({ voice: findVoice(currentVoices), availableLangs: langs });
      }
    }, 600);

    const onVoicesChanged = () => {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeout);
        window.speechSynthesis.onvoiceschanged = null;
        const currentVoices = window.speechSynthesis.getVoices() || [];
        const langs = Array.from(new Set(currentVoices.map((v) => v.lang)));
        resolve({ voice: findVoice(currentVoices), availableLangs: langs });
      }
    };

    window.speechSynthesis.onvoiceschanged = onVoicesChanged;
  });
};

export default function SpeechSessionScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { audioAssistance } = useDyslexiaTheme();

  const params = useLocalSearchParams<{ selectedText?: string; textId?: string; m2Data?: string }>();

  // Parse incoming M2 backend analysis data (Source of Truth for difficulty & progressive support)
  const m2Analysis: TextDifficultySuccessResponse | null = useMemo(() => {
    if (!params.m2Data) return null;
    try {
      const parsed = JSON.parse(params.m2Data);
      if (parsed && (parsed.analysis_status === 'success' || parsed.difficulty)) {
        return parsed as TextDifficultySuccessResponse;
      }
      return null;
    } catch (e) {
      console.warn('[M1Session] Error parsing m2Data param:', e);
      return null;
    }
  }, [params.m2Data]);

  // Resolve matching practice sentence index based on incoming navigation parameters
  const matchedSentenceIndex = useMemo(() => {
    if (params.textId) {
      const idx = PRACTICE_SENTENCES.findIndex(
        (s) =>
          s.id === params.textId ||
          (params.textId === 'case_c' && s.id === 'text_001') ||
          (params.textId === 'case_a' && s.id === 'text_001') ||
          (params.textId === 'opt_forest' && s.id === 'text_002') ||
          (params.textId === 'case_d' && s.id === 'text_003')
      );
      if (idx !== -1) return idx;
    }
    if (params.selectedText) {
      const trimmed = params.selectedText.trim();
      const idx = PRACTICE_SENTENCES.findIndex(
        (s) =>
          s.sinhala.trim() === trimmed ||
          trimmed.includes(s.sinhala.trim()) ||
          s.sinhala.trim().includes(trimmed)
      );
      if (idx !== -1) return idx;
    }
    return 2; // Default to 3rd sentence if opened directly without params
  }, [params.selectedText, params.textId]);

  const [currentTextIndex, setCurrentTextIndex] = useState(matchedSentenceIndex);

  // Sync currentTextIndex if navigation params change
  useEffect(() => {
    setCurrentTextIndex(matchedSentenceIndex);
  }, [matchedSentenceIndex]);

  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showRewardsModal, setShowRewardsModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const { user } = useAuth();
  const childName = (user?.displayName || (user as any)?.name || '').split(' ')[0];
  const [activeMetricInfo, setActiveMetricInfo] = useState<'wpm' | 'fluency' | 'pause' | 'syllables' | null>(null);
  const [showWinCelebration, setShowWinCelebration] = useState(false);

  useEffect(() => {
    // TEMP FOR TESTING: trigger celebration on every reading (restore `&& analysisResult.accuracy === 100` after testing)
    if (analysisResult) {
      setShowWinCelebration(true);
    }
  }, [analysisResult]);
  const { consentState, hasActiveConsent } = useConsentPrivacy();

  // Progressive Support Ladder state (Levels: 0 = Independent, 1 = Highlight, 2 = Syllable, 3 = Audio, 4 = Simplification)
  const [currentSupportLevel, setCurrentSupportLevel] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [unlockedLevels, setUnlockedLevels] = useState<number[]>([0]);
  const [retryCount, setRetryCount] = useState(0);
  // Tracks whether the current recording/attempt result has already triggered support ladder progression
  const attemptHandledRef = useRef<boolean>(false);

  // Keep track of all levels that have been unlocked so previous supports remain usable
  useEffect(() => {
    setUnlockedLevels((prev) => {
      if (!prev.includes(currentSupportLevel)) {
        return [...prev, currentSupportLevel];
      }
      return prev;
    });
  }, [currentSupportLevel]);

  // Interaction telemetry tracker for Module 4 (Pushpakumara)
  const interactionTracker = useInteractionTracker();

  // Audio Comparison Player & TTS State
  const [playingAudio, setPlayingAudio] = useState<'child' | 'target' | null>(null);
  const [playbackSpeed, setPlaybackSpeed] = useState<'1.0x' | '0.75x'>('1.0x');
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [hasPlayedEncouragement, setHasPlayedEncouragement] = useState(false);
  const [encouragementStopSignal, setEncouragementStopSignal] = useState(0);
  const audioTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Safely stop and cancel any active speech utterance or fallback timer
  const stopActiveSpeech = useCallback(() => {
    setEncouragementStopSignal((prev) => prev + 1);
    if (audioTimerRef.current) {
      clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch (err) {
          // Safe fallback
        }
      }
    } else {
      try {
        Speech.stop();
      } catch (err) {
        // Safe fallback
      }
    }
    setPlayingAudio(null);
  }, []);

  // Cleanup active speech and fallback timers on screen unmount
  useEffect(() => {
    return () => {
      stopActiveSpeech();
    };
  }, [stopActiveSpeech]);

  const resultAnim = useRef(new Animated.Value(0)).current;
  const currentSentence = PRACTICE_SENTENCES[currentTextIndex] || PRACTICE_SENTENCES[0];

  // If user changed sentence on-screen (e.g. Next or pill), honor currentSentence; otherwise use params.selectedText
  const hasUserSwitched = currentTextIndex !== matchedSentenceIndex;
  const targetSinhala = (hasUserSwitched ? currentSentence.sinhala : (params.selectedText || currentSentence.sinhala)).trim();
  const targetTextId = hasUserSwitched ? currentSentence.id : (params.textId || currentSentence.id);

  // Checks if the active target text actually corresponds to currentSentence
  const isPracticeSentenceMatch =
    Boolean(currentSentence) &&
    (currentSentence.sinhala.trim() === targetSinhala ||
      targetSinhala.includes(currentSentence.sinhala.trim()) ||
      currentSentence.sinhala.trim().includes(targetSinhala));

  // Text Difficulty analysis fallback if opened directly without M2 params
  const difficultyResult = useMemo(() => {
    return getTextDifficulty(targetSinhala);
  }, [targetSinhala]);

  // Activity type helper (single word vs short sentence)
  const isSingleWord = useMemo(() => {
    const words = targetSinhala.trim().split(/\s+/).filter(Boolean);
    return m2Analysis?.text_type === 'word' || words.length <= 1;
  }, [m2Analysis?.text_type, targetSinhala]);

  // SOURCE OF TRUTH: Backend support.support_path (when available) or local eligibility rules.
  // Mandatory support stages (applicable ≠ unlocked):
  //   - Level 1: Focus Highlight (words for sentences, akuru for individual words)
  //   - Level 3: Audio Support
  // Conditional stages (2: Akuru Split, 4: Simplification) remain strictly governed
  // by existing eligibility rules — inapplicable stages are omitted completely.
  const applicableSupportLevels: SupportLevelNumber[] = useMemo(() => {
    const baseLevels: SupportLevelNumber[] =
      m2Analysis && m2Analysis.support && Array.isArray(m2Analysis.support.support_path)
        ? (m2Analysis.support.support_path as SupportLevelNumber[])
        : difficultyResult.applicableSupportLevels ||
          getApplicableSupportLevels({
            maxSupportLevel: difficultyResult.maxSupportLevel,
            splitNeeded: difficultyResult.splitNeeded,
            simplificationNeeded: difficultyResult.simplificationNeeded,
            simplifiedText:
              difficultyResult.simplifiedText ||
              (isPracticeSentenceMatch ? currentSentence?.simplifiedSinhala : undefined) ||
              null,
          });

    const allowedSet = new Set<SupportLevelNumber>(baseLevels);
    allowedSet.add(1);
    allowedSet.add(3);
    return ([1, 2, 3, 4] as SupportLevelNumber[]).filter((lvl) => allowedSet.has(lvl));
  }, [m2Analysis, difficultyResult, isPracticeSentenceMatch, currentSentence]);

  // Unified eligibility guard: a support option can ONLY be accessed manually when
  // it is BOTH applicable to this text AND already unlocked by progressive rules.
  const unlockedSupportLevels: SupportLevelNumber[] = useMemo(() => {
    return applicableSupportLevels.filter((lvl) => unlockedLevels.includes(lvl));
  }, [applicableSupportLevels, unlockedLevels]);

  const isSupportLevelAccessible = useCallback(
    (lvl: SupportLevelNumber): boolean => {
      return applicableSupportLevels.includes(lvl) && unlockedLevels.includes(lvl);
    },
    [applicableSupportLevels, unlockedLevels]
  );

  const activateSupportLevel = useCallback(
    (lvl: SupportLevelNumber): boolean => {
      if (!isSupportLevelAccessible(lvl)) {
        return false;
      }
      setCurrentSupportLevel(lvl);
      return true;
    },
    [isSupportLevelAccessible]
  );

  // Help ("උදව්") button handler: strictly restricted to currently unlocked applicable stages.
  // Never bypasses locked or inapplicable support options.
  const handleHelpPress = useCallback(() => {
    if (unlockedSupportLevels.length === 0) {
      return;
    }
    const currentIdx = unlockedSupportLevels.indexOf(currentSupportLevel as SupportLevelNumber);
    const targetLevel =
      currentIdx === -1
        ? unlockedSupportLevels[unlockedSupportLevels.length - 1]
        : unlockedSupportLevels[(currentIdx + 1) % unlockedSupportLevels.length];
    activateSupportLevel(targetLevel);
  }, [unlockedSupportLevels, currentSupportLevel, activateSupportLevel]);

  // SOURCE OF TRUTH: Backend predicted difficulty level
  const predictedDifficulty: DifficultyLevel = useMemo(() => {
    if (m2Analysis?.difficulty?.predicted) {
      return m2Analysis.difficulty.predicted;
    }
    return (difficultyResult.difficultyLevel as DifficultyLevel) || 'Medium';
  }, [m2Analysis, difficultyResult]);

  // Section 8: Linguistically safe highlight units (never naive text.split(''))
  const highlightUnits: string[] = useMemo(() => {
    if (difficultyResult.highlightUnits && difficultyResult.highlightUnits.length > 0) {
      return difficultyResult.highlightUnits;
    }
    const words = targetSinhala.trim().split(/\s+/).filter(Boolean);
    if (words.length > 1) {
      return words;
    }
    return [targetSinhala];
  }, [difficultyResult, targetSinhala]);

  // State-based lock to freeze expected reading text for each recording attempt
  const [lockedExpectedText, setLockedExpectedText] = useState<string | null>(null);
  // Level 1 Focus Highlight progression index
  const [activeHighlightIndex, setActiveHighlightIndex] = useState<number>(0);

  // Respect OS reduced-motion setting for M2 purposeful transitions
  const reduceMotion = useReducedMotion();
  const modeAnim = useRef(new Animated.Value(1)).current;

  // Restore original automatic sequential highlighting (1200ms cycle) when Level 1 is active
  useEffect(() => {
    if (currentSupportLevel !== 1) {
      setActiveHighlightIndex(0);
      return;
    }

    const words = targetSinhala.trim().split(/\s+/).filter(Boolean);
    const isWord = (m2Analysis?.text_type === 'word') || words.length <= 1;
    const units = isWord ? splitSinhalaGraphemes(targetSinhala.trim()) : highlightUnits;

    if (units.length <= 1) {
      setActiveHighlightIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setActiveHighlightIndex((prev) => (prev + 1) % units.length);
    }, 1200);

    return () => clearInterval(interval);
  }, [currentSupportLevel, targetSinhala, m2Analysis?.text_type, highlightUnits]);

  // Smooth fade/slide transition inside the single adaptive reading card
  useEffect(() => {
    if (reduceMotion) {
      modeAnim.setValue(1);
      return;
    }
    modeAnim.setValue(0.35);
    Animated.timing(modeAnim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [currentSupportLevel, targetSinhala, reduceMotion, modeAnim]);

  // Reset support ladder whenever the target reading text changes
  useEffect(() => {
    setCurrentSupportLevel(0);
    setUnlockedLevels([0]);
    setRetryCount(0);
    setActiveHighlightIndex(0);
    attemptHandledRef.current = false;
    setLockedExpectedText(null);
    stopActiveSpeech();
    setTtsError(null);
  }, [targetSinhala, stopActiveSpeech]);

  // Derived expected reading text for live reading-error classification (M1):
  // - Support Levels 0–3: targetSinhala
  // - Support Level 4: exact simplified text currently rendered in Level 4 support panel
  const candidateExpectedText = useMemo(() => {
    if (currentSupportLevel === 4) {
      return (
        difficultyResult.simplifiedText ||
        (isPracticeSentenceMatch ? currentSentence.simplifiedSinhala : undefined) ||
        targetSinhala
      );
    }
    return targetSinhala;
  }, [
    currentSupportLevel,
    difficultyResult.simplifiedText,
    isPracticeSentenceMatch,
    currentSentence.simplifiedSinhala,
    targetSinhala,
  ]);

  const expectedReadingText = lockedExpectedText ?? candidateExpectedText;

  // ── Central Reading Session Hook ───────────────────────────────────────────
  const session = useReadingSession({
    text: {
      id: targetTextId,
      content: expectedReadingText,
      difficulty: 'medium',
    },
    interactionData: () => ({
      ...interactionTracker.getTelemetry(),
      cameraLandmarks: cameraLandmarkService.getLandmarkSequence(hasActiveConsent),
    }),
    onSuccess: () => {
      Animated.spring(resultAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }).start();
    },
  });

  // Release lock only after an attempt genuinely completes or fails (Requirement 5)
  useEffect(() => {
    if (
      session.sessionStatus === 'done' ||
      session.sessionStatus === 'partial_error' ||
      session.sessionStatus === 'error'
    ) {
      setLockedExpectedText((prev) => (prev !== null ? null : prev));
    }
  }, [session.sessionStatus]);

  // Auto-prompt cooldown modal decoupled from M1 reading session per user requirement

  // End session cleanly when leaving the screen
  useEffect(() => {
    return () => {
      session.endSession();
    };
  }, []);

  // Compute presentation analysis metrics from store results
  const analysisResult = useMemo(() => {
    if (session.sessionStatus !== 'done' && session.sessionStatus !== 'partial_error') {
      return null;
    }

    const m1 = session.results.errorAnalysis;
    const m1Raw: any = m1?.raw;

    // Requirement 7: If M1 analysis is unavailable, do not treat the attempt as successful using fallback accuracy
    const hasM1Analysis = Boolean(m1Raw || m1);
    const rawAcc = m1Raw?.readingAccuracy;
    let accuracy = 0;
    if (rawAcc !== undefined && rawAcc !== null) {
      accuracy = rawAcc <= 1.0 && rawAcc > 0 ? Math.round(rawAcc * 100) : Math.round(rawAcc);
    } else if (m1?.severity !== undefined) {
      accuracy = Math.round((1 - m1.severity) * 100);
    } else if (USE_MOCK_READING_ANALYSIS) {
      accuracy = 80;
    }

    const rawWords: any[] = Array.isArray(m1Raw?.words)
      ? m1Raw.words
      : Array.isArray(m1?.words)
        ? m1.words
        : [];

    let errors: any[] = [];
    let transcription = '';
    let targetWord = isPracticeSentenceMatch ? currentSentence.targetWord : '';
    let spokenWord = isPracticeSentenceMatch ? currentSentence.spokenWord : '';

    if (!USE_MOCK_READING_ANALYSIS) {
      // Live M1 mode
      // Requirement 1: Derive detected speech from m1Raw.words[].text rather than falling back to expected text
      const liveDetectedSpeech = rawWords
        .map((w: any) => (typeof w.text === 'string' ? w.text.trim() : ''))
        .filter(Boolean)
        .join(' ');
      transcription = m1Raw?.transcription || liveDetectedSpeech || '';

      // Requirement 2: Derive displayed errors from m1Raw.words where status !== 'correct'
      // Preserve actual error types ("substitution", "omission", "hesitation") and expected/recognized words
      const liveErrorWords = rawWords.filter(
        (w: any) => w.status && w.status !== 'correct'
      );

      if (liveErrorWords.length > 0) {
        errors = liveErrorWords.map((w: any) => {
          const type = (w.status || 'substitution') as
            | 'substitution'
            | 'omission'
            | 'reversal'
            | 'hesitation';
          const expected = w.expected || targetSinhala;
          const detected = w.text || '';
          const severity =
            w.severity !== undefined
              ? w.severity
              : w.confidence !== undefined
                ? Math.max(0, Math.min(1, Math.round((1 - w.confidence) * 100) / 100))
                : m1Raw?.severity ?? 0.4;

          let explanation = w.explanation;
          if (!explanation) {
            if (type === 'hesitation') {
              explanation =
                detected && detected !== expected
                  ? `'${expected}' වෙනුවට '${detected}' කියවීමේදී පැකිලීමක් හඳුනාගැනිණි.`
                  : `'${expected}' වචනය කියවීමේදී පැකිලීමක් හඳුනාගැනිණි.`;
            } else if (type === 'substitution') {
              explanation = `'${expected}' වෙනුවට '${detected}' ලෙස කියවීම (අකුරු ආදේශ වීම).`;
            } else if (type === 'omission') {
              explanation = `'${expected}' වචනයේ කොටස් හෝ පිල්ලම් මඟහැරී ඇත.`;
            } else if (type === 'reversal') {
              explanation = `'${expected}' වෙනුවට '${detected}' ලෙස අකුරු පෙරළියක් හඳුනාගැනිණි.`;
            } else {
              explanation = `'${expected}' කියවීමේ දෝෂයක් හඳුනාගැනිණි.`;
            }
          }

          let tip = w.tip;
          if (!tip) {
            if (type === 'hesitation') {
              tip = `🗣️ '${expected}' වචනය පැකිලීමකින් තොරව චතුරව උච්චාරණය කිරීමට පුහුණු වන්න.`;
            } else if (type === 'substitution') {
              tip = `🗣️ '${expected}' නිවැරදිව ශබ්ද නගා උච්චාරණය කරන්න.`;
            } else if (type === 'omission') {
              tip = `🗣️ '${expected}' වචනයේ සියලු අකුරු සහ පිල්ලම් පැහැදිලිව කියවන්න.`;
            } else if (type === 'reversal') {
              tip = `🗣️ අකුරු පිහිටීමේ අනුපිළිවෙල අනුව '${expected}' ලෙස කියවන්න.`;
            } else {
              tip = `🗣️ '${expected}' පැහැදිලිව උච්චාරණය කරන්න.`;
            }
          }

          return {
            type,
            word: expected,
            detected,
            severity,
            explanation,
            tip,
          };
        });

        targetWord = liveErrorWords[0]?.expected || targetSinhala;
        spokenWord = liveErrorWords[0]?.text || transcription;
      } else if (Array.isArray(m1Raw?.detectedErrors) && m1Raw.detectedErrors.length > 0) {
        errors = m1Raw.detectedErrors.map((e: any) => ({
          type: (e.type || 'substitution') as any,
          word: e.word || targetSinhala,
          detected: e.detected || transcription,
          severity: e.severity ?? 0.4,
          explanation: e.explanation || `'${e.word || targetSinhala}' කියවීමේ දෝෂයක් හඳුනාගැනිණි.`,
          tip: e.tip || `🗣️ '${e.word || targetSinhala}' නිවැරදිව උච්චාරණය කරන්න.`,
        }));
        targetWord = errors[0]?.word || targetSinhala;
        spokenWord = errors[0]?.detected || transcription;
      } else {
        targetWord = targetSinhala;
        spokenWord = transcription || targetSinhala;
      }
    } else {
      // Requirement 5: Preserve existing mock-mode behavior
      const mockIsAccurate = accuracy >= 85;
      errors =
        m1Raw?.detectedErrors && m1Raw.detectedErrors.length > 0
          ? m1Raw.detectedErrors.map((e: any) => ({
            type: (e.type || 'substitution') as any,
            word: e.word || (isPracticeSentenceMatch ? currentSentence.targetWord : ''),
            detected: e.detected || (isPracticeSentenceMatch ? currentSentence.spokenWord : ''),
            severity: e.severity || 0.4,
            explanation:
              e.explanation ||
              (isPracticeSentenceMatch ? currentSentence.simulatedErrors?.[0]?.explanation : ''),
            tip:
              e.tip ||
              (isPracticeSentenceMatch ? currentSentence.simulatedErrors?.[0]?.tip : ''),
          }))
          : mockIsAccurate
            ? []
            : (isPracticeSentenceMatch ? currentSentence.simulatedErrors : []);

      transcription =
        m1Raw?.transcription || (isPracticeSentenceMatch ? currentSentence.sinhala : targetSinhala);
      targetWord = isPracticeSentenceMatch ? currentSentence.targetWord : '';
      spokenWord = isPracticeSentenceMatch ? currentSentence.spokenWord : '';
    }

    // Requirement 3: For live responses, determine successful reading using actual backend accuracy and error classifications.
    // An attempt with readingAccuracy: 0 and a hesitation must never display success.
    // Requirement 7: If M1 analysis is unavailable, do not treat as successful using fallback accuracy.
    let isAccurate: boolean;
    if (!USE_MOCK_READING_ANALYSIS) {
      const backendIsAccurate = m1Raw?.isAccurate;
      isAccurate =
        hasM1Analysis &&
        (backendIsAccurate !== undefined ? Boolean(backendIsAccurate) : true) &&
        accuracy >= 85 &&
        errors.length === 0 &&
        accuracy > 0;
    } else {
      isAccurate = hasM1Analysis && accuracy >= 85;
    }

    const rawFluency = m1Raw?.fluencyScore;
    const fluencyScore =
      rawFluency !== undefined
        ? rawFluency <= 1.0 && rawFluency > 0
          ? Math.round(rawFluency * 100)
          : Math.round(rawFluency)
        : (isPracticeSentenceMatch ? currentSentence.fluencyScore : 80);

    return {
      accuracy,
      transcription,
      errors,
      isAccurate,
      wpm: m1Raw?.readingSpeed ?? (isPracticeSentenceMatch ? currentSentence.wpm : 30),
      fluencyScore,
      avgPauseDuration: m1Raw?.pauseDuration
        ? `${m1Raw.pauseDuration}s`
        : (isPracticeSentenceMatch ? currentSentence.avgPauseDuration : '1.2s'),
      syllablesPerSec: isPracticeSentenceMatch ? currentSentence.syllablesPerSec : '2.0 syl/s',
      targetWord,
      spokenWord,
      phoneticBreakdown: isPracticeSentenceMatch ? currentSentence.phoneticBreakdown : '',
    };
  }, [
    session.sessionStatus,
    session.results.errorAnalysis,
    currentSentence,
    isPracticeSentenceMatch,
    targetSinhala,
  ]);

  // Advance to next valid progressive support level respecting applicableSupportLevels
  const advanceSupportLevel = useCallback(
    (fromLevel: number) => {
      const nextLevel = getNextValidSupportLevel(fromLevel, applicableSupportLevels);
      if (nextLevel !== null) {
        setCurrentSupportLevel(nextLevel);
        setRetryCount(0);
      }
    },
    [applicableSupportLevels]
  );

  const currentSupportLevelRef = useRef(currentSupportLevel);
  currentSupportLevelRef.current = currentSupportLevel;

  const retryCountRef = useRef(retryCount);
  retryCountRef.current = retryCount;

  // Integration interface: consumes attempt result from speech/session pipeline
  const handleAttemptResult = useCallback(
    (correct: boolean) => {
      if (correct) {
        // Correct reading result marks success
        setRetryCount(0);
      } else {
        // Child struggles: smoothly advance to next support level along support_path
        advanceSupportLevel(currentSupportLevelRef.current);
        setRetryCount((prev) => prev + 1);
      }
    },
    [advanceSupportLevel]
  );

  // Reset attempt handled flag whenever a new recording cycle begins or session resets
  useEffect(() => {
    if (
      session.sessionStatus === 'idle' ||
      session.sessionStatus === 'recording' ||
      session.sessionStatus === 'processing'
    ) {
      attemptHandledRef.current = false;
    }
  }, [session.sessionStatus]);

  useEffect(() => {
    if (
      (session.sessionStatus === 'done' || session.sessionStatus === 'partial_error') &&
      analysisResult &&
      !attemptHandledRef.current
    ) {
      attemptHandledRef.current = true;
      handleAttemptResult(analysisResult.isAccurate);
    }
  }, [session.sessionStatus, analysisResult, handleAttemptResult]);

  const getLadderItemStatus = (lvl: 1 | 2 | 3 | 4): 'completed' | 'current' | 'locked' | 'skipped' => {
    if (!applicableSupportLevels.includes(lvl)) {
      return 'skipped';
    }
    if (analysisResult?.isAccurate && currentSupportLevel === lvl) {
      return 'completed';
    }
    if (currentSupportLevel === lvl) {
      return 'current';
    }
    if (unlockedLevels.includes(lvl)) {
      return 'completed';
    }
    return 'locked';
  };

  // Audio Playback handler: Web SpeechSynthesis + Native Expo Speech for Sinhala
  const handlePlayAudio = async (type: 'child' | 'target') => {
    // Interruption handling: stop/cancel any active utterance safely before starting anew
    stopActiveSpeech();
    setTtsError(null);
    if (!audioAssistance) return;

    if (type === 'child') {
      setPlayingAudio('child');
      const duration = playbackSpeed === '0.75x' ? 2200 : 1500;
      audioTimerRef.current = setTimeout(() => {
        setPlayingAudio(null);
      }, duration);
      return;
    }

    if (type === 'target') {
      const textToSpeak = targetSinhala;
      if (!textToSpeak || !textToSpeak.trim()) {
        return;
      }

      if (Platform.OS === 'web') {
        try {
          if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
            // 1. Cancel any active speech
            window.speechSynthesis.cancel();

            // 2. Load available speechSynthesis voices (handling async voiceschanged)
            const { voice: sinhalaVoice, availableLangs } = await getSinhalaWebVoice();

            // 3. If no Sinhala voice is available, do NOT silently fake or fall back to English
            if (!sinhalaVoice) {
              console.warn(
                '[SpeechSynthesis Web] Sinhala Web TTS voice unavailable. Available voice languages:',
                availableLangs
              );
              setPlayingAudio(null);
              setTtsError('මෙම උපාංගයේ සිංහල හඬ ලබාගත නොහැක.');
              return;
            }

            // 4. Assign that voice explicitly to SpeechSynthesisUtterance
            const utterance = new SpeechSynthesisUtterance(textToSpeak);
            utterance.voice = sinhalaVoice;

            // 5. Set utterance.lang = "si-LK"
            utterance.lang = 'si-LK';
            utterance.rate = playbackSpeed === '0.75x' ? 0.75 : 1.0;

            // 7. Use actual onstart / onend / onerror callbacks
            utterance.onstart = () => {
              setPlayingAudio('target');
            };
            utterance.onend = () => {
              if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
              setPlayingAudio(null);
            };
            utterance.onerror = (e) => {
              console.warn('[SpeechSynthesis Web] TTS Error:', e);
              if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
              setPlayingAudio(null);
              setTtsError('ශ්‍රව්‍ය ධාවනය දෝෂයක් (Speech synthesis error)');
            };

            window.speechSynthesis.speak(utterance);

            // Safety timeout in case browser drops onend event
            const duration = playbackSpeed === '0.75x' ? 4500 : 3000;
            audioTimerRef.current = setTimeout(() => {
              setPlayingAudio((prev) => (prev === 'target' ? null : prev));
            }, duration);
          } else {
            setPlayingAudio(null);
            setTtsError('මෙම උපාංගයේ සිංහල හඬ ලබාගත නොහැක.');
          }
        } catch (err) {
          console.warn('[SpeechSynthesis Web] TTS Exception:', err);
          if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
          setPlayingAudio(null);
          setTtsError('ශ්‍රව්‍ය දෝෂයක් (Audio error)');
        }
      } else {
        // Native / Mobile: iOS and Android using expo-speech
        try {
          await Speech.stop();
          const rate = playbackSpeed === '0.75x' ? 0.75 : 1.0;
          Speech.speak(textToSpeak, {
            language: 'si-LK',
            rate,
            onStart: () => {
              setPlayingAudio('target');
            },
            onDone: () => {
              if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
              setPlayingAudio(null);
            },
            onStopped: () => {
              if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
              setPlayingAudio(null);
            },
            onError: (err) => {
              console.warn('[Expo Speech Native] Sinhala TTS Error:', err);
              if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
              setPlayingAudio(null);
              setTtsError('ශ්‍රව්‍ය ධාවනය කළ නොහැකි විය (Audio unavailable on device)');
            },
          });

          // Safety timeout in case native TTS driver drops completion callback
          const duration = playbackSpeed === '0.75x' ? 5000 : 3500;
          audioTimerRef.current = setTimeout(() => {
            setPlayingAudio((prev) => (prev === 'target' ? null : prev));
          }, duration);
        } catch (err) {
          console.warn('[Expo Speech Native] Failed to initialize TTS:', err);
          if (audioTimerRef.current) clearTimeout(audioTimerRef.current);
          setPlayingAudio(null);
          setTtsError('ශ්‍රව්‍ය ධාවනය කළ නොහැකි විය (Audio unavailable on device)');
        }
      }
    }
  };

  const handleVoiceModalSuccess = () => {
    setShowVoiceModal(false);
    session.stopRecording();
  };

  const handleReset = useCallback(() => {
    stopActiveSpeech();
    attemptHandledRef.current = false;
    setLockedExpectedText(null);
    interactionTracker.recordRetry();
    // NOTE: do not resetTracker() here — retries must accumulate for M4 frustration detection
    session.resetSession();
    resultAnim.setValue(0);
  }, [session, resultAnim, interactionTracker, stopActiveSpeech]);

  // Guarantee resultCard becomes visible whenever a session finishes with a result
  // (prevents getting stuck at opacity: 0 after retryStep / retryPipeline / state sync)
  useEffect(() => {
    if (
      (session.sessionStatus === 'done' || session.sessionStatus === 'partial_error') &&
      analysisResult
    ) {
      Animated.spring(resultAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }).start();
    }
  }, [session.sessionStatus, analysisResult, resultAnim]);

  // Unified recording start/stop handler — strictly independent of support-stage locking
  const handlePrimaryMicPress = useCallback(async () => {
    interactionTracker.recordTap();
    if (session.isRecording || session.sessionStatus === 'recording') {
      await session.stopRecording();
      return;
    }
    stopActiveSpeech();
    setLockedExpectedText(candidateExpectedText);
    try {
      const started = await session.startRecording();
      if (!started) {
        setLockedExpectedText(null);
      }
    } catch {
      setLockedExpectedText(null);
    }
  }, [interactionTracker, session, stopActiveSpeech, candidateExpectedText]);

  // Renders the body content inside the SINGLE adaptive reading card.
  // Eliminates duplicate sentences: switching support stages replaces the reading area in-place.
  const renderAdaptiveReadingContent = () => {
    const activeLevel =
      currentSupportLevel !== 0 && applicableSupportLevels.includes(currentSupportLevel as any)
        ? currentSupportLevel
        : 0;

    if (activeLevel === 1) {
      return (
        <WordFocusCard
          isWord={isSingleWord}
          graphemes={splitSinhalaGraphemes(targetSinhala.trim())}
          highlightUnits={highlightUnits}
          activeHighlightIndex={activeHighlightIndex}
        />
      );
    }

    if (activeLevel === 2) {
      const words = targetSinhala.trim().split(/\s+/).filter(Boolean);
      const isMultiWord = words.length > 1;

      const segmentedWords: SplitWord[] =
        (isPracticeSentenceMatch && currentSentence?.splitWords && currentSentence.splitWords.length > 0)
          ? currentSentence.splitWords
          : words.map((w) => ({
            word: w,
            parts: splitSinhalaGraphemes(w),
          }));

      const fallbackParts: string[] =
        (isPracticeSentenceMatch && currentSentence?.syllables && currentSentence.syllables.length > 1)
          ? currentSentence.syllables
          : (difficultyResult.splitParts && difficultyResult.splitParts.length > 0)
            ? difficultyResult.splitParts
            : splitSinhalaGraphemes(targetSinhala);

      return (
        <SyllableSplitCard
          isMultiWord={isMultiWord}
          segmentedWords={segmentedWords}
          fallbackParts={fallbackParts}
        />
      );
    }

    if (activeLevel === 3) {
      return (
        <AudioSupportCard
          readingText={expectedReadingText}
          audioAssistance={audioAssistance}
          isPlaying={playingAudio === 'target'}
          playingLabel={t('support.audio.playing')}
          audioOffLabel={t('support.audio.off')}
          ttsError={ttsError}
          onPlay={() => handlePlayAudio('target')}
          onStop={stopActiveSpeech}
        />
      );
    }

    if (activeLevel === 4) {
      const simplificationNeeded = Boolean(
        m2Analysis?.simplification?.needed ??
        m2Analysis?.support?.simplification_needed ??
        difficultyResult?.simplificationNeeded
      );
      const isSimpAvailable = Boolean(
        m2Analysis?.simplification?.available && m2Analysis?.simplification?.simplified_text
      ) || Boolean(
        !m2Analysis && (difficultyResult?.simplifiedText || (isPracticeSentenceMatch && currentSentence?.simplifiedSinhala))
      );
      const simplifiedText =
        m2Analysis?.simplification?.simplified_text ||
        (m2Analysis
          ? null
          : difficultyResult.simplifiedText ||
          (isPracticeSentenceMatch ? currentSentence?.simplifiedSinhala : undefined));

      return (
        <SimplificationCard
          originalText={targetSinhala}
          simplifiedText={simplifiedText}
          isSimpAvailable={isSimpAvailable}
          simplificationNeeded={simplificationNeeded}
        />
      );
    }

    // Level 0 (Independent Attempt): clean original reading passage
    return (
      <View style={styles.sentenceDisplay}>
        <AppText
          size="xxl"
          weight="extrabold"
          color={M2Colors.text}
          align="center"
          style={styles.sentenceText}
        >
          {expectedReadingText}
        </AppText>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Top App Bar ────────────────────────────────────────────────────── */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => {
            stopActiveSpeech();
            router.canGoBack() ? router.back() : router.replace('/(child)/home');
          }}
          style={styles.navIconBtn}
          activeOpacity={0.7}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M 20 11 L 7.83 11 L 13.42 5.41 L 12 4 L 4 12 L 12 20 L 13.41 18.59 L 7.83 13 L 20 13 Z"
              fill={ThemeColors.primary}
            />
          </Svg>
        </TouchableOpacity>

        <View style={styles.titleBlock}>
          <AppText size="lg" weight="extrabold" color={M2Colors.text}>
            {currentSupportLevel === 0 ? 'තනිව කියවමු' : 'කියවමු!'}
          </AppText>
        </View>

        {/* AI Status Badge & Camera Permission Link */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <TouchableOpacity
            style={[
              styles.statusBadge,
              hasActiveConsent ? styles.cameraBadgeActive : styles.cameraBadgeInactive,
            ]}
            onPress={() => setShowPermissionModal(true)}
            activeOpacity={0.8}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: hasActiveConsent ? '#10B981' : '#94A3B8' },
              ]}
            />
            <AppText
              size="xs"
              weight="bold"
              color={hasActiveConsent ? '#047857' : '#64748B'}
            >
              {hasActiveConsent ? '📷 Cam AI' : '📷 Cam Off'}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.privacyIconBtn}
            onPress={() => setShowPermissionModal(true)}
            activeOpacity={0.8}
          >
            <AppText size="xs">🛡️</AppText>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* ── Sentence Card with Progressive Support (M2) ─────────────────── */}
        <View style={styles.sentenceCard}>
          {/* Compact Top Meta Row: Single-line 3-bar difficulty indicator + accessible Help button */}
          <View style={styles.textSelectorRow}>
            <DifficultyIndicator level={predictedDifficulty} />

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
              {!params.selectedText && !m2Analysis && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  {PRACTICE_SENTENCES.map((t, i) => (
                    <TouchableOpacity
                      key={t.id}
                      disabled={session.isRecording || session.isProcessing}
                      style={[
                        styles.textPill,
                        currentTextIndex === i && styles.textPillActive,
                        (session.isRecording || session.isProcessing) && { opacity: 0.5 },
                      ]}
                      onPress={() => {
                        if (session.isRecording || session.isProcessing) return;
                        setCurrentTextIndex(i);
                        handleReset();
                      }}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityLabel={`වාක්‍යය ${i + 1}`}
                    >
                      <AppText
                        size="xs"
                        weight={currentTextIndex === i ? 'extrabold' : 'semibold'}
                        color={currentTextIndex === i ? '#FFFFFF' : M2Colors.textSecondary}
                      >
                        {i + 1}
                      </AppText>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Compact Need Help Button — strictly gated to unlocked applicable stages */}
              {(() => {
                const hasUnlockedSupport = unlockedSupportLevels.length > 0;
                return (
                  <TouchableOpacity
                    style={[
                      styles.needHelpBtn,
                      !hasUnlockedSupport && styles.needHelpBtnLocked,
                    ]}
                    disabled={!hasUnlockedSupport}
                    onPress={handleHelpPress}
                    activeOpacity={hasUnlockedSupport ? 0.8 : 1}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: !hasUnlockedSupport }}
                    accessibilityLabel={
                      hasUnlockedSupport ? 'උදව්' : 'උදව් — පළමුව කියවා උත්සාහ කරන්න'
                    }
                  >
                    <Ionicons
                      name={hasUnlockedSupport ? 'bulb-outline' : 'lock-closed-outline'}
                      size={16}
                      color={hasUnlockedSupport ? M2Colors.focusText : M2Colors.textMuted}
                    />
                    <AppText
                      size="xs"
                      weight="extrabold"
                      color={hasUnlockedSupport ? M2Colors.focusText : M2Colors.textMuted}
                    >
                      උදව්
                    </AppText>
                  </TouchableOpacity>
                );
              })()}
            </View>
          </View>

          {/* Single Adaptive Reading Area — replaces sentence in-place when support activates */}
          <Animated.View
            style={{
              opacity: modeAnim,
              transform: [
                {
                  translateY: modeAnim.interpolate({
                    inputRange: [0.35, 1],
                    outputRange: [6, 0],
                  }),
                },
              ],
            }}
          >
            {currentSupportLevel > 0 && applicableSupportLevels.includes(currentSupportLevel as any) && (
              <View style={styles.activeModeHeader}>
                <Ionicons
                  name={M2StepMeta[currentSupportLevel].icon}
                  size={15}
                  color={M2Colors.primary}
                />
                <AppText size="xs" weight="extrabold" color={M2Colors.primary}>
                  {currentSupportLevel === 1 && isSingleWord
                    ? 'අකුරෙන් අකුර බලමු'
                    : M2StepMeta[currentSupportLevel].label}
                </AppText>
              </View>
            )}
            {renderAdaptiveReadingContent()}
          </Animated.View>
        </View>

        {/* ── Always-Visible Primary Reading Action (Independent of Support Gating) ── */}
        <View style={styles.primaryActionWrap}>
          {session.sessionStatus === 'recording' || session.isRecording ? (
            <TouchableOpacity
              style={[styles.primaryActionBtn, styles.primaryActionBtnRecording]}
              onPress={handlePrimaryMicPress}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="නවත්වන්න"
            >
              <Ionicons name="stop-circle-outline" size={22} color="#FFFFFF" />
              <AppText size="md" weight="extrabold" color="#FFFFFF">
                නවත්වන්න
              </AppText>
            </TouchableOpacity>
          ) : session.sessionStatus === 'processing' || session.isProcessing ? (
            <View
              style={[styles.primaryActionBtn, styles.primaryActionBtnProcessing]}
              accessibilityRole="progressbar"
              accessibilityLabel={session.loadingMessage || 'විශ්ලේෂණය කරමින්...'}
            >
              <ActivityIndicator size="small" color={M2Colors.primary} />
              <AppText size="sm" weight="extrabold" color={M2Colors.primary}>
                {session.loadingMessage || 'විශ්ලේෂණය කරමින්...'}
              </AppText>
            </View>
          ) : session.sessionStatus === 'error' ? (
            <TouchableOpacity
              style={[styles.primaryActionBtn, styles.primaryActionBtnRetry]}
              onPress={() => session.retryStep('readingAnalysis')}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="නැවත උත්සාහ කරමු"
            >
              <Ionicons name="refresh-outline" size={20} color="#FFFFFF" />
              <AppText size="md" weight="extrabold" color="#FFFFFF">
                නැවත උත්සාහ කරමු
              </AppText>
            </TouchableOpacity>
          ) : session.sessionStatus === 'done' || session.sessionStatus === 'partial_error' ? (
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={handleReset}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={analysisResult ? 'නැවත කියවමු' : 'නැවත උත්සාහ කරමු'}
            >
              <Ionicons
                name={analysisResult ? 'mic-outline' : 'refresh-outline'}
                size={20}
                color="#FFFFFF"
              />
              <AppText size="md" weight="extrabold" color="#FFFFFF">
                {analysisResult ? 'නැවත කියවමු' : 'නැවත උත්සාහ කරමු'}
              </AppText>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.primaryActionBtn}
              onPress={handlePrimaryMicPress}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel="කියවීම අරඹමු"
            >
              <Ionicons name="mic-outline" size={22} color="#FFFFFF" />
              <AppText size="md" weight="extrabold" color="#FFFFFF">
                කියවීම අරඹමු
              </AppText>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Encouraging Artwork (initial independent attempt only) ────────── */}
        {session.sessionStatus === 'idle' &&
          !session.isRecording &&
          !session.isProcessing &&
          currentSupportLevel === 0 &&
          unlockedSupportLevels.length === 0 && (
            <ReadingEncouragement
              audioEnabled={audioAssistance}
              hasPlayed={hasPlayedEncouragement}
              onPlayed={() => setHasPlayedEncouragement(true)}
              stopSignal={encouragementStopSignal}
            />
          )}

        {/* ── Offline Alert Banner ─────────────────────────────────────────── */}
        {session.isOffline && (
          <OfflineBanner
            forceShow={true}
            message={t('session.offline.alert')}
            onRetry={session.retryPipeline}
            style={{ marginBottom: ThemeSpacing.sm }}
          />
        )}

        {/* ── Progressive Loading State (feat/shared-states LoadingView) ───── */}
        {(session.isProcessing || session.sessionStatus === 'processing') && (
          <View style={[styles.analyzingCard, ThemeShadow.sm]}>
            <LoadingView
              variant="card"
              message={session.loadingMessage}
              subtitle={`AI විශ්ලේෂණය සක්‍රීයයි · පියවර ${session.loadingStage} / 3`}
            />
          </View>
        )}

        {/* ── Error / Recovery State (prevents dead ends) ───────────────────── */}
        {(session.sessionStatus === 'error' ||
          ((session.sessionStatus === 'done' || session.sessionStatus === 'partial_error') && !analysisResult)) && (
          <View style={[styles.analyzingCard, ThemeShadow.sm]}>
            <ErrorView
              title={t('state.error.title')}
              message={t('session.error.readingAnalysis')}
              onRetry={() => session.retryStep('readingAnalysis')}
              retryLabel="නැවත උත්සාහ කරමු"
              secondaryLabel={t('common.back')}
              onSecondaryAction={handleReset}
            />
          </View>
        )}

        {/* ── Result Dashboard ──────────────────────────────────────────── */}
        {(session.sessionStatus === 'done' || session.sessionStatus === 'partial_error') && analysisResult && (
          <Animated.View
            style={[
              styles.resultCard,
              ThemeShadow.md,
              { opacity: resultAnim, transform: [{ scale: resultAnim }] },
            ]}
          >
            {/* ── Compact Progressive Reading Support Path (M2) ───────────── */}
            <View style={{ marginBottom: ThemeSpacing.sm }}>
              <SupportPath
                currentSupportLevel={currentSupportLevel}
                applicableLevels={applicableSupportLevels}
                isWord={isSingleWord}
                getItemStatus={getLadderItemStatus}
                onSelectLevel={activateSupportLevel}
              />
            </View>

            {/* Accuracy Header */}
            <View
              style={[
                styles.accuracyHeader,
                { backgroundColor: analysisResult.isAccurate ? '#EAF7EE' : '#FEF3C7' },
              ]}
            >
              <AppText
                size="md"
                weight="extrabold"
                color={analysisResult.isAccurate ? ThemeColors.primary : '#B45309'}
              >
                {analysisResult.isAccurate
                  ? '✅ විශිෂ්ටයි! ඉතා පැහැදිලි නිවැරදි උච්චාරණයක්'
                  : `පොඩි වැරදීමක්${childName ? `, ${childName}` : ''}! 😊`}
              </AppText>
            </View>

            {/* Behavioral Intervention Banner (Displayed on results per spec) */}
            {session.hasIntervention && (
              <View style={[styles.interventionBannerCard, ThemeShadow.sm]}>
                <View style={styles.interventionHeaderRow}>
                  <AppText size="lg">🌿</AppText>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <AppText size="sm" weight="extrabold" color="#065F46">
                      {t('session.intervention.bannerTitle')}
                    </AppText>
                  </View>
                  <TouchableOpacity
                    style={styles.interventionPlayBtn}
                    onPress={() => router.push('/(child)/cooldown')}
                    activeOpacity={0.85}
                  >
                    <AppText size="xs" weight="bold" color="#FFFFFF">
                      {t('session.intervention.playBtn')}
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Recommendation Failure Inline Retry (Non-blocking partial failure) */}
            {session.errors.recommendation && (
              <View style={[styles.recRetryBanner, ThemeShadow.sm]}>
                <View style={{ flex: 1 }}>
                  <AppText size="xs" weight="bold" color="#92400E">
                    ⚠️ {t('session.error.recommendationRetry')}
                  </AppText>
                </View>
                <TouchableOpacity
                  style={styles.recRetryBtn}
                  onPress={() => session.retryStep('recommendation')}
                  activeOpacity={0.8}
                >
                  <AppText size="xs" weight="bold" color="#FFFFFF">
                    නැවත කරමු 🚀
                  </AppText>
                </TouchableOpacity>
              </View>
            )}


            {/* Transcription Box */}
            <View style={styles.transcriptionBox}>
              <AppText size="xs" weight="bold" color={ThemeColors.textMuted}>
                මගේ කථනය:
              </AppText>
              <AppText size="md" weight="bold" color={ThemeColors.textPrimary} style={{ marginTop: 4 }}>
                "{analysisResult.transcription}"
              </AppText>
            </View>

            {/* Playback of the exact recording analyzed above */}
            <RecordingPlayback audioUri={session.audioUri} />

            {/* Error Breakdown Section */}
            {analysisResult.errors.length > 0 ? (
              <View style={[styles.errorsSection, { backgroundColor: '#EAF7EE', borderRadius: 24, padding: 16, borderWidth: 1, borderColor: '#D1FAE5' }]}>
                <AppText size="sm" weight="extrabold" color="#065F46" style={{ marginBottom: 12 }}>
                  🔍 හඳුනාගත් උච්චාරණ දෝෂ වර්ගීකරණය:
                </AppText>
                {analysisResult.errors.map((err: any, idx: number) => {
                  const meta = ERROR_META[(err.type as keyof typeof ERROR_META) || 'substitution'] || ERROR_META.substitution;
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.errorCardRow,
                        {
                          backgroundColor: '#FFFFFF',
                          borderRadius: 18,
                          paddingVertical: 12,
                          paddingHorizontal: 14,
                          marginBottom: idx === analysisResult.errors.length - 1 ? 0 : 10,
                          borderWidth: 0,
                        },
                      ]}
                    >
                      <View style={[styles.errorIconWrap, { backgroundColor: meta.bg, borderRadius: 20, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }]}>
                        <AppText size="md">{meta.icon}</AppText>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.errorLabelLine}>
                          <AppText size="xs" weight="extrabold" color={meta.color}>
                            {meta.label}
                          </AppText>
                        </View>
                        {err.word ? (
                          <AppText size="sm" weight="bold" color={ThemeColors.textPrimary} style={{ marginTop: 4 }}>
                            "{err.word}"
                          </AppText>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={styles.noErrorBox}>
                <AppText size="sm">🌟</AppText>
                <AppText size="xs" weight="bold" color={ThemeColors.primary} style={{ marginLeft: 8 }}>
                  කිසිදු දෝෂයක් නොමැත! සියලු වචන ඉතා නිවැරදියි!
                </AppText>
              </View>
            )}

            {/* ── FEATURE 1: FLUENCY & READING RATE METRICS (WPM & චතුරතාව) ── */}
            <View style={[styles.fluencySection, { backgroundColor: '#EAF7EE', borderRadius: 24, padding: 16, borderWidth: 1, borderColor: '#D1FAE5' }]}>
              <View style={[styles.fluencyHeaderRow, { marginBottom: 12 }]}>
                <AppText size="sm">⏱️</AppText>
                <AppText size="sm" weight="extrabold" color="#065F46" style={{ marginLeft: 6 }}>
                  කියවීමේ චතුරතාව & වේගය (Fluency & Reading Rate)
                </AppText>
              </View>

              <View style={[styles.metricsRowGrid, { flexDirection: 'column', gap: 10 }]}>
                {/* Metric 1: WPM */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setActiveMetricInfo((prev) => (prev === 'wpm' ? null : 'wpm'))}
                  style={[styles.fluencyMetricCard, { backgroundColor: '#FFFFFF', borderRadius: 18, flexDirection: 'column', alignItems: 'stretch', paddingVertical: 12, paddingHorizontal: 14, borderWidth: 0 }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <AppText size="xs" weight="bold" color={ThemeColors.textMuted}>
                      කියවීමේ වේගය ℹ️
                    </AppText>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                      <AppText size="xl" weight="extrabold" color={ThemeColors.primary}>
                        {analysisResult.wpm}
                      </AppText>
                      <AppText size="xs" weight="bold" color={ThemeColors.textSecondary} style={{ marginLeft: 4 }}>
                        WPM
                      </AppText>
                    </View>
                  </View>
                  {activeMetricInfo === 'wpm' && (
                    <View style={{ marginTop: 10, backgroundColor: '#ECFDF5', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#A7F3D0' }}>
                      <AppText size="xs" color="#065F46">
                        💭 මිනිත්තුවකට කියවූ වචන ගණනයි. කියවූ වචන සහ ගතවූ කාලය අනුව ගණනය කෙරේ.
                      </AppText>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Metric 2: Fluency Index */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setActiveMetricInfo((prev) => (prev === 'fluency' ? null : 'fluency'))}
                  style={[styles.fluencyMetricCard, { backgroundColor: '#FFFFFF', borderRadius: 18, flexDirection: 'column', alignItems: 'stretch', paddingVertical: 12, paddingHorizontal: 14, borderWidth: 0 }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <View style={{ flex: 1, marginRight: 16 }}>
                      <AppText size="xs" weight="bold" color={ThemeColors.textMuted}>
                        චතුරතා දර්ශකය ℹ️
                      </AppText>
                      <View style={[styles.miniProgressBarTrack, { marginTop: 6 }]}>
                        <View
                          style={[
                            styles.miniProgressBarFill,
                            {
                              width: `${analysisResult.fluencyScore}%`,
                              backgroundColor:
                                analysisResult.fluencyScore >= 80 ? '#10B981' : '#F59E0B',
                            },
                          ]}
                        />
                      </View>
                    </View>
                    <AppText size="xl" weight="extrabold" color="#D97706">
                      {analysisResult.fluencyScore}%
                    </AppText>
                  </View>
                  {activeMetricInfo === 'fluency' && (
                    <View style={{ marginTop: 10, backgroundColor: '#FFFBEB', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#FDE68A' }}>
                      <AppText size="xs" color="#92400E">
                        💭 වචන පැකිලීමකින් තොරව නිවැරදිව කියවූ ප්‍රතිශතයයි. නිරවද්‍යතාවය සහ වේගය අනුව ලැබේ.
                      </AppText>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Metric 3: Avg Pause Duration */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setActiveMetricInfo((prev) => (prev === 'pause' ? null : 'pause'))}
                  style={[styles.fluencyMetricCard, { backgroundColor: '#FFFFFF', borderRadius: 18, flexDirection: 'column', alignItems: 'stretch', paddingVertical: 12, paddingHorizontal: 14, borderWidth: 0 }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <AppText size="xs" weight="bold" color={ThemeColors.textMuted}>
                      සාමාන්‍ය පැකිලීම ℹ️
                    </AppText>
                    <AppText size="lg" weight="extrabold" color="#DC2626">
                      {analysisResult.avgPauseDuration}
                    </AppText>
                  </View>
                  {activeMetricInfo === 'pause' && (
                    <View style={{ marginTop: 10, backgroundColor: '#FEF2F2', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#FECACA' }}>
                      <AppText size="xs" color="#991B1B">
                        💭 වචන අතර නැවතුණු සාමාන්‍ය කාලයයි. කටහඬේ විරාම කාලය මැනීමෙන් ගණනය කෙරේ.
                      </AppText>
                    </View>
                  )}
                </TouchableOpacity>

                {/* Metric 4: Syllables / Sec */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setActiveMetricInfo((prev) => (prev === 'syllables' ? null : 'syllables'))}
                  style={[styles.fluencyMetricCard, { backgroundColor: '#FFFFFF', borderRadius: 18, flexDirection: 'column', alignItems: 'stretch', paddingVertical: 12, paddingHorizontal: 14, borderWidth: 0 }]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <AppText size="xs" weight="bold" color={ThemeColors.textMuted}>
                      අක්ෂර වේගය ℹ️
                    </AppText>
                    <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary}>
                      {analysisResult.syllablesPerSec}
                    </AppText>
                  </View>
                  {activeMetricInfo === 'syllables' && (
                    <View style={{ marginTop: 10, backgroundColor: '#F0F9FF', borderRadius: 14, padding: 10, borderWidth: 1, borderColor: '#BAE6FD' }}>
                      <AppText size="xs" color="#075985">
                        💭 තත්පරයකට කියවූ අක්ෂර ගණනයි. මුළු අක්ෂර ගණන කාලයෙන් බෙදා ලබාගනී.
                      </AppText>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* ── FEATURE 2: SLOW-MOTION AUDIO COMPARISON PLAYER ── */}
            <View style={styles.audioCompareCard}>
              <View style={styles.audioCompareTopHeader}>
                <View style={styles.audioCompareTitleRow}>
                  <AppText size="sm">🔊</AppText>
                  <AppText size="xs" weight="extrabold" color={ThemeColors.primary} style={styles.audioCompareTitleText}>
                    ශ්‍රව්‍ය සංසන්දනය & මන්දගාමී වාදනය (Audio Compare)
                  </AppText>
                </View>

                {/* Speed Toggle Pills (1.0x vs 0.75x) */}
                {audioAssistance && <View style={styles.speedToggleContainer}>
                  <TouchableOpacity
                    style={[styles.speedPill, playbackSpeed === '1.0x' && styles.speedPillActive]}
                    onPress={() => setPlaybackSpeed('1.0x')}
                    activeOpacity={0.7}
                  >
                    <AppText
                      size="xs"
                      weight="bold"
                      color={playbackSpeed === '1.0x' ? '#FFFFFF' : ThemeColors.textSecondary}
                    >
                      1.0x
                    </AppText>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.speedPill, playbackSpeed === '0.75x' && styles.speedPillActive]}
                    onPress={() => setPlaybackSpeed('0.75x')}
                    activeOpacity={0.7}
                  >
                    <AppText
                      size="xs"
                      weight="bold"
                      color={playbackSpeed === '0.75x' ? '#FFFFFF' : ThemeColors.textSecondary}
                    >
                      0.75x මන්දගාමී
                    </AppText>
                  </TouchableOpacity>
                </View>}
              </View>

              <View style={styles.audioPlayersWrapper}>
                {/* Audio 1: Spoken Voice (Child) */}
                <View style={styles.audioTrackBox}>
                  <View style={{ flex: 1 }}>
                    <AppText size="xs" color={ThemeColors.textMuted} weight="bold">
                      🎙️ ඔබ කියවූ ශබ්දය:
                    </AppText>
                    <AppText size="md" weight="extrabold" color="#DC2626" style={{ marginTop: 2 }}>
                      "{analysisResult.spokenWord}"
                    </AppText>
                  </View>

                  {audioAssistance && <TouchableOpacity
                    style={[styles.audioPlayBtn, playingAudio === 'child' && styles.audioPlayBtnActive]}
                    onPress={() => handlePlayAudio('child')}
                    activeOpacity={0.8}
                  >
                    <AppText size="xs" weight="bold" color={playingAudio === 'child' ? '#FFFFFF' : ThemeColors.primary}>
                      {playingAudio === 'child' ? '🔊 වාදනය වේ...' : '▶ ශ්‍රවණය'}
                    </AppText>
                  </TouchableOpacity>}
                </View>

                {/* Audio 2: Target Correct Audio (Audio Support) */}
                <View style={[styles.audioTrackBox, styles.audioTrackTarget]}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                      <AppText size="xs" color="#047857" weight="bold">
                        🌟 නිවැරදි උච්චාරණය:
                      </AppText>
                      {playbackSpeed === '0.75x' && (
                        <View style={styles.slowBadge}>
                          <AppText size="xs" color="#047857" weight="bold">
                            0.75x
                          </AppText>
                        </View>
                      )}
                    </View>
                    <AppText size="md" weight="extrabold" color="#047857" style={{ marginTop: 2 }}>
                      "{analysisResult.targetWord}"
                    </AppText>
                    <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 1 }}>
                      {analysisResult.phoneticBreakdown}
                    </AppText>
                  </View>

                  {audioAssistance && <TouchableOpacity
                    style={[styles.audioPlayBtnSuccess, playingAudio === 'target' && styles.audioPlayBtnSuccessActive]}
                    onPress={() => handlePlayAudio('target')}
                    activeOpacity={0.8}
                  >
                    <AppText
                      size="xs"
                      weight="bold"
                      color={playingAudio === 'target' ? '#FFFFFF' : '#047857'}
                    >
                      {playingAudio === 'target' ? '🔊 වාදනය වේ...' : '🔊 හඬ අසමු'}
                    </AppText>
                  </TouchableOpacity>}
                </View>
              </View>
            </View>

            {/* Action Buttons Row */}
            <View style={styles.resultActionsRow}>
              <TouchableOpacity
                style={[styles.retryActionBtn, { flex: 1, paddingVertical: 14, borderRadius: 16 }]}
                onPress={handleReset}
                activeOpacity={0.85}
              >
                <AppText size="sm" weight="extrabold" color="#FFFFFF">
                  🔄 නැවත
                </AppText>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.nextSentenceBtn, { flex: 1, paddingVertical: 14, borderRadius: 16 }]}
                onPress={() => {
                  interactionTracker.recordTap();
                  setCurrentTextIndex((prev) => (prev + 1) % PRACTICE_SENTENCES.length);
                  handleReset();
                  // New sentence => fresh telemetry window
                  interactionTracker.resetTracker();
                }}
                activeOpacity={0.85}
              >
                <AppText size="sm" weight="extrabold" color="#FFFFFF">
                  ඊළඟ →
                </AppText>
              </TouchableOpacity>
            </View>
          </Animated.View>
        )}

        <View style={{ height: ThemeSpacing.xl }} />
      </ScrollView>



      {/* Rewards & Badges Modal */}
      <RewardsModal
        visible={showRewardsModal}
        onClose={() => setShowRewardsModal(false)}
      />

      {/* Voice Assessment Modal for live mic recording */}
      <VoiceAssessmentModal
        visible={showVoiceModal}
        targetText={targetSinhala}
        mode="sentence"
        onClose={() => setShowVoiceModal(false)}
        onSuccess={handleVoiceModalSuccess}
      />

      {/* Module 4: Under-Popup Camera Permission Bottom Sheet */}
      <DevicePermissionModal
        visible={showPermissionModal}
        onClose={() => setShowPermissionModal(false)}
        onGranted={() => {
          // Camera telemetry active
        }}
        onDenied={() => {
          // Fallback active
        }}
      />
      {/* 100% Accuracy Full-Screen Duolingo-Style Celebration */}
      <Modal
        visible={showWinCelebration}
        transparent
        animationType="fade"
        onRequestClose={() => setShowWinCelebration(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(244, 249, 245, 0.96)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => setShowWinCelebration(false)}
            style={{ alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%' }}
          >
            {showWinCelebration && (
              <YeahDoodleAnimation
                width={280}
                height={300}
                autoPlay
                onComplete={() => setShowWinCelebration(false)}
              />
            )}
            <AppText size="lg" weight="extrabold" color="#0B7A44" style={{ marginTop: 8 }}>
              නියමයි{childName ? `, ${childName}` : ''}! 100% නිවැරදියි! 🌟
            </AppText>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, height: '100vh' as any } : {}),
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.xs + 2,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: ThemeColors.borderLight,
  },
  navIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    marginLeft: ThemeSpacing.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: ThemeColors.primaryLight,
    paddingHorizontal: ThemeSpacing.sm + 2,
    paddingVertical: 5,
    borderRadius: ThemeRadius.full,
    borderWidth: 1,
    borderColor: ThemeColors.primaryBorder,
  },
  cameraBadgeActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  cameraBadgeInactive: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: ThemeColors.primary,
  },
  scroll: {
    padding: ThemeSpacing.md,
    gap: ThemeSpacing.md,
    paddingBottom: ThemeSpacing.xxxl,
  },
  sentenceCard: {
    backgroundColor: M2Colors.surface,
    borderRadius: 24,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: M2Colors.borderSubtle,
  },
  textSelectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  textPill: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: M2Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  textPillActive: {
    backgroundColor: M2Colors.primary,
  },
  targetLabelBadge: {
    backgroundColor: M2Colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: ThemeRadius.full,
    borderWidth: 1,
    borderColor: M2Colors.primaryBorder,
    marginRight: 8,
  },
  difficultyBlock: {
    alignItems: 'flex-start',
    gap: 3,
  },
  difficultyLabel: {
    fontSize: 11,
    paddingHorizontal: 2,
  },
  difficultyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: ThemeRadius.full,
    borderWidth: 1,
  },
  difficultyBadgeEasy: {
    backgroundColor: M2Colors.primarySoft,
    borderColor: M2Colors.primaryBorder,
  },
  difficultyBadgeMedium: {
    backgroundColor: M2Colors.mediumSoft,
    borderColor: M2Colors.mediumBorder,
  },
  difficultyBadgeHard: {
    backgroundColor: M2Colors.challengeSoft,
    borderColor: M2Colors.challengeBorder,
  },
  needHelpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 40,
    backgroundColor: M2Colors.focusSoft,
    borderRadius: ThemeRadius.full,
    borderWidth: 1,
    borderColor: M2Colors.focusBorder,
  },
  needHelpBtnLocked: {
    backgroundColor: M2Colors.surfaceLocked,
    borderColor: M2Colors.border,
    opacity: 0.72,
  },
  sentenceDisplay: {
    backgroundColor: '#E4F3E9',
    paddingHorizontal: 18,
    paddingVertical: 22,
    borderRadius: 18,
    minHeight: 112,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeModeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
  },
  primaryActionWrap: {
    marginTop: -4,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: M2Colors.primary,
    borderRadius: 18,
    minHeight: 54,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 3,
    borderBottomColor: M2Colors.primaryDark,
  },
  primaryActionBtnRecording: {
    backgroundColor: '#C93B3B',
    borderBottomColor: '#9E2B2B',
  },
  primaryActionBtnProcessing: {
    backgroundColor: M2Colors.primarySoft,
    borderWidth: 1,
    borderColor: M2Colors.primaryBorder,
    borderBottomWidth: 1,
    borderBottomColor: M2Colors.primaryBorder,
  },
  primaryActionBtnRetry: {
    backgroundColor: M2Colors.audio,
    borderBottomColor: M2Colors.audioDark,
  },
  sentenceDisplayHighlighted: {
    backgroundColor: '#FEF9C3',
    borderColor: '#F59E0B',
    borderWidth: 2,
    ...ThemeShadow.sm,
  },
  sentenceDisplayHighlightedContainer: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
    borderWidth: 1.5,
    borderRadius: ThemeRadius.md,
  },
  highlightUnitsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
    paddingVertical: 4,
  },
  highlightUnitChip: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1.5,
    borderRadius: ThemeRadius.md,
    paddingHorizontal: 10,
    paddingVertical: 4,
    ...ThemeShadow.sm,
  },
  highlightUnitChipActive: {
    backgroundColor: '#FDE68A',
    borderColor: '#D97706',
    borderWidth: 2,
  },
  inlineWordFocusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
    borderWidth: 1.5,
    borderRadius: ThemeRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignSelf: 'flex-start',
  },
  inlineAkuruFocusBox: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: ThemeRadius.sm,
  },
  inlineAkuruFocusBoxActive: {
    backgroundColor: '#FDE68A',
    borderBottomWidth: 3,
    borderBottomColor: '#D97706',
  },
  highlightPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: ThemeRadius.full,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  sentenceText: {
    lineHeight: 44,
    letterSpacing: 0.4,
  },
  sentenceTextHighlighted: {
    color: '#78350F',
  },
  simplifyToggleBtn: {
    backgroundColor: ThemeColors.primaryLight,
    borderWidth: 1.5,
    borderColor: ThemeColors.primaryBorder,
    borderRadius: ThemeRadius.md,
    paddingVertical: ThemeSpacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simplifyToggleBtnActive: {
    backgroundColor: '#FDF4E9',
    borderColor: '#EED9BE',
  },
  recordSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: ThemeSpacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
  },
  sectionHeaderLine: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  readingPrompt: {
    lineHeight: 20,
    maxWidth: 320,
    marginTop: 4,
    marginBottom: ThemeSpacing.md,
  },
  micButtonContainer: {
    alignItems: 'center',
    marginVertical: ThemeSpacing.xs,
  },
  circleMicButton: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: ThemeColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...ThemeShadow.md,
  },
  analyzingCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 20,
    padding: ThemeSpacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
  },
  accuracyHeader: {
    padding: ThemeSpacing.md,
    alignItems: 'center',
    gap: 4,
  },
  transcriptionBox: {
    padding: ThemeSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: ThemeColors.borderLight,
    backgroundColor: '#F8FAFC',
  },
  // Fluency Metrics Grid
  fluencySection: {
    padding: ThemeSpacing.md,
    backgroundColor: '#FAFAFA',
    borderBottomWidth: 1,
    borderBottomColor: ThemeColors.borderLight,
  },
  fluencyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ThemeSpacing.sm,
  },
  metricsRowGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  fluencyMetricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  targetRatePill: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  miniProgressBarTrack: {
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    marginTop: 6,
    overflow: 'hidden',
  },
  miniProgressBarFill: {
    height: 4,
    borderRadius: 2,
  },
  // Errors Section
  errorsSection: {
    padding: ThemeSpacing.md,
    gap: ThemeSpacing.sm,
  },
  errorCardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ThemeSpacing.sm,
    padding: ThemeSpacing.sm + 2,
    borderRadius: ThemeRadius.md,
  },
  errorIconWrap: {
    width: 36,
    height: 36,
    borderRadius: ThemeRadius.sm,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorLabelLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    flexWrap: 'wrap',
    gap: 4,
  },
  severityTag: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: ThemeRadius.full,
  },
  tipInnerBox: {
    backgroundColor: '#E0F2FE',
    borderRadius: 8,
    padding: 8,
    marginTop: 6,
  },
  noErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ThemeSpacing.md,
    margin: ThemeSpacing.md,
    backgroundColor: ThemeColors.successSurface,
    borderRadius: ThemeRadius.md,
    borderWidth: 1,
    borderColor: ThemeColors.successBorder,
  },
  // Audio Compare Section
  audioCompareCard: {
    margin: ThemeSpacing.md,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  audioCompareTopHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: ThemeSpacing.sm,
  },
  audioCompareTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    minWidth: 200,
    gap: 6,
  },
  audioCompareTitleText: {
    flexShrink: 1,
  },
  speedToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: ThemeRadius.full,
    padding: 2,
    alignSelf: 'flex-start',
  },
  speedPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: ThemeRadius.full,
  },
  speedPillActive: {
    backgroundColor: ThemeColors.primary,
  },
  audioPlayersWrapper: {
    gap: 8,
  },
  audioTrackBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  audioTrackTarget: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  slowBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 6,
  },
  audioPlayBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: ThemeRadius.md,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  audioPlayBtnActive: {
    backgroundColor: ThemeColors.primary,
    borderColor: ThemeColors.primary,
  },
  audioPlayBtnSuccess: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: ThemeRadius.md,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  audioPlayBtnSuccessActive: {
    backgroundColor: '#047857',
    borderColor: '#047857',
  },
  resultActionsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: ThemeSpacing.sm + 2,
    paddingVertical: ThemeSpacing.md,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: ThemeColors.borderLight,
  },
  retryActionBtn: {
    flex: 1,
    backgroundColor: '#F59E0B',
    borderRadius: ThemeRadius.md,
    paddingVertical: ThemeSpacing.sm,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardsActionBtn: {
    flex: 1,
    backgroundColor: '#10B981',
    borderRadius: ThemeRadius.md,
    paddingVertical: ThemeSpacing.sm,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyIconBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  gameActionBtn: {
    flex: 1,
    backgroundColor: '#7C3AED',
    borderRadius: ThemeRadius.md,
    paddingVertical: ThemeSpacing.sm,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextSentenceBtn: {
    flex: 1,
    backgroundColor: ThemeColors.primary,
    borderRadius: ThemeRadius.md,
    paddingVertical: ThemeSpacing.sm,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ladderContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
  },
  ladderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: ThemeSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: ThemeColors.borderLight,
    backgroundColor: ThemeColors.primaryLight,
  },
  ladderGrid: {
    padding: ThemeSpacing.sm,
    gap: ThemeSpacing.xs,
  },
  ladderCard: {
    padding: ThemeSpacing.sm,
    borderRadius: ThemeRadius.md,
    borderWidth: 1.5,
  },
  ladderCardActiveBorder: {
    borderWidth: 2,
    ...ThemeShadow.sm,
  },
  ladderCardCurrent: {
    backgroundColor: '#EAF7EE',
    borderColor: ThemeColors.primary,
    borderWidth: 2,
  },
  ladderCardCompleted: {
    backgroundColor: '#F8FAFC',
    borderColor: '#BCE6CB',
  },
  ladderCardIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  ladderStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: ThemeRadius.full,
    backgroundColor: '#F1F5F9',
  },
  ladderStatusBadgeActive: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  ladderStatusBadgeDone: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  ladderStatusBadgeLocked: {
    backgroundColor: '#F1F5F9',
  },
  syllablesInsideSection: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  audioSupportInsideSection: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  audioSupportActionBtn: {
    backgroundColor: '#EAF7EE',
    borderWidth: 1.5,
    borderColor: '#BCE6CB',
    borderRadius: ThemeRadius.md,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  audioSupportActionBtnActive: {
    backgroundColor: '#047857',
    borderColor: '#047857',
  },
  simplificationInsideSection: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  simplificationBox: {
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: ThemeRadius.sm,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sentenceGroups: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 28,
    rowGap: 16,
    alignItems: 'flex-start',
  },
  wordGroup: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
  wordPartsRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 5,
    alignItems: 'center',
  },
  wordSubLabel: {
    marginTop: 3,
    opacity: 0.8,
  },
  syllablesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  syllableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: ThemeRadius.md,
    borderWidth: 1,
    borderColor: ThemeColors.primaryBorder,
  },
  ladderTryAgainBtn: {
    marginTop: 10,
    backgroundColor: ThemeColors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: ThemeRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    ...ThemeShadow.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: ThemeSpacing.lg,
  },
  gameModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: ThemeSpacing.lg,
    alignItems: 'center',
  },
  gameModalIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#D8B4FE',
  },
  gamePillTag: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: ThemeRadius.full,
    marginTop: 6,
  },
  soundPracticeBox: {
    backgroundColor: '#EAF7EE',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: ThemeRadius.md,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#BCE6CB',
  },
  gameModalButtons: {
    width: '100%',
    gap: 8,
    marginTop: 18,
  },
  playGameBtn: {
    backgroundColor: ThemeColors.primary,
    borderRadius: ThemeRadius.md,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    ...ThemeShadow.sm,
  },
  continueReadingBtn: {
    backgroundColor: '#F1F5F9',
    borderRadius: ThemeRadius.md,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleMicButtonRecording: {
    backgroundColor: '#FEF2F2',
    borderColor: '#DC2626',
    borderWidth: 3,
    shadowColor: '#DC2626',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  interventionBannerCard: {
    backgroundColor: '#ECFDF5',
    borderRadius: ThemeRadius.md,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    padding: ThemeSpacing.sm + 2,
    marginBottom: ThemeSpacing.md,
  },
  interventionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  interventionPlayBtn: {
    backgroundColor: '#059669',
    borderRadius: ThemeRadius.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 8,
  },
  recRetryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderRadius: ThemeRadius.md,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: ThemeSpacing.sm,
    marginBottom: ThemeSpacing.md,
  },
  recRetryBtn: {
    backgroundColor: '#D97706',
    borderRadius: ThemeRadius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginLeft: 8,
  },
  recSuccessBanner: {
    backgroundColor: '#F5F3FF',
    borderRadius: ThemeRadius.md,
    borderWidth: 1,
    borderColor: '#DDD6FE',
    padding: ThemeSpacing.sm,
    marginBottom: ThemeSpacing.md,
  },
  persistedBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: ThemeRadius.sm,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: ThemeSpacing.sm,
    alignSelf: 'flex-start',
  },
  persistedDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
});

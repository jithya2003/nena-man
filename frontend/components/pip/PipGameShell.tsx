/**
 * nena-man · frontend/components/pip/PipGameShell.tsx
 * Module 4: 2027 Soft-Clay Tactile Game Wrapper (Sinhala Dyslexia-First UI)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import PipCharacter from './PipCharacter';
import { ThemeShadow, ThemeSpacing } from '@/constants/theme';
import type { PipEmotion } from '@/services/pipInterventionEngine';
import {
  playGentleSound,
  preloadSinhalaVoice,
  speakPipInstruction,
  stopPipSpeech,
} from '@/services/pipAudio';
import { useDyslexiaTheme } from '@/context/ThemeContext';

export interface PipGameShellProps {
  title: string;
  accentColor: string;
  borderBottomColor?: string;
  backgroundColor?: string;
  pipExpression: PipEmotion;
  pipPose?: 'standing' | 'meditating' | 'searching';
  pipMessage: string;
  pipReactionKey?: number | string;
  progressLabel?: string;
  readyButtonLabel?: string;
  onReadyToContinue?: () => void;
  onReset?: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  autoSpeakIntro?: boolean;
  /** Recommended gentle session duration in seconds (no stressful countdown, no forced exit) */
  sessionDurationSec?: number;
  /** Short Sinhala duration label (e.g. 'මිනිත්තු 1') */
  durationLabelSi?: string;
  /** Pauses the gentle session timer (e.g. when breathing activity is paused) */
  isSessionPaused?: boolean;
  /** Hide the top Pip banner when a screen renders Pip directly inside its main scene */
  hideBannerPip?: boolean;
  /** Show a large tactile Retry button beside the Ready button in the footer */
  showRetryButton?: boolean;
  retryButtonLabel?: string;
  children: React.ReactNode;
  scrollable?: boolean;
  subtitle?: string;
}

export default function PipGameShell({
  title,
  accentColor,
  borderBottomColor,
  backgroundColor = '#FAF6EE',
  pipExpression,
  pipPose = 'standing',
  pipMessage,
  pipReactionKey,
  progressLabel,
  readyButtonLabel = 'මම සූදානම්',
  onReadyToContinue,
  onReset,
  soundEnabled: controlledSound,
  onToggleSound,
  autoSpeakIntro = true,
  sessionDurationSec,
  durationLabelSi,
  isSessionPaused = false,
  hideBannerPip = false,
  showRetryButton = false,
  retryButtonLabel = 'නැවත කරමු',
  children,
  scrollable = true,
}: PipGameShellProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isCompactPhone = width < 420;
  const { soundFeedback, setSoundFeedback } = useDyslexiaTheme();
  const [localSound, setLocalSound] = useState(soundFeedback);
  const [isReturning, setIsReturning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [sessionComplete, setSessionComplete] = useState(false);
  const returnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasSpokenIntroRef = useRef(false);
  const completionSoundPlayedRef = useRef(false);

  const isSoundOn = controlledSound !== undefined ? controlledSound : localSound;

  useEffect(() => {
    setLocalSound(soundFeedback);
  }, [soundFeedback]);

  useEffect(() => {
    if (!sessionDurationSec || sessionDurationSec <= 0 || isSessionPaused || sessionComplete || isReturning) {
      return;
    }
    const interval = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= sessionDurationSec) {
          setSessionComplete(true);
          if (!completionSoundPlayedRef.current) {
            completionSoundPlayedRef.current = true;
            playGentleSound('success', isSoundOn);
          }
          return sessionDurationSec;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionDurationSec, isSessionPaused, sessionComplete, isReturning, isSoundOn]);

  useEffect(() => {
    preloadSinhalaVoice().then(() => {
      if (autoSpeakIntro && isSoundOn && !hasSpokenIntroRef.current) {
        hasSpokenIntroRef.current = true;
        speakPipInstruction(pipMessage, true, 'si-LK');
      }
    });
    return () => {
      if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
      stopPipSpeech();
    };
  }, []);

  const handleSoundPress = () => {
    if (onToggleSound) {
      onToggleSound();
      if (!isSoundOn) {
        playGentleSound('chime', true);
      } else {
        stopPipSpeech();
      }
      return;
    }
    const next = !localSound;
    setLocalSound(next);
    setSoundFeedback(next);
    if (!next) {
      stopPipSpeech();
    } else {
      playGentleSound('chime', true);
    }
  };

  const handleBack = () => {
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
    stopPipSpeech();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(child)/cooldown');
    }
  };

  const handleHome = () => {
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
    stopPipSpeech();
    router.push('/(child)/cooldown');
  };

  const finishReturn = () => {
    stopPipSpeech();
    if (onReadyToContinue) {
      onReadyToContinue();
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.push('/(child)/reading');
    }
  };

  const handleContinue = () => {
    if (isReturning) {
      if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
      finishReturn();
      return;
    }
    setIsReturning(true);
    playGentleSound('success', isSoundOn);
    returnTimerRef.current = setTimeout(() => {
      finishReturn();
    }, 600);
  };

  const handleResetAll = () => {
    playGentleSound('chime', isSoundOn);
    setElapsedSec(0);
    setSessionComplete(false);
    completionSoundPlayedRef.current = false;
    onReset?.();
  };

  const activeEmotion: PipEmotion = isReturning
    ? 'happy'
    : sessionComplete
      ? 'celebrating'
      : pipExpression;

  const activeSpeech = isReturning
    ? 'ඔයා සූදානම්! දිගටම කියවමු!'
    : sessionComplete
      ? 'හරිම හොඳයි! දැන් කියවමුද?'
      : pipMessage;

  const sessionPercent =
    sessionDurationSec && sessionDurationSec > 0
      ? Math.min(100, Math.round((elapsedSec / sessionDurationSec) * 100))
      : null;

  const bodyContent = (
    <View style={styles.innerContent}>
      {/* Soft-Clay Pip Companion Banner (or Compact 1-Min Duration Strip when hideBannerPip=true) */}
      {!hideBannerPip ? (
        <View
          style={[
            styles.pipBanner,
            { borderColor: sessionComplete ? '#10B98166' : `${accentColor}30` },
            ThemeShadow.sm,
          ]}
        >
          <PipCharacter
            emotion={activeEmotion}
            pose={pipPose}
            size={isCompactPhone ? 78 : 92}
            speech={activeSpeech}
            speechLayout="right"
            soundEnabled={isSoundOn}
            showAura="soft"
            reactionKey={isReturning ? 'returning' : sessionComplete ? 'done' : pipReactionKey}
            onPress={() => speakPipInstruction(activeSpeech, isSoundOn, 'si-LK')}
          />

          {/* Gentle Calm Session Progress Bar (No stressful ticking numbers) */}
          {(sessionPercent !== null || progressLabel) && (
            <View style={styles.sessionMetaRow}>
              {sessionPercent !== null && (
                <View style={styles.gentleBarWrap}>
                  <View style={styles.gentleBarHeader}>
                    <AppText size="xs" weight="bold" color={sessionComplete ? '#047857' : '#64748B'}>
                      {sessionComplete
                        ? '✨ විවේකය හරි!'
                        : `🌿 ${durationLabelSi || ''}`}
                    </AppText>
                  </View>
                  <View style={styles.gentleTrack}>
                    <View
                      style={[
                        styles.gentleFill,
                        {
                          width: `${sessionPercent}%`,
                          backgroundColor: sessionComplete ? '#10B981' : accentColor,
                        },
                      ]}
                    />
                  </View>
                </View>
              )}

              {progressLabel && (
                <View style={[styles.progressPill, { backgroundColor: `${accentColor}16` }]}>
                  <AppText size="xs" weight="extrabold" color={accentColor}>
                    {progressLabel}
                  </AppText>
                </View>
              )}
            </View>
          )}
        </View>
      ) : (sessionPercent !== null || progressLabel) ? (
        <View
          style={[
            styles.compactDurationCard,
            { borderColor: sessionComplete ? '#10B98166' : `${accentColor}30` },
            ThemeShadow.sm,
          ]}
        >
          <View style={styles.sessionMetaRow}>
            {sessionPercent !== null && (
              <View style={styles.gentleBarWrap}>
                <View style={styles.gentleBarHeader}>
                  <AppText size="xs" weight="bold" color={sessionComplete ? '#047857' : '#64748B'}>
                    {sessionComplete
                      ? '✨ විවේකය හරි!'
                      : `🌿 ${durationLabelSi || ''}`}
                  </AppText>
                </View>
                <View style={styles.gentleTrack}>
                  <View
                    style={[
                      styles.gentleFill,
                      {
                        width: `${sessionPercent}%`,
                        backgroundColor: sessionComplete ? '#10B981' : accentColor,
                      },
                    ]}
                  />
                </View>
              </View>
            )}

            {progressLabel && (
              <View style={[styles.progressPill, { backgroundColor: `${accentColor}16` }]}>
                <AppText size="xs" weight="extrabold" color={accentColor}>
                  {progressLabel}
                </AppText>
              </View>
            )}
          </View>
        </View>
      ) : null}

      {/* Main Game Stage */}
      <View style={styles.gameSlot}>{children}</View>

      {/* Tactile 2027 3D Ready Pill Button (+ Optional Prominent Retry Pill) */}
      <View style={[styles.footerRow, showRetryButton && onReset ? styles.footerSplitRow : null]}>
        {showRetryButton && onReset && (
          <TouchableOpacity
            style={[styles.retryFooterBtn, ThemeShadow.sm]}
            onPress={handleResetAll}
            activeOpacity={0.86}
            accessibilityRole="button"
            accessibilityLabel={retryButtonLabel}
          >
            <MaterialCommunityIcons name="refresh" size={19} color="#92400E" />
            <AppText
              size="sm"
              weight="extrabold"
              color="#92400E"
              align="center"
              numberOfLines={1}
            >
              {retryButtonLabel}
            </AppText>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[
            styles.readyBtn,
            showRetryButton && onReset ? styles.readyBtnSplit : null,
            {
              backgroundColor: accentColor,
              borderBottomColor: borderBottomColor || '#0F172A33',
            },
            ThemeShadow.sm,
          ]}
          onPress={handleContinue}
          activeOpacity={0.86}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="check-circle" size={19} color="#FFFFFF" />
          <AppText
            size="sm"
            weight="extrabold"
            color="#FFFFFF"
            align="center"
            numberOfLines={1}
          >
            {readyButtonLabel}
          </AppText>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      {/* Clean 2027 Squircle Vector Top Bar (responsive for any mobile screen width) */}
      <View style={[styles.topBar, isCompactPhone && styles.topBarCompact]}>
        <View style={[styles.leftNav, isCompactPhone && styles.navCompact]}>
          <TouchableOpacity
            onPress={handleBack}
            style={[
              styles.squircleBtn,
              isCompactPhone && styles.squircleBtnCompact,
              { backgroundColor: '#F1F5F9' },
            ]}
            activeOpacity={0.78}
            accessibilityLabel="ආපසු"
          >
            <MaterialCommunityIcons name="arrow-left" size={isCompactPhone ? 20 : 22} color="#1E293B" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleHome}
            style={[
              styles.squircleBtn,
              isCompactPhone && styles.squircleBtnCompact,
              { backgroundColor: '#EDE9FE' },
            ]}
            activeOpacity={0.78}
            accessibilityLabel="මුල් පිටුව"
          >
            <MaterialCommunityIcons name="home-variant" size={isCompactPhone ? 20 : 22} color="#6D28D9" />
          </TouchableOpacity>
        </View>

        <View style={styles.titleCenter}>
          <AppText
            size={isCompactPhone ? 'md' : 'lg'}
            weight="extrabold"
            color={accentColor}
            align="center"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
          >
            {title}
          </AppText>
        </View>

        <View style={[styles.rightNav, isCompactPhone && styles.navCompact]}>
          {onReset && (
            <TouchableOpacity
              onPress={handleResetAll}
              style={[
                styles.squircleBtn,
                isCompactPhone && styles.squircleBtnCompact,
                { backgroundColor: '#FEF3C7' },
              ]}
              activeOpacity={0.78}
              accessibilityLabel="නැවත අරඹන්න"
            >
              <MaterialCommunityIcons name="refresh" size={isCompactPhone ? 20 : 22} color="#D97706" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={handleSoundPress}
            style={[
              styles.squircleBtn,
              isCompactPhone && styles.squircleBtnCompact,
              { backgroundColor: isSoundOn ? '#E0F2FE' : '#F1F5F9' },
            ]}
            activeOpacity={0.78}
            accessibilityLabel={isSoundOn ? 'ශබ්දය නිහඬ කරන්න' : 'ශබ්දය දමන්න'}
          >
            <MaterialCommunityIcons
              name={isSoundOn ? 'volume-high' : 'volume-off'}
              size={isCompactPhone ? 20 : 22}
              color={isSoundOn ? '#0284C7' : '#64748B'}
            />
          </TouchableOpacity>
        </View>
      </View>

      {scrollable ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {bodyContent}
        </ScrollView>
      ) : (
        <View style={styles.nonScrollContent}>{bodyContent}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any } : {}),
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
    gap: 8,
  },
  topBarCompact: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  leftNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  rightNav: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  navCompact: {
    gap: 5,
  },
  squircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  squircleBtnCompact: {
    width: 36,
    height: 36,
    borderRadius: 12,
  },
  titleCenter: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 18,
    alignItems: 'center',
  },
  nonScrollContent: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    alignItems: 'center',
  },
  innerContent: {
    width: '100%',
    maxWidth: 820,
    flex: 1,
    gap: 10,
  },
  pipBanner: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 12,
    borderWidth: 2,
    gap: 6,
  },
  compactDurationCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 2,
  },
  progressPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  sessionMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  gentleBarWrap: {
    flex: 1,
    gap: 4,
  },
  gentleBarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gentleTrack: {
    width: '100%',
    height: 8,
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    overflow: 'hidden',
  },
  gentleFill: {
    height: '100%',
    borderRadius: 999,
  },
  gameSlot: {
    width: '100%',
    flex: 1,
  },
  footerRow: {
    width: '100%',
    paddingTop: 2,
  },
  footerSplitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  retryFooterBtn: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#FDE68A',
    borderBottomWidth: 5,
    borderBottomColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  readyBtn: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 20,
    borderBottomWidth: 5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  readyBtnSplit: {
    flex: 1.15,
    minWidth: 0,
    width: undefined,
    paddingVertical: 13,
    paddingHorizontal: 10,
  },
});

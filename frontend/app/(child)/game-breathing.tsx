/**
 * nena-man · frontend/app/(child)/game-breathing.tsx
 * Module 4 · Game 1: හුස්ම ගමු (Breathing with Pip)
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
} from 'react-native';
import AppText from '@/components/AppText';
import PipGameShell from '@/components/pip/PipGameShell';
import PipCharacter from '@/components/pip/PipCharacter';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { PIP_GAMES_BY_ID } from '@/services/pipInterventionEngine';
import { playGentleSound, speakPipInstruction } from '@/services/pipAudio';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const INHALE_MS = 4000;
const EXHALE_MS = 4200;

export default function BreathingWithPipScreen() {
  const { width } = useWindowDimensions();
  const isCompactPhone = width < 380;
  const stageSize = isCompactPhone ? 214 : 250;
  const glowSize = isCompactPhone ? 198 : 232;
  const ringSize = isCompactPhone ? 168 : 196;
  const { soundFeedback, reduceMotion } = useDyslexiaTheme();
  const [soundEnabled, setSoundEnabled] = useState(soundFeedback);
  const [phase, setPhase] = useState<'inhale' | 'exhale'>('inhale');
  const [isPaused, setIsPaused] = useState(false);
  const [breathCycles, setBreathCycles] = useState(0);

  const circleScale = useRef(new Animated.Value(0.68)).current;
  const ringOpacity = useRef(new Animated.Value(0.45)).current;
  const isMountedRef = useRef(true);
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      animRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    if (isPaused) {
      animRef.current?.stop();
      return;
    }

    let cancelled = false;
    let t1: ReturnType<typeof setTimeout> | null = null;
    let t2: ReturnType<typeof setTimeout> | null = null;
    let tNext: ReturnType<typeof setTimeout> | null = null;
    let completedCycles = 0;

    const runCycle = () => {
      if (cancelled || !isMountedRef.current) return;

      setPhase('inhale');
      playGentleSound('calm', soundEnabled);
      speakPipInstruction('හුස්ම ගන්න', soundEnabled, 'si-LK');

      const finishCycleAndContinue = () => {
        if (cancelled || !isMountedRef.current) return;
        completedCycles += 1;
        setBreathCycles(completedCycles);

        if (completedCycles === 2) {
          speakPipInstruction('මම හරිම සන්සුන්!', soundEnabled, 'si-LK');
          tNext = setTimeout(() => {
            if (!cancelled && isMountedRef.current) runCycle();
          }, 2600);
        } else {
          runCycle();
        }
      };

      if (reduceMotion) {
        circleScale.setValue(1.0);
        ringOpacity.setValue(0.8);
        t1 = setTimeout(() => {
          if (cancelled || !isMountedRef.current) return;
          setPhase('exhale');
          speakPipInstruction('සෙමින් හුස්ම පිටකරන්න', soundEnabled, 'si-LK');
          circleScale.setValue(0.72);
          ringOpacity.setValue(0.45);
          t2 = setTimeout(finishCycleAndContinue, EXHALE_MS);
        }, INHALE_MS);
        return;
      }

      const inhaleAnim = Animated.parallel([
        Animated.timing(circleScale, {
          toValue: 1.08,
          duration: INHALE_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0.85,
          duration: INHALE_MS,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);

      animRef.current = inhaleAnim;
      inhaleAnim.start(({ finished }) => {
        if (!finished || cancelled || !isMountedRef.current) return;

        setPhase('exhale');
        speakPipInstruction('සෙමින් හුස්ම පිටකරන්න', soundEnabled, 'si-LK');

        const exhaleAnim = Animated.parallel([
          Animated.timing(circleScale, {
            toValue: 0.68,
            duration: EXHALE_MS,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(ringOpacity, {
            toValue: 0.4,
            duration: EXHALE_MS,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]);

        animRef.current = exhaleAnim;
        exhaleAnim.start(({ finished: doneExhale }) => {
          if (doneExhale && !cancelled && isMountedRef.current) {
            finishCycleAndContinue();
          }
        });
      });
    };

    runCycle();

    return () => {
      cancelled = true;
      if (t1) clearTimeout(t1);
      if (t2) clearTimeout(t2);
      if (tNext) clearTimeout(tNext);
      animRef.current?.stop();
    };
  }, [isPaused, soundEnabled, reduceMotion, circleScale, ringOpacity]);

  const instructionText = phase === 'inhale' ? 'හුස්ම ගන්න' : 'සෙමින් හුස්ම පිටකරන්න';
  const pipSpeech =
    breathCycles >= 2
      ? 'මම හරිම සන්සුන්!'
      : phase === 'inhale'
      ? 'සෙමින් හුස්ම ගන්න...'
      : 'සෙමින් පිටකරන්න...';

  return (
    <PipGameShell
      title="හුස්ම ගමු"
      accentColor="#0284C7"
      borderBottomColor="#0369A1"
      backgroundColor="#F0F9FF"
      pipExpression="calm"
      pipPose="meditating"
      pipMessage={pipSpeech}
      pipReactionKey={breathCycles}
      soundEnabled={soundEnabled}
      autoSpeakIntro={false}
      sessionDurationSec={PIP_GAMES_BY_ID.breathing.recommendedDurationSec}
      durationLabelSi={PIP_GAMES_BY_ID.breathing.durationLabelSi}
      isSessionPaused={isPaused}
      onToggleSound={() => setSoundEnabled((s) => !s)}
      onReset={() => {
        setBreathCycles(0);
        setIsPaused(false);
      }}
      readyButtonLabel="මම සූදානම් ✨"
    >
      <View style={[styles.stageCard, ThemeShadow.sm]}>
        <View
          style={[
            styles.phasePill,
            { backgroundColor: phase === 'inhale' ? '#E0F2FE' : '#DCFCE7' },
          ]}
        >
          <AppText
            size="lg"
            weight="extrabold"
            color={phase === 'inhale' ? '#0369A1' : '#047857'}
          >
            {phase === 'inhale' ? '🌬️ ' : '🍃 '}
            {instructionText}
          </AppText>
        </View>

        <View style={[styles.circleStage, { width: stageSize, height: stageSize }]}>
          <Animated.View
            style={[
              styles.outerGlow,
              {
                width: glowSize,
                height: glowSize,
                borderRadius: glowSize / 2,
                opacity: ringOpacity,
                transform: [{ scale: circleScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.innerCircle,
              {
                width: ringSize,
                height: ringSize,
                borderRadius: ringSize / 2,
                transform: [{ scale: circleScale }],
              },
            ]}
          />
          <View style={styles.pipCenterOverlay}>
            <PipCharacter
              emotion="calm"
              pose="meditating"
              size={isCompactPhone ? 124 : 146}
              breathingPhase={isPaused ? undefined : phase}
              speechLayout="none"
              showAura="none"
              soundEnabled={soundEnabled}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.pauseBtn}
          onPress={() => setIsPaused((p) => !p)}
          activeOpacity={0.8}
        >
          <AppText size="sm" weight="extrabold" color="#0369A1">
            {isPaused ? '▶ අරඹමු' : '⏸ නවතමු'}
          </AppText>
        </TouchableOpacity>
      </View>
    </PipGameShell>
  );
}

const styles = StyleSheet.create({
  stageCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#BAE6FD',
    paddingVertical: 24,
    paddingHorizontal: 18,
    alignItems: 'center',
    gap: 16,
  },
  phasePill: {
    paddingHorizontal: 22,
    paddingVertical: 9,
    borderRadius: 999,
  },
  circleStage: {
    width: 250,
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerGlow: {
    position: 'absolute',
    width: 232,
    height: 232,
    borderRadius: 116,
    backgroundColor: '#BAE6FD',
  },
  innerCircle: {
    position: 'absolute',
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: '#E0F2FE',
    borderWidth: 5,
    borderColor: '#38BDF8',
  },
  pipCenterOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pauseBtn: {
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 18,
    backgroundColor: '#E0F2FE',
    borderWidth: 2,
    borderColor: '#BAE6FD',
  },
});

/**
 * nena-man · frontend/app/(child)/game-bubble.tsx
 * Module 4 · Game 2: බුබුළු පුපුරවමු (Bubble Pop)
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  LayoutChangeEvent,
} from 'react-native';
import AppText from '@/components/AppText';
import PipGameShell from '@/components/pip/PipGameShell';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { PIP_GAMES_BY_ID, type PipEmotion } from '@/services/pipInterventionEngine';
import { playGentleSound } from '@/services/pipAudio';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const FIELD_HEIGHT = 360;

const BUBBLE_COLORS = [
  { bg: '#BAE6FD', border: '#38BDF8' },
  { bg: '#FBCFE8', border: '#F472B6' },
  { bg: '#DDD6FE', border: '#A78BFA' },
  { bg: '#A7F3D0', border: '#34D399' },
  { bg: '#FDE68A', border: '#FBBF24' },
];

const PIP_REPLIES = [
  'හරිම ලස්සනයි!',
  'නියමයි! තව එකක්!',
  'සුපිරි! හෙමින් කරමු!',
  'හරිම විනෝදයි! 🫧',
];
const CELEBRATE_GOAL = 6;

interface FloatingBubbleConfig {
  id: number;
  xRatio: number;
  size: number;
  duration: number;
  delay: number;
  paletteIndex: number;
  emoji: string;
}

const INITIAL_BUBBLES: FloatingBubbleConfig[] = [
  { id: 1, xRatio: 0.14, size: 74, duration: 7600, delay: 0, paletteIndex: 0, emoji: '🫧' },
  { id: 2, xRatio: 0.38, size: 84, duration: 8400, delay: 900, paletteIndex: 1, emoji: '✨' },
  { id: 3, xRatio: 0.64, size: 72, duration: 7200, delay: 1800, paletteIndex: 2, emoji: '🌸' },
  { id: 4, xRatio: 0.82, size: 78, duration: 8800, delay: 2700, paletteIndex: 3, emoji: '🍃' },
  { id: 5, xRatio: 0.26, size: 68, duration: 8000, delay: 3600, paletteIndex: 4, emoji: '⭐' },
  { id: 6, xRatio: 0.52, size: 80, duration: 9200, delay: 4500, paletteIndex: 0, emoji: '🫧' },
  { id: 7, xRatio: 0.74, size: 70, duration: 7800, delay: 5400, paletteIndex: 1, emoji: '💖' },
];

function FloatingBubble({
  config,
  fieldWidth,
  soundEnabled,
  reduceMotion,
  onPop,
}: {
  config: FloatingBubbleConfig;
  fieldWidth: number;
  soundEnabled: boolean;
  reduceMotion: boolean;
  onPop: () => void;
}) {
  const palette = BUBBLE_COLORS[config.paletteIndex % BUBBLE_COLORS.length];
  const floatProgress = useRef(new Animated.Value(0)).current;
  const popScale = useRef(new Animated.Value(1)).current;
  const popOpacity = useRef(new Animated.Value(1)).current;
  const [justPopped, setJustPopped] = useState(false);
  const [xRatio, setXRatio] = useState(config.xRatio);
  const mountedRef = useRef(true);
  const cycleAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const respawnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const launchRiseCycle = useCallback(() => {
    if (!mountedRef.current) return;
    if (reduceMotion) {
      floatProgress.setValue(0.2 + ((config.id * 17) % 60) / 100);
      return;
    }

    cycleAnimRef.current?.stop();
    floatProgress.setValue(0);

    const anim = Animated.timing(floatProgress, {
      toValue: 1,
      duration: config.duration,
      easing: Easing.linear,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    cycleAnimRef.current = anim;

    anim.start(({ finished }) => {
      if (finished && mountedRef.current) {
        // Slightly shift horizontal lane on each loop so bubbles stay fresh all minute
        setXRatio(0.14 + Math.random() * 0.72);
        launchRiseCycle();
      }
    });
  }, [config.duration, config.id, floatProgress, reduceMotion]);

  useEffect(() => {
    mountedRef.current = true;
    if (reduceMotion) {
      launchRiseCycle();
    } else {
      delayTimerRef.current = setTimeout(() => {
        launchRiseCycle();
      }, config.delay);
    }

    return () => {
      mountedRef.current = false;
      if (delayTimerRef.current) clearTimeout(delayTimerRef.current);
      if (respawnTimerRef.current) clearTimeout(respawnTimerRef.current);
      cycleAnimRef.current?.stop();
    };
  }, [config.delay, launchRiseCycle, reduceMotion]);

  const handlePress = () => {
    if (justPopped) return;
    setJustPopped(true);
    cycleAnimRef.current?.stop();
    playGentleSound('pop', soundEnabled);
    onPop();

    Animated.parallel([
      Animated.timing(popScale, {
        toValue: 1.45,
        duration: 240,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(popOpacity, {
        toValue: 0,
        duration: 240,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(() => {
      respawnTimerRef.current = setTimeout(() => {
        if (!mountedRef.current) return;
        setXRatio(0.14 + Math.random() * 0.72);
        popScale.setValue(0.75);
        popOpacity.setValue(1);
        setJustPopped(false);
        launchRiseCycle();
        Animated.spring(popScale, {
          toValue: 1,
          friction: 6,
          useNativeDriver: USE_NATIVE_DRIVER,
        }).start();
      }, 450);
    });
  };

  const leftPx = Math.max(
    10,
    Math.min(fieldWidth - config.size - 10, xRatio * fieldWidth - config.size / 2)
  );

  const translateY = reduceMotion
    ? (config.id % 3) * 85 + 30
    : floatProgress.interpolate({
      inputRange: [0, 1],
      outputRange: [FIELD_HEIGHT - 10, -config.size - 10],
    });

  const swayX = reduceMotion
    ? 0
    : floatProgress.interpolate({
      inputRange: [0, 0.25, 0.5, 0.75, 1],
      outputRange: [0, 10, 0, -10, 0],
    });

  return (
    <Animated.View
      style={[
        styles.bubbleWrap,
        {
          left: leftPx,
          width: config.size,
          height: config.size,
          opacity: popOpacity,
          transform: [
            { translateY },
            { translateX: swayX },
            { scale: popScale },
          ],
        },
      ]}
    >
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.85}
        style={[
          styles.bubbleCircle,
          {
            width: config.size,
            height: config.size,
            borderRadius: config.size / 2,
            backgroundColor: palette.bg,
            borderColor: palette.border,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="බුබුළ"
      >
        <View style={styles.bubbleHighlight} />
        <AppText size="lg">{justPopped ? '✨' : config.emoji}</AppText>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function BubblePopScreen() {
  const { soundFeedback, reduceMotion } = useDyslexiaTheme();
  const [soundEnabled, setSoundEnabled] = useState(soundFeedback);
  const [poppedCount, setPoppedCount] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const [fieldWidth, setFieldWidth] = useState(320);
  const [pipMood, setPipMood] = useState<PipEmotion>('happy');
  const [pipSpeech, setPipSpeech] = useState('බුබුළු ස්පර්ශ කරන්න!');

  const handleFieldLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setFieldWidth(w);
  };

  const handlePop = () => {
    const next = poppedCount + 1;
    setPoppedCount(next);
    if (next % CELEBRATE_GOAL === 0) {
      playGentleSound('success', soundEnabled);
      setPipMood('celebrating');
      setPipSpeech('විශිෂ්ටයි! හරිම විනෝදයි!');
    } else {
      const reply = PIP_REPLIES[(next - 1) % PIP_REPLIES.length];
      setPipMood(next % 2 === 0 ? 'excited' : 'happy');
      setPipSpeech(reply);
    }
  };

  const handleReset = () => {
    setPoppedCount(0);
    setResetKey((k) => k + 1);
    setPipMood('happy');
    setPipSpeech('බුබුළු ස්පර්ශ කරන්න!');
  };

  return (
    <PipGameShell
      title="බුබුළු පුපුරවමු"
      accentColor="#DB2777"
      borderBottomColor="#BE185D"
      backgroundColor="#FDF2F8"
      pipExpression={pipMood}
      pipMessage={pipSpeech}
      pipReactionKey={poppedCount}
      progressLabel={`🫧 ${poppedCount}`}
      soundEnabled={soundEnabled}
      sessionDurationSec={PIP_GAMES_BY_ID.bubble.recommendedDurationSec}
      durationLabelSi={PIP_GAMES_BY_ID.bubble.durationLabelSi}
      onToggleSound={() => setSoundEnabled((s) => !s)}
      onReset={handleReset}
      readyButtonLabel="මම සූදානම් ✨"
    >
      <View style={[styles.canvas, ThemeShadow.sm]} onLayout={handleFieldLayout}>
        <View style={styles.cloudRow}>
          <AppText size="xl" style={{ opacity: 0.7 }}>
            ☁️
          </AppText>
          <AppText size="lg" style={{ opacity: 0.6 }}>
            ☁️
          </AppText>
        </View>

        {INITIAL_BUBBLES.map((b) => (
          <FloatingBubble
            key={`${resetKey}-${b.id}`}
            config={b}
            fieldWidth={fieldWidth}
            soundEnabled={soundEnabled}
            reduceMotion={reduceMotion}
            onPop={handlePop}
          />
        ))}

        <View style={styles.meadowFloor} />
      </View>
    </PipGameShell>
  );
}

const styles = StyleSheet.create({
  canvas: {
    width: '100%',
    height: FIELD_HEIGHT,
    backgroundColor: '#E0F2FE',
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#FBCFE8',
    overflow: 'hidden',
    position: 'relative',
  },
  cloudRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 26,
    paddingTop: 14,
  },
  bubbleWrap: {
    position: 'absolute',
    top: 0,
  },
  bubbleCircle: {
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.92,
  },
  bubbleHighlight: {
    position: 'absolute',
    top: 10,
    left: 12,
    width: 14,
    height: 8,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.75)',
    transform: [{ rotate: '-28deg' }],
  },
  meadowFloor: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 22,
    backgroundColor: '#BBF7D0',
    borderTopWidth: 2,
    borderTopColor: '#86EFAC',
  },
});

/**
 * nena-man · frontend/components/StarGame.tsx
 * Module 4 · Game 3: තරු සොයමු (Star Hunt — Selective Visual Attention)
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  LayoutChangeEvent,
  Platform,
} from 'react-native';
import Svg, { Polygon, Circle, Path } from 'react-native-svg';
import AppText from '@/components/AppText';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { playGentleSound } from '@/services/pipAudio';
import type { PipEmotion } from '@/services/pipInterventionEngine';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

interface StarNode {
  id: number;
  xRatio: number;
  yRatio: number;
  kind: 'target' | 'star' | 'cloud';
  size: number;
  tint: string;
}

const ROUND_STAR_COUNTS = [4, 5, 6, 8];

const SKY_SPARKLES: Array<{ left: string; top: string; size: number; opacity: number }> = [
  { left: '12%', top: '14%', size: 4, opacity: 0.55 },
  { left: '35%', top: '10%', size: 3, opacity: 0.45 },
  { left: '62%', top: '16%', size: 4, opacity: 0.5 },
  { left: '84%', top: '28%', size: 3, opacity: 0.5 },
  { left: '18%', top: '52%', size: 3, opacity: 0.4 },
  { left: '72%', top: '86%', size: 4, opacity: 0.45 },
  { left: '42%', top: '88%', size: 3, opacity: 0.4 },
];

function buildRoundStars(roundIndex: number): StarNode[] {
  const count = ROUND_STAR_COUNTS[Math.min(roundIndex, ROUND_STAR_COUNTS.length - 1)];
  const targetIdx = Math.floor(Math.random() * count);

  const slots: Array<[number, number]> = [
    [0.2, 0.24],
    [0.76, 0.24],
    [0.48, 0.44],
    [0.22, 0.72],
    [0.76, 0.68],
    [0.5, 0.78],
    [0.34, 0.34],
    [0.64, 0.52],
  ];

  const shuffled = [...slots].sort(() => Math.random() - 0.5);

  return Array.from({ length: count }, (_, idx) => {
    const [xRatio, yRatio] = shuffled[idx % shuffled.length];
    const isTarget = idx === targetIdx;
    const isCloud = !isTarget && roundIndex >= 2 && idx % 3 === 1;
    return {
      id: idx + 1,
      xRatio,
      yRatio,
      kind: isTarget ? 'target' : isCloud ? 'cloud' : 'star',
      size: isTarget ? 66 : 48,
      tint: isTarget ? '#FACC15' : '#93C5FD',
    };
  });
}

export interface StarGameProps {
  soundEnabled?: boolean;
  onPipReaction?: (event: {
    mood: PipEmotion;
    message: string;
    starsFound: number;
  }) => void;
  onComplete?: () => void;
}

export default function StarGame({
  soundEnabled = true,
  onPipReaction,
  onComplete,
}: StarGameProps) {
  const { reduceMotion } = useDyslexiaTheme();
  const [round, setRound] = useState(0);
  const [starsFound, setStarsFound] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [caughtSparkle, setCaughtSparkle] = useState<{ left: number; top: number } | null>(null);
  const [fieldWidth, setFieldWidth] = useState(320);

  const stars = useMemo(() => buildRoundStars(round), [round]);
  const twinkleAnim = useRef(new Animated.Value(1)).current;
  const hintPulse = useRef(new Animated.Value(1)).current;
  const sparkleScale = useRef(new Animated.Value(0.6)).current;
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(twinkleAnim, {
          toValue: 1.09,
          duration: 1400,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(twinkleAnim, {
          toValue: 0.96,
          duration: 1400,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, twinkleAnim]);

  useEffect(() => {
    setShowHint(false);
    const timer = setTimeout(() => {
      setShowHint(true);
    }, 6000);
    return () => clearTimeout(timer);
  }, [round]);

  useEffect(() => {
    if (!showHint || reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hintPulse, {
          toValue: 1.2,
          duration: 750,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(hintPulse, {
          toValue: 1,
          duration: 750,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [showHint, reduceMotion, hintPulse]);

  const handleFieldLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setFieldWidth(w);
  };

  const fieldHeight = 336;

  const getNodePos = (star: StarNode) => {
    const left = Math.max(
      14,
      Math.min(fieldWidth - star.size - 14, star.xRatio * fieldWidth - star.size / 2)
    );
    const top = Math.max(
      26,
      Math.min(fieldHeight - star.size - 20, star.yRatio * fieldHeight - star.size / 2)
    );
    return { left, top };
  };

  const handleTapStar = (star: StarNode) => {
    if (caughtSparkle) return;

    if (star.kind === 'target') {
      const nextFound = starsFound + 1;
      setStarsFound(nextFound);
      playGentleSound('star', soundEnabled);

      const pos = getNodePos(star);
      setCaughtSparkle(pos);
      sparkleScale.setValue(0.7);
      Animated.spring(sparkleScale, {
        toValue: 1.25,
        friction: 5,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();

      const winMsg =
        nextFound >= 3 ? 'විශිෂ්ටයි! හරිම විනෝදයි!' : 'නියමයි! තරුව හමුවුණා!';
      onPipReaction?.({
        mood: nextFound >= 3 ? 'celebrating' : 'excited',
        message: winMsg,
        starsFound: nextFound,
      });

      if (nextFound >= 5) {
        onComplete?.();
      }

      advanceTimerRef.current = setTimeout(() => {
        setCaughtSparkle(null);
        setRound((r) => r + 1);
      }, 360);
    } else {
      playGentleSound('chime', soundEnabled);
      setShowHint(true);
      onPipReaction?.({
        mood: 'encouraging',
        message: 'කමක් නෑ! එකට බලමු.',
        starsFound,
      });
    }
  };

  return (
    <View style={styles.container}>
      {/* Visual Target Bar: Miniature Shining Star + Sinhala Prompt + Hint */}
      <View style={[styles.promptRow, ThemeShadow.sm]}>
        <View style={styles.targetIconBadge}>
          <Svg width={24} height={24} viewBox="0 0 64 64">
            <Polygon
              points="32,8 39,23 55,25 43,36 46,52 32,44 18,52 21,36 9,25 25,23"
              fill="#FACC15"
              stroke="#D97706"
              strokeWidth="2.5"
            />
          </Svg>
        </View>
        <AppText size="md" weight="extrabold" color="#312E81" style={{ flex: 1 }}>
          දිලිසෙන තරුව සොයන්න
        </AppText>
        <TouchableOpacity
          style={styles.hintBtn}
          onPress={() => {
            playGentleSound('chime', soundEnabled);
            setShowHint(true);
            onPipReaction?.({
              mood: 'thinking',
              message: 'රන්වන් එළිය බලන්න!',
              starsFound,
            });
          }}
          activeOpacity={0.8}
        >
          <AppText size="xs" weight="extrabold" color="#4338CA">
            💡 ඉඟිය
          </AppText>
        </TouchableOpacity>
      </View>

      {/* Peaceful Starry Night Field */}
      <View
        style={[styles.nightSky, { height: fieldHeight }, ThemeShadow.sm]}
        onLayout={handleFieldLayout}
      >
        {/* Subtle background twinkle dots */}
        {SKY_SPARKLES.map((dot, idx) => (
          <View
            key={idx}
            style={[
              styles.bgSparkle,
              {
                left: dot.left as any,
                top: dot.top as any,
                width: dot.size,
                height: dot.size,
                borderRadius: dot.size / 2,
                opacity: dot.opacity,
              },
            ]}
          />
        ))}

        {/* Soft Crescent Moon */}
        <View style={styles.moonCorner}>
          <Svg width={36} height={36} viewBox="0 0 40 40">
            <Circle cx="20" cy="20" r="14" fill="#FDE68A" />
            <Circle cx="25" cy="17" r="12" fill="#312E81" />
          </Svg>
        </View>

        {stars.map((star) => {
          const { left, top } = getNodePos(star);

          return (
            <Animated.View
              key={`${round}-${star.id}`}
              style={[
                styles.starSlot,
                {
                  left,
                  top,
                  width: star.size,
                  height: star.size,
                  transform: [
                    {
                      scale:
                        star.kind === 'target'
                          ? showHint
                            ? hintPulse
                            : twinkleAnim
                          : 1,
                    },
                  ],
                },
              ]}
            >
              <TouchableOpacity
                onPress={() => handleTapStar(star)}
                activeOpacity={0.8}
                style={styles.starTouch}
                accessibilityRole="button"
                accessibilityLabel={star.kind === 'target' ? 'දිලිසෙන තරුව' : 'තරුව'}
              >
                {star.kind === 'cloud' ? (
                  <AppText size="xxl" style={{ opacity: 0.85 }}>
                    ☁️
                  </AppText>
                ) : (
                  <Svg width={star.size} height={star.size} viewBox="0 0 64 64">
                    {star.kind === 'target' && (
                      <>
                        <Circle
                          cx="32"
                          cy="32"
                          r="29"
                          fill="#FDE047"
                          opacity={showHint ? 0.48 : 0.24}
                        />
                        {showHint && (
                          <Circle
                            cx="32"
                            cy="32"
                            r="29"
                            stroke="#FEF08A"
                            strokeWidth="2.5"
                            fill="none"
                          />
                        )}
                      </>
                    )}
                    <Polygon
                      points="32,8 39,23 55,25 43,36 46,52 32,44 18,52 21,36 9,25 25,23"
                      fill={star.tint}
                      stroke={star.kind === 'target' ? '#FEF08A' : '#DBEAFE'}
                      strokeWidth={star.kind === 'target' ? 2.5 : 1.5}
                    />
                    {/* Cute smiling face on target star */}
                    {star.kind === 'target' && (
                      <>
                        <Circle cx="27" cy="30" r="2.2" fill="#431407" />
                        <Circle cx="37" cy="30" r="2.2" fill="#431407" />
                        <Path
                          d="M 27 36 Q 32 40 37 36"
                          stroke="#7C2D12"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </>
                    )}
                  </Svg>
                )}
              </TouchableOpacity>
            </Animated.View>
          );
        })}

        {/* Joyful Sparkle Burst on Catch */}
        {caughtSparkle && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.catchBurst,
              {
                left: caughtSparkle.left + 8,
                top: caughtSparkle.top + 8,
                transform: [{ scale: sparkleScale }],
              },
            ]}
          >
            <AppText size="xxl">✨</AppText>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 12,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 2,
    borderColor: '#DDD6FE',
    gap: 10,
  },
  targetIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hintBtn: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#C4B5FD',
  },
  nightSky: {
    width: '100%',
    backgroundColor: '#312E81',
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: '#A5B4FC',
    position: 'relative',
    overflow: 'hidden',
  },
  bgSparkle: {
    position: 'absolute',
    backgroundColor: '#FEF9C3',
  },
  moonCorner: {
    position: 'absolute',
    top: 14,
    right: 16,
    opacity: 0.9,
  },
  starSlot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  catchBurst: {
    position: 'absolute',
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

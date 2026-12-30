/**
 * nena-man · frontend/components/pip/PipCharacter.tsx
 * Module 4: Fully Animated, Multi-Layer Rigged Pip Fox Character
 *
 * Because the source reference image (assets/pip/pip-mascot.png) is a single
 * flattened 3D-rendered PNG, authentic facial expressions and independent limb
 * animations cannot be driven directly on that flat bitmap without distortion.
 *
 * This component implements a true layered 2D vector rig modeled faithfully
 * after Pip's reference appearance (orange fur, cream cheeks & inner ears,
 * dark-brown paws/ear-tips, spiky tuft, large cobalt-blue round glasses,
 * teal hoodie with drawstrings & pocket, yellow pencil, yellow chest star,
 * blue/orange backpack, and fluffy cream-tipped tail), with separate animated
 * anatomical layers for:
 *   - Tail (hip-pivoted sway/wag/droop)
 *   - Torso & Backpack (subtle or guided breathing chest expansion)
 *   - Left & Right Arms (shoulder-pivoted waving, cheering, resting, drooping)
 *   - Head (neck-pivoted natural tilt)
 *   - Left & Right Ears (ear-base-pivoted perk, twitch, and sad droop)
 *   - Eyebrows, Eyes (with natural periodic blinking & sideways gaze), Mouth
 *   - Blue Round Glasses & Speech Bubble with optional voice read-aloud
 *
 * Supports all 8 emotional states:
 *   happy | excited | sad | calm | thinking | sleeping | encouraging | celebrating
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  TouchableOpacity,
  Platform,
  ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Polygon,
  Rect,
  Line,
  G,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import type { PipEmotion } from '@/services/pipInterventionEngine';
import { speakPipInstruction } from '@/services/pipAudio';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const CANVAS_SIZE = 240;
const HALF = CANVAS_SIZE / 2;

export interface PipCharacterProps {
  /** Dynamic emotional state of Pip */
  emotion?: PipEmotion;
  /** Render size (square stage in px) */
  size?: number;
  /** Optional speech bubble text */
  speech?: string;
  /** Speech bubble placement */
  speechLayout?: 'right' | 'bottom' | 'none';
  /** Whether optional voice read-aloud & audio cues are active */
  soundEnabled?: boolean;
  /** Syncs Pip's chest breathing directly with Breathing with Pip */
  breathingPhase?: 'inhale' | 'exhale';
  /** Change to trigger an interactive gesture reaction (wave / ear perk) */
  reactionKey?: number | string;
  /** 'soft' shows a gentle borderless glow; 'none' blends directly into background */
  showAura?: 'soft' | 'none';
  /** Character posture ('standing' default, 'meditating' lotus pose, or 'searching' with magnifying glass) */
  pose?: 'standing' | 'meditating' | 'searching';
  onPress?: () => void;
  style?: ViewStyle;
}

const EMOTION_STYLES: Record<
  PipEmotion,
  {
    auraColor: string;
    ringColor: string;
    label: string;
    badgeEmoji: string;
  }
> = {
  happy: {
    auraColor: '#FEF3C7',
    ringColor: '#F59E0B',
    label: 'සතුටු පිප්',
    badgeEmoji: '😊',
  },
  excited: {
    auraColor: '#FCE7F3',
    ringColor: '#EC4899',
    label: 'ප්‍රීතිමත් පිප්',
    badgeEmoji: '🤩',
  },
  sad: {
    auraColor: '#E0E7FF',
    ringColor: '#6366F1',
    label: 'සංවේදී පිප්',
    badgeEmoji: '🥺',
  },
  calm: {
    auraColor: '#D1FAE5',
    ringColor: '#10B981',
    label: 'සන්සුන් පිප්',
    badgeEmoji: '😌',
  },
  thinking: {
    auraColor: '#DBEAFE',
    ringColor: '#3B82F6',
    label: 'සිතන පිප්',
    badgeEmoji: '🤔',
  },
  sleeping: {
    auraColor: '#EDE9FE',
    ringColor: '#8B5CF6',
    label: 'නිදන පිප්',
    badgeEmoji: '😴',
  },
  encouraging: {
    auraColor: '#FFEDD5',
    ringColor: '#F97316',
    label: 'දිරිගන්වන පිප්',
    badgeEmoji: '💛',
  },
  celebrating: {
    auraColor: '#FEF08A',
    ringColor: '#EAB308',
    label: 'සමරන පිප්',
    badgeEmoji: '🎉',
  },
};

/** Helper to rotate a 240x240 layer around an exact anatomical pivot (px, py). */
function pivotRotateTransform(
  px: number,
  py: number,
  rotate: Animated.AnimatedInterpolation<string | number>
) {
  const dx = px - HALF;
  const dy = py - HALF;
  return [
    { translateX: dx },
    { translateY: dy },
    { rotate: rotate as any },
    { translateX: -dx },
    { translateY: -dy },
  ];
}

export default function PipCharacter({
  emotion = 'happy',
  size = 140,
  speech,
  speechLayout = 'right',
  soundEnabled = true,
  breathingPhase,
  reactionKey,
  showAura = 'soft',
  pose = 'standing',
  onPress,
  style,
}: PipCharacterProps) {
  const { reduceMotion } = useDyslexiaTheme();
  const meta = EMOTION_STYLES[emotion] ?? EMOTION_STYLES.happy;

  // Periodic natural eye blink
  const [isBlinking, setIsBlinking] = useState(false);

  // Independent anatomical animation channels
  const breathScale = useRef(new Animated.Value(1)).current;
  const headTilt = useRef(new Animated.Value(0)).current;
  const earMotion = useRef(new Animated.Value(0)).current;
  const rightArmWave = useRef(new Animated.Value(0)).current;
  const leftArmGesture = useRef(new Animated.Value(0)).current;
  const tailSway = useRef(new Animated.Value(0)).current;
  const zzzFloat = useRef(new Animated.Value(0)).current;
  const gesturePulse = useRef(new Animated.Value(1)).current;

  // Natural automatic eye blinking every ~3.2s when Pip's eyes are open
  useEffect(() => {
    const eyesAlwaysClosed =
      emotion === 'calm' || emotion === 'sleeping' || emotion === 'celebrating';
    if (eyesAlwaysClosed || reduceMotion) {
      setIsBlinking(false);
      return;
    }

    let timeoutId: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setIsBlinking(true);
      timeoutId = setTimeout(() => {
        setIsBlinking(false);
      }, 150);
    }, 3200);

    return () => {
      clearInterval(interval);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [emotion, reduceMotion]);

  // Interactive gesture reaction (wave + subtle chest/ear perk, not vertical bouncing)
  useEffect(() => {
    if (reduceMotion || reactionKey === undefined) return;
    gesturePulse.setValue(0.96);
    Animated.sequence([
      Animated.timing(gesturePulse, {
        toValue: 1.04,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(gesturePulse, {
        toValue: 1,
        duration: 240,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  }, [reactionKey, emotion, reduceMotion, gesturePulse]);

  // Synced chest breathing animation when `breathingPhase` is explicitly provided
  useEffect(() => {
    if (!breathingPhase) return;
    if (reduceMotion) {
      breathScale.setValue(breathingPhase === 'inhale' ? 1.04 : 0.98);
      return;
    }
    Animated.timing(breathScale, {
      toValue: breathingPhase === 'inhale' ? 1.06 : 0.97,
      duration: breathingPhase === 'inhale' ? 3800 : 4000,
      easing: Easing.inOut(Easing.sin),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [breathingPhase, reduceMotion, breathScale]);

  // Emotion-driven continuous character animations (head, ears, arms, tail, breathing)
  useEffect(() => {
    if (reduceMotion) {
      headTilt.setValue(0);
      earMotion.setValue(0);
      rightArmWave.setValue(0);
      leftArmGesture.setValue(0);
      tailSway.setValue(0);
      if (!breathingPhase) breathScale.setValue(1);
      return;
    }

    const loops: Animated.CompositeAnimation[] = [];

    // 1. Subtle breathing (unless externally driven by breathingPhase)
    if (!breathingPhase) {
      const breathDur =
        emotion === 'sleeping' ? 2400 : emotion === 'calm' ? 2200 : 1700;
      const breathAmp = emotion === 'calm' || emotion === 'sleeping' ? 1.035 : 1.02;
      const bLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(breathScale, {
            toValue: breathAmp,
            duration: breathDur,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(breathScale, {
            toValue: 0.99,
            duration: breathDur,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ])
      );
      loops.push(bLoop);
    }

    // 2. Natural head tilt
    const tiltTarget =
      emotion === 'thinking'
        ? 1
        : emotion === 'sad'
        ? -0.75
        : emotion === 'celebrating' || emotion === 'excited'
        ? 0.55
        : 0.35;
    const tiltDur = emotion === 'thinking' ? 2000 : 1600;
    const hLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(headTilt, {
          toValue: tiltTarget,
          duration: tiltDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(headTilt, {
          toValue: emotion === 'thinking' ? 0.35 : -tiltTarget * 0.65,
          duration: tiltDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loops.push(hLoop);

    // 3. Gentle ear movement
    const earDur = emotion === 'excited' || emotion === 'celebrating' ? 900 : 1900;
    const eLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(earMotion, {
          toValue: 1,
          duration: earDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(earMotion, {
          toValue: 0,
          duration: earDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loops.push(eLoop);

    // 4. Right arm wave / gesture
    const waveSpeed =
      emotion === 'celebrating' || emotion === 'excited'
        ? 450
        : emotion === 'happy' || emotion === 'encouraging'
        ? 680
        : 1800;
    const rLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(rightArmWave, {
          toValue: 1,
          duration: waveSpeed,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(rightArmWave, {
          toValue: -1,
          duration: waveSpeed,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loops.push(rLoop);

    // 5. Left arm counter-gesture
    const lLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(leftArmGesture, {
          toValue: 1,
          duration: waveSpeed * 1.1,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(leftArmGesture, {
          toValue: 0,
          duration: waveSpeed * 1.1,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loops.push(lLoop);

    // 6. Tail sway / wag
    const tailDur =
      emotion === 'excited' || emotion === 'celebrating'
        ? 520
        : emotion === 'sad' || emotion === 'sleeping'
        ? 2400
        : 1100;
    const tLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(tailSway, {
          toValue: 1,
          duration: tailDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(tailSway, {
          toValue: -1,
          duration: tailDur,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loops.push(tLoop);

    // 7. Sleeping Zzz drift
    if (emotion === 'sleeping') {
      const zLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(zzzFloat, {
            toValue: 1,
            duration: 2100,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(zzzFloat, {
            toValue: 0,
            duration: 80,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ])
      );
      loops.push(zLoop);
    }

    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [
    emotion,
    reduceMotion,
    breathingPhase,
    breathScale,
    headTilt,
    earMotion,
    rightArmWave,
    leftArmGesture,
    tailSway,
    zzzFloat,
  ]);

  // Interpolated anatomical angles
  const headDeg = headTilt.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-7deg', '8deg'],
  });

  // Ears visibly droop down when sad, perk & twitch when happy/excited
  const leftEarDeg = earMotion.interpolate({
    inputRange: [0, 1],
    outputRange:
      emotion === 'sad'
        ? ['-24deg', '-20deg']
        : emotion === 'sleeping'
        ? ['-8deg', '-6deg']
        : emotion === 'thinking'
        ? ['-6deg', '2deg']
        : ['-3deg', '4deg'],
  });

  const rightEarDeg = earMotion.interpolate({
    inputRange: [0, 1],
    outputRange:
      emotion === 'sad'
        ? ['24deg', '20deg']
        : emotion === 'sleeping'
        ? ['8deg', '6deg']
        : emotion === 'thinking'
        ? ['2deg', '8deg']
        : ['3deg', '-4deg'],
  });

  // Right arm (viewer's left) raised & waving on happy/celebrating/encouraging, sweeping when searching
  const rightArmDeg = rightArmWave.interpolate({
    inputRange: [-1, 1],
    outputRange:
      pose === 'searching'
        ? ['-14deg', '10deg']
        : emotion === 'celebrating' || emotion === 'excited'
        ? ['-16deg', '18deg']
        : emotion === 'happy' || emotion === 'encouraging'
        ? ['-10deg', '14deg']
        : emotion === 'thinking'
        ? ['-36deg', '-30deg']
        : emotion === 'sad'
        ? ['-74deg', '-68deg']
        : ['-56deg', '-50deg'],
  });

  // Left arm (viewer's right) pumps up on celebrating/excited, rests comfortably otherwise
  const leftArmDeg = leftArmGesture.interpolate({
    inputRange: [0, 1],
    outputRange:
      emotion === 'celebrating' || emotion === 'excited'
        ? ['-88deg', '-110deg']
        : emotion === 'encouraging'
        ? ['-18deg', '-30deg']
        : emotion === 'sad'
        ? ['12deg', '16deg']
        : ['0deg', '-5deg'],
  });

  // Tail sways joyfully or droops low when sad
  const tailDeg = tailSway.interpolate({
    inputRange: [-1, 1],
    outputRange:
      emotion === 'excited' || emotion === 'celebrating'
        ? ['-14deg', '16deg']
        : emotion === 'sad'
        ? ['-22deg', '-16deg']
        : emotion === 'sleeping'
        ? ['-6deg', '-2deg']
        : ['-8deg', '9deg'],
  });

  const zzzTranslateY = zzzFloat.interpolate({
    inputRange: [0, 1],
    outputRange: [8, -18],
  });
  const zzzOpacity = zzzFloat.interpolate({
    inputRange: [0, 0.25, 0.85, 1],
    outputRange: [0.1, 1, 0.8, 0],
  });

  // Pupil sideways gaze for thinking, downward glance for sad
  const pupilDx = emotion === 'thinking' ? 4.2 : 0;
  const pupilDy = emotion === 'thinking' ? -2.2 : emotion === 'sad' ? 2.6 : 0;

  const scaleFactor = size / CANVAS_SIZE;

  const renderEyesAndBrows = () => {
    // 1. Sleeping / Calm closed eyes
    if (emotion === 'sleeping' || emotion === 'calm') {
      return (
        <G>
          {/* Relaxed Eyebrows */}
          <Path
            d="M 88 86 Q 99 83 110 86"
            stroke="#8C3408"
            strokeWidth={3.2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 134 86 Q 145 83 156 86"
            stroke="#8C3408"
            strokeWidth={3.2}
            strokeLinecap="round"
            fill="none"
          />
          {/* Gently Closed Eyelids */}
          <Path
            d={
              emotion === 'sleeping'
                ? 'M 88 103 Q 100 112 112 103'
                : 'M 88 105 Q 100 97 112 105'
            }
            stroke="#431407"
            strokeWidth={3.6}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={
              emotion === 'sleeping'
                ? 'M 132 103 Q 144 112 156 103'
                : 'M 132 105 Q 144 97 156 105'
            }
            stroke="#431407"
            strokeWidth={3.6}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      );
    }

    // 2. Celebrating joyful squinting eyes (^ ^)
    if (emotion === 'celebrating') {
      return (
        <G>
          {/* High Excited Eyebrows */}
          <Path
            d="M 86 80 Q 99 72 111 79"
            stroke="#7C2D12"
            strokeWidth={3.6}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 133 79 Q 145 72 158 80"
            stroke="#7C2D12"
            strokeWidth={3.6}
            strokeLinecap="round"
            fill="none"
          />
          {/* Joyful curved smiling eyes */}
          <Path
            d="M 88 106 Q 100 90 112 106"
            stroke="#431407"
            strokeWidth={4.2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 132 106 Q 144 90 156 106"
            stroke="#431407"
            strokeWidth={4.2}
            strokeLinecap="round"
            fill="none"
          />
        </G>
      );
    }

    // 3. Natural Blink Frame
    if (isBlinking) {
      return (
        <G>
          <Path
            d="M 88 103 L 112 103"
            stroke="#431407"
            strokeWidth={3.6}
            strokeLinecap="round"
          />
          <Path
            d="M 132 103 L 156 103"
            stroke="#431407"
            strokeWidth={3.6}
            strokeLinecap="round"
          />
        </G>
      );
    }

    // 4. Open Expressive Eyes (Happy, Excited, Sad, Thinking, Encouraging)
    const eyeRadius = emotion === 'excited' ? 12.2 : emotion === 'sad' ? 10.6 : 11.2;
    const irisRadius = emotion === 'excited' ? 8.6 : 7.8;

    return (
      <G>
        {/* Eyebrows per emotion */}
        {emotion === 'sad' && (
          <>
            <Path
              d="M 86 87 Q 99 84 111 79"
              stroke="#7C2D12"
              strokeWidth={3.6}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 133 79 Q 145 84 158 87"
              stroke="#7C2D12"
              strokeWidth={3.6}
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}
        {emotion === 'excited' && (
          <>
            <Path
              d="M 86 80 Q 99 72 112 79"
              stroke="#7C2D12"
              strokeWidth={3.6}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 132 79 Q 145 72 158 80"
              stroke="#7C2D12"
              strokeWidth={3.6}
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}
        {emotion === 'thinking' && (
          <>
            {/* Left brow normal, right brow raised curiously */}
            <Path
              d="M 88 85 Q 99 82 110 85"
              stroke="#7C2D12"
              strokeWidth={3.4}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 132 80 Q 145 72 157 79"
              stroke="#7C2D12"
              strokeWidth={3.6}
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}
        {(emotion === 'happy' || emotion === 'encouraging') && (
          <>
            <Path
              d="M 87 83 Q 99 77 111 82"
              stroke="#7C2D12"
              strokeWidth={3.4}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M 133 82 Q 145 77 157 83"
              stroke="#7C2D12"
              strokeWidth={3.4}
              strokeLinecap="round"
              fill="none"
            />
          </>
        )}

        {/* Sclera (White of Eyes) */}
        <Circle cx="100" cy="102" r={eyeRadius} fill="#FFFFFF" />
        <Circle cx="144" cy="102" r={eyeRadius} fill="#FFFFFF" />

        {/* Warm Brown Irises & Pupils (shift for thinking/sad) */}
        <Circle cx={100 + pupilDx} cy={102 + pupilDy} r={irisRadius} fill="#3B1A08" />
        <Circle cx={144 + pupilDx} cy={102 + pupilDy} r={irisRadius} fill="#3B1A08" />
        <Circle cx={100 + pupilDx} cy={102 + pupilDy} r={4.3} fill="#1C0B03" />
        <Circle cx={144 + pupilDx} cy={102 + pupilDy} r={4.3} fill="#1C0B03" />

        {/* Bright Eye Catchlights */}
        <Circle cx={96.5 + pupilDx} cy={98 + pupilDy} r={2.8} fill="#FFFFFF" />
        <Circle cx={140.5 + pupilDx} cy={98 + pupilDy} r={2.8} fill="#FFFFFF" />
        {emotion === 'excited' && (
          <>
            <Circle cx={103.5} cy={105.5} r={1.6} fill="#FEF08A" />
            <Circle cx={147.5} cy={105.5} r={1.6} fill="#FEF08A" />
          </>
        )}

        {/* Soft Sad Upper Eyelids + Glistening Tear Highlight */}
        {emotion === 'sad' && (
          <>
            <Path
              d="M 88 97 Q 100 92 112 94 L 112 88 L 88 88 Z"
              fill="#F26D16"
            />
            <Path
              d="M 132 94 Q 144 92 156 97 L 156 88 L 132 88 Z"
              fill="#F26D16"
            />
            <Circle cx="94" cy="109" r="2.2" fill="#93C5FD" />
            <Circle cx="150" cy="109" r="2.2" fill="#93C5FD" />
          </>
        )}

        {/* Happy / Encouraging Rosy Cheek Lift */}
        {(emotion === 'happy' || emotion === 'encouraging' || emotion === 'excited') && (
          <>
            <Ellipse cx="85" cy="115" rx="6.5" ry="3.5" fill="#FB7185" opacity="0.32" />
            <Ellipse cx="159" cy="115" rx="6.5" ry="3.5" fill="#FB7185" opacity="0.32" />
          </>
        )}
      </G>
    );
  };

  const renderMouth = () => {
    switch (emotion) {
      case 'happy':
      case 'encouraging':
        return (
          <G>
            {/* Open cheerful mouth with pink tongue */}
            <Path
              d="M 111 121 Q 122 124 133 121 Q 131 134 122 134 Q 113 134 111 121 Z"
              fill="#7F1D1D"
              stroke="#5C1308"
              strokeWidth="1.5"
            />
            <Ellipse cx="122" cy="130" rx="6" ry="3.2" fill="#FB7185" />
          </G>
        );
      case 'excited':
      case 'celebrating':
        return (
          <G>
            {/* Big joyful open smile */}
            <Path
              d="M 108 119 Q 122 123 136 119 Q 135 137 122 137 Q 109 137 108 119 Z"
              fill="#7F1D1D"
              stroke="#5C1308"
              strokeWidth="1.6"
            />
            <Ellipse cx="122" cy="132" rx="7.5" ry="4" fill="#FB7185" />
          </G>
        );
      case 'sad':
        return (
          <Path
            d="M 113 129 Q 122 121 131 129"
            stroke="#5C1308"
            strokeWidth="3"
            strokeLinecap="round"
            fill="none"
          />
        );
      case 'thinking':
        return (
          <Path
            d="M 116 125 Q 121 123 126 126 Q 129 127 131 125"
            stroke="#5C1308"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        );
      case 'calm':
        return (
          <Path
            d="M 113 123 Q 122 130 131 123"
            stroke="#5C1308"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
        );
      case 'sleeping':
        return (
          <Ellipse
            cx="122"
            cy="125"
            rx="4.2"
            ry="3"
            fill="#9A3412"
            opacity="0.7"
          />
        );
    }
  };

  const characterStage = (
    <View
      style={[
        styles.stageOuter,
        { width: size, height: size },
      ]}
      accessibilityLabel={`${meta.label}`}
    >
      {/* Soft borderless emotion glow behind Pip */}
      {showAura === 'soft' && (
        <View
          style={[
            styles.auraBackdrop,
            {
              width: size * 0.9,
              height: size * 0.9,
              borderRadius: (size * 0.9) / 2,
              backgroundColor: meta.auraColor,
            },
          ]}
        />
      )}

      {/* Scaled 240x240 Multi-Layer Rig */}
      <View
        style={{
          width: CANVAS_SIZE,
          height: CANVAS_SIZE,
          transform: [{ scale: scaleFactor }],
        }}
      >
        {/* LAYER 1: Fluffy Fox Tail (hip pivot at 88, 178) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: pivotRotateTransform(88, 178, tailDeg) },
          ]}
        >
          <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} viewBox="0 0 240 240">
            <Defs>
              <LinearGradient id="tailGrad" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#F97316" />
                <Stop offset="1" stopColor="#EA580C" />
              </LinearGradient>
            </Defs>
            <Path
              d="M 92 180 C 66 198, 22 186, 20 146 C 18 118, 42 108, 56 122 C 62 128, 60 148, 86 164 Z"
              fill="url(#tailGrad)"
            />
            {/* Cream tail tip */}
            <Path
              d="M 20 146 C 18 118, 42 108, 56 122 C 53 130, 44 134, 42 140 C 35 137, 29 144, 20 146 Z"
              fill="#FDEBD3"
            />
          </Svg>
        </Animated.View>

        {/* LAYER 2: Torso, Backpack, Legs, Teal Hoodie, Yellow Star, Pocket & Pencil (breathing chest) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [
                { scale: gesturePulse },
                { scaleY: breathScale },
                { scaleX: breathScale },
              ],
            },
          ]}
        >
          <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} viewBox="0 0 240 240">
            {/* Blue & Yellow Backpack peaking on left */}
            <Path
              d="M 78 144 C 66 148, 64 178, 78 186 L 96 184 L 94 144 Z"
              fill="#1E3A8A"
            />
            <Path
              d="M 73 158 C 69 164, 70 174, 76 178 L 82 176 C 78 170, 78 162, 82 158 Z"
              fill="#FACC15"
            />

            {/* Teal Hoodie Torso */}
            {pose === 'meditating' ? (
              <>
                {/* Soft Meditation Cushion / Lotus Glow Pad */}
                <Ellipse
                  cx="122"
                  cy="210"
                  rx="56"
                  ry="12"
                  fill="#BAE6FD"
                  opacity="0.75"
                />
                <Ellipse
                  cx="122"
                  cy="208"
                  rx="48"
                  ry="9"
                  fill="#E0F2FE"
                  stroke="#7DD3FC"
                  strokeWidth="2"
                />

                {/* Cross-Legged Sitting Legs & Tucked Paws */}
                <Path
                  d="M 94 178 C 72 182, 66 206, 92 210 L 120 208 C 122 198, 112 186, 94 178 Z"
                  fill="#F26D16"
                />
                <Path
                  d="M 150 178 C 172 182, 178 206, 152 210 L 124 208 C 122 198, 132 186, 150 178 Z"
                  fill="#EA580C"
                />
                {/* Tucked Brown Feet Paws */}
                <Ellipse cx="110" cy="207" rx="11" ry="6.5" fill="#7B2E0D" />
                <Ellipse cx="134" cy="207" rx="11" ry="6.5" fill="#7B2E0D" />

                {/* Seated Teal Hoodie Torso */}
                <Path
                  d="M 90 140 Q 122 132 154 140 L 158 184 Q 122 191 86 184 Z"
                  fill="#168B8C"
                />
                <Ellipse cx="122" cy="141" rx="22" ry="7" fill="#0F766E" />
                <Path d="M 93 140 L 98 182" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />
                <Path d="M 151 140 L 146 182" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />

                {/* White Hoodie Drawstrings */}
                <Line x1="115" y1="143" x2="114" y2="154" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
                <Line x1="129" y1="143" x2="130" y2="154" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />

                {/* Kangaroo Pocket */}
                <Path
                  d="M 99 166 Q 122 170 145 166 L 148 182 Q 122 187 96 182 Z"
                  fill="#0E7475"
                />
                {/* Yellow Pencil in Pocket */}
                <G transform="rotate(-14 106 167)">
                  <Rect x="103" y="156" width="5.5" height="16" rx="1.5" fill="#FACC15" />
                  <Polygon points="103,156 108.5,156 105.7,151" fill="#FDE68A" />
                  <Polygon points="104.8,153 106.7,153 105.7,151" fill="#334155" />
                </G>
                {/* Yellow Star Emblem */}
                <Polygon
                  points="122,147 125.6,154.2 133.5,155.3 127.8,160.8 129.1,168.7 122,165 114.9,168.7 116.2,160.8 110.5,155.3 118.4,154.2"
                  fill="#FACC15"
                  stroke="#F59E0B"
                  strokeWidth="1"
                />

                {/* Symmetrical Meditating Arms Resting Calmly on Knees */}
                {/* Left Side Arm */}
                <Path d="M 90 145 L 70 166 L 78 175 L 94 156 Z" fill="#168B8C" />
                <Path d="M 71 167 L 68 187 L 79 189 L 81 172 Z" fill="#F26D16" />
                <Ellipse cx="75" cy="191" rx="9" ry="7.5" fill="#7B2E0D" />
                <Circle cx="75" cy="186" r="3" fill="#FDE68A" opacity="0.55" />

                {/* Right Side Arm */}
                <Path d="M 154 145 L 174 166 L 166 175 L 150 156 Z" fill="#168B8C" />
                <Path d="M 173 167 L 176 187 L 165 189 L 163 172 Z" fill="#F26D16" />
                <Ellipse cx="169" cy="191" rx="9" ry="7.5" fill="#7B2E0D" />
                <Circle cx="169" cy="186" r="3" fill="#FDE68A" opacity="0.55" />
              </>
            ) : (
              <>
                {/* Legs & Dark Brown Paws */}
                <Rect x="98" y="182" width="17" height="32" rx="8" fill="#F26D16" />
                <Rect x="129" y="182" width="17" height="32" rx="8" fill="#F26D16" />
                <Ellipse cx="105" cy="214" rx="14" ry="8" fill="#7B2E0D" />
                <Ellipse cx="137" cy="214" rx="14" ry="8" fill="#7B2E0D" />

                {/* Teal Hoodie Torso */}
                <Path
                  d="M 90 140 Q 122 132 154 140 L 160 186 Q 122 194 84 186 Z"
                  fill="#168B8C"
                />
                {/* Hoodie Collar */}
                <Ellipse cx="122" cy="141" rx="22" ry="7" fill="#0F766E" />
                {/* Orange Backpack Straps */}
                <Path d="M 93 140 L 98 185" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />
                <Path d="M 151 140 L 146 185" stroke="#EA580C" strokeWidth="6" strokeLinecap="round" />

                {/* White Hoodie Drawstrings */}
                <Line x1="115" y1="143" x2="114" y2="154" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
                <Line x1="129" y1="143" x2="130" y2="154" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />

                {/* Kangaroo Pocket */}
                <Path
                  d="M 98 168 Q 122 172 146 168 L 149 185 Q 122 190 95 185 Z"
                  fill="#0E7475"
                />
                {/* Yellow Pencil in Pocket */}
                <G transform="rotate(-14 106 169)">
                  <Rect x="103" y="158" width="5.5" height="16" rx="1.5" fill="#FACC15" />
                  <Polygon points="103,158 108.5,158 105.7,153" fill="#FDE68A" />
                  <Polygon points="104.8,155 106.7,155 105.7,153" fill="#334155" />
                </G>

                {/* Yellow Star Emblem */}
                <Polygon
                  points="122,147 125.6,154.2 133.5,155.3 127.8,160.8 129.1,168.7 122,165 114.9,168.7 116.2,160.8 110.5,155.3 118.4,154.2"
                  fill="#FACC15"
                  stroke="#F59E0B"
                  strokeWidth="1"
                />
              </>
            )}
          </Svg>
        </Animated.View>

        {/* LAYER 3 & 4: Standing Animated Arms (hidden in meditating pose where arms rest calmly on knees) */}
        {pose !== 'meditating' && (
          <>
            {/* LAYER 3: Right Arm (viewer's left — shoulder pivot 92, 148) */}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { transform: pivotRotateTransform(92, 148, rightArmDeg) },
              ]}
            >
              <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} viewBox="0 0 240 240">
                {/* Teal sleeve */}
                <Path
                  d="M 94 146 L 72 130 L 66 140 L 89 156 Z"
                  fill="#168B8C"
                />
                {/* Orange forearm */}
                <Path
                  d="M 70 132 L 54 118 L 48 126 L 65 140 Z"
                  fill="#F26D16"
                />
                {/* Magnifying Glass held in paw when searching */}
                {pose === 'searching' && (
                  <G>
                    {/* Wooden handle */}
                    <Line
                      x1="50"
                      y1="118"
                      x2="38"
                      y2="98"
                      stroke="#92400E"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                    />
                    <Line
                      x1="49"
                      y1="117"
                      x2="38"
                      y2="98"
                      stroke="#D97706"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    {/* Lens rim & glass */}
                    <Circle
                      cx="30"
                      cy="81"
                      r="17"
                      fill="rgba(186, 230, 253, 0.55)"
                      stroke="#1D4ED8"
                      strokeWidth="4.5"
                    />
                    <Circle
                      cx="30"
                      cy="81"
                      r="14"
                      fill="none"
                      stroke="#93C5FD"
                      strokeWidth="1.5"
                    />
                    {/* Glossy glass shine */}
                    <Path
                      d="M 21 75 Q 25 69 32 70"
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </G>
                )}
                {/* Dark brown waving/holding paw */}
                <Ellipse cx="48" cy="119" rx="9.5" ry="8.5" fill="#7B2E0D" />
                <Circle cx="41" cy="114" r="3" fill="#7B2E0D" />
                <Circle cx="46" cy="110" r="3" fill="#7B2E0D" />
                <Circle cx="52" cy="111" r="3" fill="#7B2E0D" />
              </Svg>
            </Animated.View>

            {/* LAYER 4: Left Arm (viewer's right — shoulder pivot 152, 148) */}
            <Animated.View
              style={[
                StyleSheet.absoluteFill,
                { transform: pivotRotateTransform(152, 148, leftArmDeg) },
              ]}
            >
              <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} viewBox="0 0 240 240">
                {/* Teal sleeve */}
                <Path
                  d="M 150 144 L 168 160 L 158 168 L 144 154 Z"
                  fill="#168B8C"
                />
                {/* Orange forearm */}
                <Path
                  d="M 164 162 L 170 180 L 159 182 L 155 165 Z"
                  fill="#F26D16"
                />
                {/* Dark brown paw */}
                <Ellipse cx="164" cy="184" rx="8.5" ry="8" fill="#7B2E0D" />
              </Svg>
            </Animated.View>
          </>
        )}

        {/* LAYER 5: Head Assembly (neck pivot at 122, 136) */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { transform: pivotRotateTransform(122, 136, headDeg) },
          ]}
        >
          {/* 5A: Left Ear (ear-base pivot 82, 68) */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { transform: pivotRotateTransform(82, 68, leftEarDeg) },
            ]}
          >
            <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} viewBox="0 0 240 240">
              <Path
                d="M 70 84 Q 56 32 70 24 Q 90 32 104 62 Z"
                fill="#7B2E0D"
              />
              <Path
                d="M 72 78 Q 63 40 72 32 Q 87 40 97 62 Z"
                fill="#FDEBD3"
              />
            </Svg>
          </Animated.View>

          {/* 5B: Right Ear (ear-base pivot 162, 68) */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              { transform: pivotRotateTransform(162, 68, rightEarDeg) },
            ]}
          >
            <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} viewBox="0 0 240 240">
              <Path
                d="M 174 84 Q 188 32 174 24 Q 154 32 140 62 Z"
                fill="#7B2E0D"
              />
              <Path
                d="M 172 78 Q 181 40 172 32 Q 157 40 147 62 Z"
                fill="#FDEBD3"
              />
            </Svg>
          </Animated.View>

          {/* 5C: Head Base, Cheek Fur, Eyes, Brows, Nose, Mouth & Signature Blue Glasses */}
          <Svg width={CANVAS_SIZE} height={CANVAS_SIZE} viewBox="0 0 240 240">
            <Defs>
              <LinearGradient id="headFur" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FB8524" />
                <Stop offset="1" stopColor="#EA580C" />
              </LinearGradient>
            </Defs>

            {/* Cute spiky orange head tuft */}
            <Path
              d="M 114 48 Q 112 30 124 36 Q 130 28 134 40 Q 142 36 138 50 Z"
              fill="#F97316"
            />

            {/* Main Fox Head */}
            <Path
              d="M 62 96 C 60 62, 88 46, 122 46 C 156 46, 184 62, 182 96 C 186 106, 178 128, 154 136 C 138 141, 106 141, 90 136 C 66 128, 58 106, 62 96 Z"
              fill="url(#headFur)"
            />

            {/* Cream Fox Cheeks & Muzzle */}
            <Path
              d="M 66 102 C 74 96, 94 102, 106 110 Q 122 104 138 110 C 150 102, 170 96, 178 102 C 174 126, 150 139, 122 139 C 94 139, 70 126, 66 102 Z"
              fill="#FDEBD3"
            />

            {/* Expressive Eyes & Eyebrows */}
            {renderEyesAndBrows()}

            {/* Nose */}
            <Ellipse cx="122" cy="114" rx="6.5" ry="4.5" fill="#431407" />
            <Ellipse cx="120" cy="112.5" rx="2.2" ry="1.2" fill="#9A3412" />

            {/* Expressive Mouth */}
            {renderMouth()}

            {/* Signature Large Blue Round Glasses */}
            <Circle
              cx="99"
              cy="102"
              r="20.5"
              stroke="#1D5CD6"
              strokeWidth="4.8"
              fill="rgba(255,255,255,0.08)"
            />
            <Circle
              cx="145"
              cy="102"
              r="20.5"
              stroke="#1D5CD6"
              strokeWidth="4.8"
              fill="rgba(255,255,255,0.08)"
            />
            {/* Nose Bridge & Side Arms */}
            <Path
              d="M 119 101 Q 122 98 125 101"
              stroke="#1D5CD6"
              strokeWidth="4.5"
              strokeLinecap="round"
              fill="none"
            />
            <Line x1="78" y1="98" x2="66" y2="95" stroke="#1D5CD6" strokeWidth="4" strokeLinecap="round" />
            <Line x1="166" y1="98" x2="178" y2="95" stroke="#1D5CD6" strokeWidth="4" strokeLinecap="round" />
          </Svg>
        </Animated.View>
      </View>

      {/* Mood Effects (Sleeping Zzz / Celebrating Sparkles / Thinking Bubble) */}
      {emotion === 'sleeping' && (
        <Animated.View
          style={[
            styles.floatingMoodTag,
            {
              opacity: zzzOpacity,
              transform: [{ translateY: zzzTranslateY }],
            },
          ]}
        >
          <AppText size="sm" weight="extrabold" color="#5B21B6">
            Zzz
          </AppText>
        </Animated.View>
      )}

      {(emotion === 'celebrating' || emotion === 'excited') && (
        <View style={styles.floatingMoodTag}>
          <AppText size="sm">✨🎉</AppText>
        </View>
      )}

      {(emotion === 'thinking' || pose === 'searching') && (
        <View style={styles.floatingMoodTag}>
          <AppText size="sm">{pose === 'searching' ? '🔎' : '💭'}</AppText>
        </View>
      )}
    </View>
  );

  const speechBubble = speech && speechLayout !== 'none' && (
    <View
      style={[
        styles.speechBubble,
        speechLayout === 'bottom' ? styles.speechBubbleBottom : styles.speechBubbleRight,
        ThemeShadow.sm,
      ]}
    >
      <View style={styles.speechRow}>
        <AppText size="sm" weight="bold" color="#1E293B" style={styles.speechText}>
          {speech}
        </AppText>
        <TouchableOpacity
          onPress={() => speakPipInstruction(speech, soundEnabled)}
          style={styles.speakBtn}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="අසන්න"
        >
          <MaterialCommunityIcons name="volume-high" size={18} color="#0284C7" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View
      style={[
        styles.wrapper,
        speechLayout === 'bottom' ? styles.wrapperColumn : styles.wrapperRow,
        style,
      ]}
    >
      {onPress ? (
        <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
          {characterStage}
        </TouchableOpacity>
      ) : (
        characterStage
      )}
      {speechBubble}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  wrapperRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  wrapperColumn: {
    flexDirection: 'column',
    gap: 10,
  },
  stageOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  auraBackdrop: {
    position: 'absolute',
    opacity: 0.6,
  },
  floatingMoodTag: {
    position: 'absolute',
    top: 2,
    right: 4,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  speechBubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#BAE6FD',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  speechBubbleRight: {
    flex: 1,
    minWidth: 190,
    maxWidth: 380,
  },
  speechBubbleBottom: {
    width: '100%',
    maxWidth: 420,
  },
  speechRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  speechText: {
    flex: 1,
    lineHeight: 22,
  },
  speakBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

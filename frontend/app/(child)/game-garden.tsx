/**
 * nena-man · frontend/app/(child)/game-garden.tsx
 * Module 4 · Game 4: පිප්ගේ මැජික් උයන (Pip's Magic Garden)
 *
 * Dual-purpose Dyslexia-Friendly 2027 Soft-Clay Bento Game:
 *   1. Pattern Magic Mode (`pattern` - default for play/exploration):
 *      - Visual pattern-completion challenges (e.g., 🌱 → 🌿 → 🌱 → ?)
 *      - 3–4 large 3D-cartoon SVG illustrated choices (zero text clutter)
 *      - Correct pick animates the garden sprout growing into a blooming flower,
 *        makes Pip smile, blink, perk his ears & celebrate ("නියමයි!"), and advances
 *        towards a full blooming rainbow garden celebration.
 *      - Gentle wrong-try nudge (no harsh buzz/red X), optional visual Hint (💡 ඉඟිය),
 *        and repeat-instruction speaker button.
 *   2. Gentle Calm Explore Mode (`explore` - prioritized on `Overwhelmed` state):
 *      - Zero task pressure: removes pattern questions completely when launched
 *        for an Overwhelmed intervention, letting the child freely tap clouds,
 *        sun, butterfly, and 4 flowers while Pip relaxes under the shady tree.
 *      - Pattern Magic remains gently accessible via an optional mode pill.
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Rect,
  Line,
  Polygon,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import AppText from '@/components/AppText';
import PipGameShell from '@/components/pip/PipGameShell';
import PipCharacter from '@/components/pip/PipCharacter';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { PIP_GAMES_BY_ID, type PipEmotion } from '@/services/pipInterventionEngine';
import { playGentleSound, speakPipInstruction } from '@/services/pipAudio';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

type GardenMode = 'pattern' | 'explore';

type GardenTokenId =
  | 'sprout'
  | 'leaf'
  | 'pinkFlower'
  | 'sunFlower'
  | 'butterfly'
  | 'mushroom'
  | 'berry';

interface PatternRound {
  id: number;
  sequence: GardenTokenId[];
  answer: GardenTokenId;
  choices: GardenTokenId[];
  hintMatchIndex: number;
  bloomPetalColor: string;
  bloomCenterColor: string;
}

const PATTERN_ROUNDS: PatternRound[] = [
  {
    id: 1,
    sequence: ['sprout', 'leaf', 'sprout'],
    answer: 'leaf',
    choices: ['leaf', 'pinkFlower', 'mushroom'],
    hintMatchIndex: 1,
    bloomPetalColor: '#F472B6',
    bloomCenterColor: '#FEF08A',
  },
  {
    id: 2,
    sequence: ['pinkFlower', 'butterfly', 'pinkFlower'],
    answer: 'butterfly',
    choices: ['sprout', 'butterfly', 'sunFlower'],
    hintMatchIndex: 1,
    bloomPetalColor: '#FBBF24',
    bloomCenterColor: '#92400E',
  },
  {
    id: 3,
    sequence: ['sunFlower', 'leaf', 'sunFlower'],
    answer: 'leaf',
    choices: ['mushroom', 'leaf', 'butterfly', 'pinkFlower'],
    hintMatchIndex: 1,
    bloomPetalColor: '#A78BFA',
    bloomCenterColor: '#FEF08A',
  },
  {
    id: 4,
    sequence: ['sprout', 'butterfly', 'pinkFlower', 'sprout'],
    answer: 'butterfly',
    choices: ['leaf', 'butterfly', 'mushroom', 'sunFlower'],
    hintMatchIndex: 1,
    bloomPetalColor: '#38BDF8',
    bloomCenterColor: '#FEF08A',
  },
  {
    id: 5,
    sequence: ['mushroom', 'berry', 'sunFlower', 'mushroom'],
    answer: 'berry',
    choices: ['berry', 'leaf', 'butterfly', 'pinkFlower'],
    hintMatchIndex: 1,
    bloomPetalColor: '#FB7185',
    bloomCenterColor: '#FDE047',
  },
  {
    id: 6,
    sequence: ['butterfly', 'sunFlower', 'butterfly'],
    answer: 'sunFlower',
    choices: ['sprout', 'sunFlower', 'berry'],
    hintMatchIndex: 1,
    bloomPetalColor: '#34D399',
    bloomCenterColor: '#FEF08A',
  },
  {
    id: 7,
    sequence: ['berry', 'pinkFlower', 'berry'],
    answer: 'pinkFlower',
    choices: ['mushroom', 'leaf', 'pinkFlower', 'sprout'],
    hintMatchIndex: 1,
    bloomPetalColor: '#F472B6',
    bloomCenterColor: '#FEF08A',
  },
  {
    id: 8,
    sequence: ['leaf', 'mushroom', 'sprout', 'leaf'],
    answer: 'mushroom',
    choices: ['mushroom', 'berry', 'butterfly', 'sunFlower'],
    hintMatchIndex: 1,
    bloomPetalColor: '#FBBF24',
    bloomCenterColor: '#92400E',
  },
  {
    id: 9,
    sequence: ['sprout', 'sunFlower', 'sprout'],
    answer: 'sunFlower',
    choices: ['leaf', 'sunFlower', 'pinkFlower'],
    hintMatchIndex: 1,
    bloomPetalColor: '#A78BFA',
    bloomCenterColor: '#FEF08A',
  },
  {
    id: 10,
    sequence: ['pinkFlower', 'berry', 'butterfly', 'pinkFlower'],
    answer: 'berry',
    choices: ['sprout', 'mushroom', 'berry', 'leaf'],
    hintMatchIndex: 1,
    bloomPetalColor: '#38BDF8',
    bloomCenterColor: '#FEF08A',
  },
];

interface ExploreFlower {
  id: number;
  nameSi: string;
  petalColor: string;
  centerColor: string;
  cardBg: string;
  borderColor: string;
  bloomed: boolean;
}

const INITIAL_EXPLORE_FLOWERS: ExploreFlower[] = [
  {
    id: 1,
    nameSi: 'රෝස මල',
    petalColor: '#F472B6',
    centerColor: '#FACC15',
    cardBg: '#FDF2F8',
    borderColor: '#FBCFE8',
    bloomed: false,
  },
  {
    id: 2,
    nameSi: 'හිරු මල',
    petalColor: '#FBBF24',
    centerColor: '#92400E',
    cardBg: '#FFFBEB',
    borderColor: '#FDE68A',
    bloomed: false,
  },
  {
    id: 3,
    nameSi: 'දම් මල',
    petalColor: '#A78BFA',
    centerColor: '#FEF08A',
    cardBg: '#F5F3FF',
    borderColor: '#DDD6FE',
    bloomed: false,
  },
  {
    id: 4,
    nameSi: 'නිල් මල',
    petalColor: '#38BDF8',
    centerColor: '#FEF08A',
    cardBg: '#F0F9FF',
    borderColor: '#BAE6FD',
    bloomed: false,
  },
];

const PRAISE_PHRASES_SI = [
  'නියමයි! 🌸',
  'හරිම ලස්සනයි! ✨',
  'සුපිරි! 🌿',
  'විශිෂ්ටයි! 🦋',
];

/**
 * 3D-Shaded Cartoon Garden Token SVG (No raw OS emojis for cross-device consistency)
 */
function GardenTokenSvg({
  token,
  size = 44,
}: {
  token: GardenTokenId;
  size?: number;
}) {
  switch (token) {
    case 'sprout':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 56">
          <Ellipse cx="28" cy="47" rx="16" ry="5" fill="#92400E" opacity="0.28" />
          <Ellipse cx="28" cy="45" rx="13" ry="4" fill="#B45309" />
          <Path
            d="M 28 44 Q 27 32 28 22"
            stroke="#15803D"
            strokeWidth="4.2"
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M 28 26 C 18 14, 8 18, 12 27 C 16 33, 25 30, 28 26 Z"
            fill="#4ADE80"
            stroke="#16A34A"
            strokeWidth="1.6"
          />
          <Path
            d="M 28 24 C 37 12, 47 16, 44 25 C 40 31, 31 28, 28 24 Z"
            fill="#22C55E"
            stroke="#15803D"
            strokeWidth="1.6"
          />
          <Ellipse cx="18" cy="21" rx="3.2" ry="1.5" fill="#BBF7D0" transform="rotate(-20 18 21)" />
        </Svg>
      );

    case 'leaf':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 56">
          <Path
            d="M 12 46 Q 28 30 44 12"
            stroke="#15803D"
            strokeWidth="3.6"
            strokeLinecap="round"
            fill="none"
          />
          <Ellipse cx="22" cy="34" rx="8" ry="4.5" fill="#22C55E" transform="rotate(-55 22 34)" />
          <Ellipse cx="32" cy="34" rx="8" ry="4.5" fill="#4ADE80" transform="rotate(15 32 34)" />
          <Ellipse cx="29" cy="22" rx="8" ry="4.5" fill="#4ADE80" transform="rotate(-60 29 22)" />
          <Ellipse cx="38" cy="23" rx="7.5" ry="4" fill="#22C55E" transform="rotate(12 38 23)" />
          <Circle cx="43" cy="13" r="5" fill="#86EFAC" />
        </Svg>
      );

    case 'pinkFlower':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 56">
          <Path d="M 28 48 L 28 28" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
          <Ellipse cx="21" cy="40" rx="6" ry="3.2" fill="#4ADE80" transform="rotate(-25 21 40)" />
          <Circle cx="28" cy="13" r="8" fill="#F472B6" />
          <Circle cx="38" cy="21" r="8" fill="#FB7185" />
          <Circle cx="34" cy="32" r="8" fill="#F472B6" />
          <Circle cx="22" cy="32" r="8" fill="#FB7185" />
          <Circle cx="18" cy="21" r="8" fill="#F472B6" />
          <Circle cx="28" cy="23" r="7.5" fill="#FDE047" />
          <Circle cx="25.5" cy="21.5" r="1.2" fill="#713F12" />
          <Circle cx="30.5" cy="21.5" r="1.2" fill="#713F12" />
          <Path d="M 25.5 24.8 Q 28 27 30.5 24.8" stroke="#713F12" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        </Svg>
      );

    case 'sunFlower':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 56">
          <Path d="M 28 49 L 28 29" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
          <Ellipse cx="34" cy="41" rx="6" ry="3.2" fill="#22C55E" transform="rotate(24 34 41)" />
          <Circle cx="28" cy="11" r="6" fill="#FACC15" />
          <Circle cx="38" cy="15" r="6" fill="#FBBF24" />
          <Circle cx="41" cy="24" r="6" fill="#FACC15" />
          <Circle cx="37" cy="33" r="6" fill="#FBBF24" />
          <Circle cx="28" cy="36" r="6" fill="#FACC15" />
          <Circle cx="19" cy="33" r="6" fill="#FBBF24" />
          <Circle cx="15" cy="24" r="6" fill="#FACC15" />
          <Circle cx="18" cy="15" r="6" fill="#FBBF24" />
          <Circle cx="28" cy="24" r="9.5" fill="#92400E" />
          <Circle cx="25" cy="22.5" r="1.3" fill="#FEF08A" />
          <Circle cx="31" cy="22.5" r="1.3" fill="#FEF08A" />
          <Path d="M 25 26 Q 28 28.5 31 26" stroke="#FEF08A" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </Svg>
      );

    case 'butterfly':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 56">
          <Ellipse cx="17" cy="21" rx="12" ry="9.5" fill="#A78BFA" transform="rotate(-18 17 21)" />
          <Ellipse cx="39" cy="21" rx="12" ry="9.5" fill="#A78BFA" transform="rotate(18 39 21)" />
          <Ellipse cx="19" cy="35" rx="9" ry="7" fill="#F472B6" transform="rotate(15 19 35)" />
          <Ellipse cx="37" cy="35" rx="9" ry="7" fill="#F472B6" transform="rotate(-15 37 35)" />
          <Circle cx="15" cy="19" r="3.4" fill="#FEF08A" />
          <Circle cx="41" cy="19" r="3.4" fill="#FEF08A" />
          <Rect x="25.5" y="14" width="5" height="26" rx="2.5" fill="#431407" />
          <Path d="M 27 15 Q 22 7 18 9" stroke="#431407" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          <Path d="M 29 15 Q 34 7 38 9" stroke="#431407" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </Svg>
      );

    case 'mushroom':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 56">
          <Ellipse cx="28" cy="46" rx="14" ry="4" fill="#86EFAC" opacity="0.65" />
          <Rect x="21" y="27" width="14" height="19" rx="6" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="1.5" />
          <Path d="M 10 29 C 10 11, 46 11, 46 29 Z" fill="#FB7185" />
          <Circle cx="20" cy="21" r="3.5" fill="#FFFBEB" />
          <Circle cx="34" cy="19" r="3" fill="#FFFBEB" />
          <Circle cx="28" cy="25" r="2.6" fill="#FFFBEB" />
        </Svg>
      );

    case 'berry':
      return (
        <Svg width={size} height={size} viewBox="0 0 56 56">
          <Path
            d="M 14 21 C 14 14, 42 14, 42 21 C 42 36, 33 47, 28 47 C 23 47, 14 36, 14 21 Z"
            fill="#F43F5E"
          />
          <Path d="M 20 17 L 28 11 L 36 17 L 31 19 L 28 15 L 25 19 Z" fill="#22C55E" />
          <Circle cx="22" cy="25" r="1.4" fill="#FEF08A" />
          <Circle cx="33" cy="25" r="1.4" fill="#FEF08A" />
          <Circle cx="28" cy="31" r="1.4" fill="#FEF08A" />
          <Circle cx="23" cy="36" r="1.4" fill="#FEF08A" />
          <Circle cx="33" cy="36" r="1.4" fill="#FEF08A" />
        </Svg>
      );
  }
}

function ExploreFlowerSvg({
  bloomed,
  petalColor,
  centerColor,
}: {
  bloomed: boolean;
  petalColor: string;
  centerColor: string;
}) {
  return (
    <Svg width={44} height={44} viewBox="0 0 48 48">
      <Ellipse cx="24" cy="43" rx="13" ry="3.5" fill="#A16207" opacity="0.3" />
      <Path
        d="M 24 42 Q 23 32 24 22"
        stroke="#16A34A"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      <Ellipse cx="18" cy="34" rx="5.5" ry="3" fill="#4ADE80" transform="rotate(-25 18 34)" />
      <Ellipse cx="30" cy="32" rx="5.5" ry="3" fill="#22C55E" transform="rotate(25 30 32)" />
      {bloomed ? (
        <>
          <Circle cx="24" cy="12" r="5.5" fill={petalColor} />
          <Circle cx="31" cy="17" r="5.5" fill={petalColor} />
          <Circle cx="28" cy="25" r="5.5" fill={petalColor} />
          <Circle cx="20" cy="25" r="5.5" fill={petalColor} />
          <Circle cx="17" cy="17" r="5.5" fill={petalColor} />
          <Circle cx="24" cy="19" r="5" fill={centerColor} />
        </>
      ) : (
        <Path
          d="M 24 14 C 19 18, 19 24, 24 25 C 29 24, 29 18, 24 14 Z"
          fill="#86EFAC"
          stroke="#16A34A"
          strokeWidth="1.6"
        />
      )}
    </Svg>
  );
}

function CustomButterflySvg() {
  return (
    <Svg width={42} height={34} viewBox="0 0 48 40">
      <Ellipse cx="15" cy="15" rx="10" ry="8" fill="#C084FC" transform="rotate(-18 15 15)" />
      <Ellipse cx="33" cy="15" rx="10" ry="8" fill="#C084FC" transform="rotate(18 33 15)" />
      <Ellipse cx="17" cy="26" rx="7.5" ry="6" fill="#F472B6" transform="rotate(14 17 26)" />
      <Ellipse cx="31" cy="26" rx="7.5" ry="6" fill="#F472B6" transform="rotate(-14 31 26)" />
      <Circle cx="14" cy="14" r="2.8" fill="#FEF08A" />
      <Circle cx="34" cy="14" r="2.8" fill="#FEF08A" />
      <Rect x="22" y="10" width="4" height="20" rx="2" fill="#431407" />
      <Path d="M 23 11 Q 19 5 16 6" stroke="#431407" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <Path d="M 25 11 Q 29 5 32 6" stroke="#431407" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

function CustomBirdSvg({
  bodyColor = '#38BDF8',
  wingColor = '#BAE6FD',
  flip = false,
  size = 36,
}: {
  bodyColor?: string;
  wingColor?: string;
  flip?: boolean;
  size?: number;
}) {
  return (
    <Svg
      width={size}
      height={Math.round(size * 0.84)}
      viewBox="0 0 48 40"
      style={flip ? { transform: [{ scaleX: -1 }] } : undefined}
    >
      {/* Tail feathers */}
      <Path d="M 8 20 L 2 14 L 5 22 L 1 25 L 10 24 Z" fill={bodyColor} />
      {/* Plump round bird body */}
      <Ellipse cx="23" cy="22" rx="13" ry="10.5" fill={bodyColor} />
      {/* Soft cream belly */}
      <Ellipse cx="25" cy="25" rx="8" ry="6" fill="#FFFDF7" opacity="0.7" />
      {/* Raised cheerful wing */}
      <Ellipse cx="20" cy="20" rx="7.5" ry="5" fill={wingColor} transform="rotate(-14 20 20)" />
      {/* Head + eye + sunny beak */}
      <Circle cx="32" cy="16" r="8" fill={bodyColor} />
      <Circle cx="34.5" cy="14.5" r="2" fill="#FFFFFF" />
      <Circle cx="35" cy="14.5" r="1.2" fill="#0F172A" />
      <Polygon points="39,14 46,16.5 39,19" fill="#FACC15" />
      {/* Tiny feet */}
      <Line x1="21" y1="32" x2="20" y2="37" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
      <Line x1="26" y1="32" x2="26" y2="37" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
    </Svg>
  );
}

function CustomPuppySvg({ size = 62 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72">
      {/* Ground shadow */}
      <Ellipse cx="36" cy="66" rx="22" ry="4.5" fill="#15803D" opacity="0.22" />
      {/* Wagging fluffy tail */}
      <Path
        d="M 50 52 Q 63 44 60 35"
        stroke="#D97706"
        strokeWidth="6.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Sitting caramel body */}
      <Ellipse cx="36" cy="51" rx="16" ry="14" fill="#F59E0B" />
      <Ellipse cx="36" cy="53" rx="10" ry="10" fill="#FEF3C7" />
      {/* Cute teal collar with sunny tag */}
      <Rect x="25" y="38" width="22" height="5" rx="2.5" fill="#14B8A6" />
      <Circle cx="36" cy="44" r="3" fill="#FACC15" />
      {/* Front paws */}
      <Ellipse cx="27" cy="63" rx="5.5" ry="3.8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
      <Ellipse cx="45" cy="63" rx="5.5" ry="3.8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.2" />
      {/* Floppy chocolate ears */}
      <Ellipse cx="18" cy="26" rx="6.5" ry="11.5" fill="#92400E" transform="rotate(14 18 26)" />
      <Ellipse cx="54" cy="26" rx="6.5" ry="11.5" fill="#92400E" transform="rotate(-14 54 26)" />
      {/* Puppy head */}
      <Circle cx="36" cy="24" r="15.5" fill="#FBBF24" />
      {/* Cream snout */}
      <Ellipse cx="36" cy="28.5" rx="9" ry="7" fill="#FEF3C7" />
      {/* Bright friendly eyes */}
      <Circle cx="30" cy="21" r="2.6" fill="#1E293B" />
      <Circle cx="42" cy="21" r="2.6" fill="#1E293B" />
      <Circle cx="30.8" cy="20.2" r="0.9" fill="#FFFFFF" />
      <Circle cx="42.8" cy="20.2" r="0.9" fill="#FFFFFF" />
      {/* Shiny nose & happy tongue smile */}
      <Ellipse cx="36" cy="26.5" rx="3.4" ry="2.4" fill="#431407" />
      <Path d="M 32.5 30 Q 36 33 39.5 30" stroke="#431407" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      <Ellipse cx="36" cy="32.5" rx="2.3" ry="2.6" fill="#FB7185" />
    </Svg>
  );
}

function CustomSnailSvg({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 44 40">
      <Ellipse cx="22" cy="35" rx="15" ry="3.5" fill="#15803D" opacity="0.22" />
      {/* Soft pastel snail body */}
      <Path d="M 7 32 Q 20 35 37 31 Q 39 26 34 24 Q 24 27 8 28 Q 5 30 7 32 Z" fill="#FDE68A" />
      {/* Friendly little feelers */}
      <Path d="M 33 25 L 36 18" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
      <Path d="M 36 25 L 40 19" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" />
      <Circle cx="36" cy="18" r="1.8" fill="#1E293B" />
      <Circle cx="40" cy="19" r="1.8" fill="#1E293B" />
      {/* Spiral shell */}
      <Circle cx="18" cy="21" r="10.5" fill="#F472B6" stroke="#DB2777" strokeWidth="1.5" />
      <Path
        d="M 18 21 m -5.5 0 a 5.5 5.5 0 1 0 11 0 a 3.5 3.5 0 1 0 -7 0"
        stroke="#FDF2F8"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function CustomLotusPondSvg({ size = 86 }: { size?: number }) {
  return (
    <Svg width={size} height={Math.round(size * 0.56)} viewBox="0 0 92 52">
      {/* Gentle pastel pond oval */}
      <Ellipse cx="46" cy="32" rx="40" ry="15" fill="#BAE6FD" stroke="#7DD3FC" strokeWidth="2.2" />
      <Ellipse cx="46" cy="31" rx="31" ry="10.5" fill="#E0F2FE" opacity="0.7" />
      {/* Rounded green lily pads */}
      <Ellipse cx="27" cy="31" rx="11" ry="5.5" fill="#4ADE80" />
      <Path d="M 27 31 L 36 29" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />
      <Ellipse cx="63" cy="33" rx="12" ry="6" fill="#22C55E" />
      <Path d="M 63 33 L 54 31" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />
      {/* Cute blooming pink lotus on lily pad */}
      <Ellipse cx="58" cy="26" rx="5.5" ry="7.5" fill="#FBCFE8" transform="rotate(-18 58 26)" />
      <Ellipse cx="68" cy="26" rx="5.5" ry="7.5" fill="#FBCFE8" transform="rotate(18 68 26)" />
      <Ellipse cx="63" cy="24" rx="5.5" ry="8" fill="#F472B6" />
      <Circle cx="63" cy="27" r="2.6" fill="#FDE047" />
    </Svg>
  );
}

/**
 * Animated center plant slot: grows smoothly from a green sprout into a glowing flower!
 */
function AnimatedGrowingPlant({
  bloomed,
  petalColor,
  centerColor,
  reduceMotion,
  size = 86,
}: {
  bloomed: boolean;
  petalColor: string;
  centerColor: string;
  reduceMotion: boolean;
  size?: number;
}) {
  const growScale = useRef(new Animated.Value(bloomed ? 1.08 : 0.92)).current;
  const sparkleOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      growScale.setValue(bloomed ? 1.05 : 0.95);
      sparkleOpacity.setValue(bloomed ? 1 : 0);
      return;
    }

    if (bloomed) {
      Animated.parallel([
        Animated.sequence([
          Animated.spring(growScale, {
            toValue: 1.22,
            friction: 5,
            tension: 120,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.spring(growScale, {
            toValue: 1.04,
            friction: 7,
            tension: 90,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.timing(sparkleOpacity, {
          toValue: 1,
          duration: 380,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    } else {
      growScale.setValue(0.95);
      sparkleOpacity.setValue(0);
    }
  }, [bloomed, reduceMotion, growScale, sparkleOpacity]);

  return (
    <View style={styles.heroPlantWrap}>
      <Animated.View
        style={[
          styles.heroSparkleHalo,
          { opacity: sparkleOpacity },
        ]}
      />
      <Animated.View style={{ transform: [{ scale: growScale }] }}>
        <Svg width={size} height={size} viewBox="0 0 86 86">
          {/* Rich rounded soil patch */}
          <Ellipse cx="43" cy="76" rx="26" ry="7" fill="#92400E" opacity="0.32" />
          <Ellipse cx="43" cy="73" rx="22" ry="6" fill="#B45309" />

          {/* Growing stem */}
          <Path
            d={bloomed ? 'M 43 72 Q 41 52 43 32' : 'M 43 72 Q 42 60 43 49'}
            stroke="#15803D"
            strokeWidth="5.2"
            strokeLinecap="round"
            fill="none"
          />

          {/* Leaves */}
          <Ellipse
            cx="32"
            cy={bloomed ? 55 : 58}
            rx="11"
            ry="5.5"
            fill="#4ADE80"
            transform={`rotate(-26 32 ${bloomed ? 55 : 58})`}
          />
          <Ellipse
            cx="54"
            cy={bloomed ? 52 : 57}
            rx="11"
            ry="5.5"
            fill="#22C55E"
            transform={`rotate(26 54 ${bloomed ? 52 : 57})`}
          />

          {bloomed ? (
            <>
              {/* Blooming Magic Flower */}
              <Circle cx="43" cy="17" r="10.5" fill={petalColor} />
              <Circle cx="56" cy="27" r="10.5" fill={petalColor} />
              <Circle cx="51" cy="41" r="10.5" fill={petalColor} />
              <Circle cx="35" cy="41" r="10.5" fill={petalColor} />
              <Circle cx="30" cy="27" r="10.5" fill={petalColor} />
              <Circle cx="43" cy="30" r="9.5" fill={centerColor} />
              {/* Cute happy flower eyes */}
              <Circle cx="39.8" cy="28.5" r="1.4" fill="#713F12" />
              <Circle cx="46.2" cy="28.5" r="1.4" fill="#713F12" />
              <Path
                d="M 40 32.5 Q 43 35 46 32.5"
                stroke="#713F12"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
              {/* Sparkle stars */}
              <Polygon
                points="16,20 18,24 22,25 18,27 16,31 14,27 10,25 14,24"
                fill="#FACC15"
              />
              <Polygon
                points="70,15 71.5,18.5 75,19.5 71.5,21 70,24.5 68.5,21 65,19.5 68.5,18.5"
                fill="#FDE047"
              />
            </>
          ) : (
            /* Waiting glowing bud */
            <>
              <Path
                d="M 43 36 C 34 42, 34 52, 43 53 C 52 52, 52 42, 43 36 Z"
                fill="#86EFAC"
                stroke="#16A34A"
                strokeWidth="2.2"
              />
              <Ellipse cx="40" cy="44" rx="2.5" ry="4" fill="#DCFCE7" opacity="0.7" />
            </>
          )}
        </Svg>
      </Animated.View>
    </View>
  );
}

export default function PipsMagicGardenScreen() {
  const params = useLocalSearchParams<{ mode?: string; state?: string }>();
  const { width } = useWindowDimensions();
  const isMobileCompact = width < 430;
  const { soundFeedback, reduceMotion } = useDyslexiaTheme();

  // Prioritize pressure-free calm exploration when opened during Overwhelmed state!
  const isOverwhelmedEntry = useMemo(
    () => params.state === 'Overwhelmed' || params.mode === 'calm',
    [params.state, params.mode]
  );

  const [gardenMode, setGardenMode] = useState<GardenMode>(
    isOverwhelmedEntry ? 'explore' : 'pattern'
  );
  const [soundEnabled, setSoundEnabled] = useState(soundFeedback);

  // Sync mode if params change dynamically
  useEffect(() => {
    setGardenMode(isOverwhelmedEntry ? 'explore' : 'pattern');
  }, [isOverwhelmedEntry]);

  // Pattern Gameplay State (continuous throughout the 1-minute session)
  const [roundIndex, setRoundIndex] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [bloomedRoundIds, setBloomedRoundIds] = useState<number[]>([]);
  const [roundSolved, setRoundSolved] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [wrongChoiceToken, setWrongChoiceToken] = useState<GardenTokenId | null>(null);

  // Calm Exploration State
  const [exploreFlowers, setExploreFlowers] = useState<ExploreFlower[]>(INITIAL_EXPLORE_FLOWERS);

  // Shared Scene Interactive State (clouds, sun, butterfly, Pip)
  // Keep speech bubble empty by default so the garden stays uncluttered on mobile
  const [pipMood, setPipMood] = useState<PipEmotion>(
    isOverwhelmedEntry ? 'calm' : 'happy'
  );
  const [pipSpeech, setPipSpeech] = useState('');
  const [reactionKey, setReactionKey] = useState(0);
  const [butterflySpot, setButterflySpot] = useState(0);
  const [sunWarm, setSunWarm] = useState(false);

  const cloudDrift = useRef(new Animated.Value(0)).current;
  const butterflyFloat = useRef(new Animated.Value(0)).current;
  const birdFloat = useRef(new Animated.Value(0)).current;
  const puppyBounce = useRef(new Animated.Value(0)).current;
  const pipWalkX = useRef(new Animated.Value(-54)).current;
  const pipStepY = useRef(new Animated.Value(0)).current;
  const wrongShake = useRef(new Animated.Value(0)).current;
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentRound = PATTERN_ROUNDS[roundIndex];
  const exploreBloomedCount = exploreFlowers.filter((f) => f.bloomed).length;
  const allExploreBloomed = exploreBloomedCount === exploreFlowers.length;
  const showRainbow =
    gardenMode === 'pattern' ? solvedCount >= 3 : allExploreBloomed;

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;

    const cLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudDrift, {
          toValue: 14,
          duration: 3800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cloudDrift, {
          toValue: 0,
          duration: 3800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const bLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(butterflyFloat, {
          toValue: -9,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(butterflyFloat, {
          toValue: 0,
          duration: 1500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const birdLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(birdFloat, {
          toValue: -6,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(birdFloat, {
          toValue: 0,
          duration: 1700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    cLoop.start();
    bLoop.start();
    birdLoop.start();
    return () => {
      cLoop.stop();
      bLoop.stop();
      birdLoop.stop();
    };
  }, [reduceMotion, cloudDrift, butterflyFloat, birdFloat]);

  // Animate Pip strolling gently on the left side (never negative, so Pip is never clipped)
  useEffect(() => {
    if (reduceMotion) {
      pipWalkX.setValue(0);
      pipStepY.setValue(0);
      return;
    }

    pipWalkX.setValue(0);

    const stepLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pipStepY, {
          toValue: -3,
          duration: 380,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pipStepY, {
          toValue: 0,
          duration: 380,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const strollLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pipWalkX, {
          toValue: 10,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(pipWalkX, {
          toValue: 0,
          duration: 2800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    stepLoop.start();
    strollLoop.start();

    return () => {
      stepLoop.stop();
      strollLoop.stop();
    };
  }, [reduceMotion, pipWalkX, pipStepY]);

  const switchMode = (nextMode: GardenMode) => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    playGentleSound('chime', soundEnabled);
    setGardenMode(nextMode);
    setWrongChoiceToken(null);
    setShowHint(false);
    setReactionKey((k) => k + 1);
    if (nextMode === 'explore') {
      setPipMood('calm');
      setPipSpeech('');
    } else {
      setPipMood('happy');
      setPipSpeech('');
    }
  };

  const triggerGentleWiggle = () => {
    if (reduceMotion) return;
    wrongShake.setValue(0);
    Animated.sequence([
      Animated.timing(wrongShake, {
        toValue: -6,
        duration: 75,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(wrongShake, {
        toValue: 6,
        duration: 75,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(wrongShake, {
        toValue: -4,
        duration: 70,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(wrongShake, {
        toValue: 0,
        duration: 70,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  const handleSelectChoice = (choice: GardenTokenId) => {
    if (roundSolved) return;

    if (choice === currentRound.answer) {
      // Correct answer! Grow flower, celebrate with Pip, and keep playing all 1 min
      playGentleSound('success', soundEnabled);
      setWrongChoiceToken(null);
      setShowHint(false);
      setRoundSolved(true);
      setSolvedCount((c) => c + 1);
      setBloomedRoundIds((prev) =>
        prev.includes(currentRound.id) ? prev : [...prev, currentRound.id]
      );
      setPipMood('celebrating');
      const praise = PRAISE_PHRASES_SI[roundIndex % PRAISE_PHRASES_SI.length];
      setPipSpeech(praise);
      setReactionKey((k) => k + 1);

      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        setRoundIndex((i) => (i + 1) % PATTERN_ROUNDS.length);
        setRoundSolved(false);
        setPipMood('happy');
        setPipSpeech('');
        setReactionKey((k) => k + 1);
      }, 1500);
    } else {
      // Gentle encouragement, zero punishment
      playGentleSound('calm', soundEnabled);
      setWrongChoiceToken(choice);
      triggerGentleWiggle();
      setPipMood('encouraging');
      setPipSpeech('ආයෙත් බලමු! 💚');
      setReactionKey((k) => k + 1);
    }
  };

  const handleToggleHint = () => {
    playGentleSound('chime', soundEnabled);
    setShowHint((prev) => {
      const next = !prev;
      if (next) {
        setPipMood('thinking');
        setPipSpeech('රටාවේ ඉඟිය බලමු! 💡');
        setReactionKey((k) => k + 1);
      }
      return next;
    });
  };

  const handleRepeatInstruction = () => {
    const phrase =
      gardenMode === 'explore'
        ? 'නිදහස් උයනට යමු'
        : 'ඊළඟට ගැළපෙන රූපය තෝරන්න';
    speakPipInstruction(phrase, soundEnabled, 'si-LK');
    setReactionKey((k) => k + 1);
  };

  // Explore flower interaction
  const handleTapExploreFlower = (id: number) => {
    playGentleSound('calm', soundEnabled);
    setExploreFlowers((prev) => {
      const next = prev.map((f) => (f.id === id ? { ...f, bloomed: !f.bloomed } : f));
      const allOpen = next.every((f) => f.bloomed);
      if (allOpen) {
        playGentleSound('success', soundEnabled);
        setPipMood('celebrating');
        setPipSpeech('ලස්සන උයනක්! 🌸🌈');
      } else {
        setPipMood('happy');
        setPipSpeech('මල පිපුණා! 🌸');
      }
      return next;
    });
    setReactionKey((k) => k + 1);
  };

  const handleTapButterfly = () => {
    playGentleSound('chime', soundEnabled);
    setButterflySpot((s) => (s + 1) % 3);
    setPipMood('happy');
    setPipSpeech('ලස්සන සමනලයා! 🦋');
    setReactionKey((k) => k + 1);
  };

  const handleTapBird = () => {
    playGentleSound('chime', soundEnabled);
    setPipMood('happy');
    setPipSpeech('පුංචි කුරුල්ලා! 🐦');
    setReactionKey((k) => k + 1);
  };

  const handleTapPuppy = () => {
    playGentleSound('pop', soundEnabled);
    setPipMood('happy');
    setPipSpeech('හුරතල් බලු පැටියා! 🐶');
    setReactionKey((k) => k + 1);
    if (!reduceMotion) {
      puppyBounce.setValue(0);
      Animated.sequence([
        Animated.timing(puppyBounce, {
          toValue: -10,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(puppyBounce, {
          toValue: 0,
          friction: 5,
          tension: 120,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    }
  };

  const handleTapCloud = () => {
    playGentleSound('calm', soundEnabled);
    setPipMood('calm');
    setPipSpeech('ලස්සන වලාකුළු! ☁️');
    setReactionKey((k) => k + 1);
  };

  const handleTapPond = () => {
    playGentleSound('calm', soundEnabled);
    setPipMood('happy');
    setPipSpeech('ලස්සන නෙළුම් පොකුණ! 🪷');
    setReactionKey((k) => k + 1);
  };

  const handleTapSnail = () => {
    playGentleSound('chime', soundEnabled);
    setPipMood('happy');
    setPipSpeech('හුරතල් ගොළුබෙල්ලා! 🐚');
    setReactionKey((k) => k + 1);
  };

  const handleReset = () => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    setRoundIndex(0);
    setSolvedCount(0);
    setBloomedRoundIds([]);
    setRoundSolved(false);
    setShowHint(false);
    setWrongChoiceToken(null);
    setExploreFlowers(INITIAL_EXPLORE_FLOWERS);
    setButterflySpot(0);
    setSunWarm(false);
    pipWalkX.setValue(0);
    setPipMood(gardenMode === 'explore' ? 'calm' : 'happy');
    setPipSpeech('');
    setReactionKey((k) => k + 1);
  };

  const butterflyLeftPercent =
    butterflySpot === 0 ? '26%' : butterflySpot === 1 ? '44%' : '61%';

  return (
    <PipGameShell
      title="නිදහස් උයන"
      accentColor="#16A34A"
      borderBottomColor="#15803D"
      backgroundColor="#F3FAF4"
      pipExpression={pipMood}
      pipPose={gardenMode === 'explore' ? 'meditating' : 'standing'}
      pipMessage={
        isOverwhelmedEntry
          ? 'නිදහස් උයනට යමු'
          : 'ඊළඟට ගැළපෙන රූපය තෝරන්න'
      }
      pipReactionKey={reactionKey}
      soundEnabled={soundEnabled}
      sessionDurationSec={PIP_GAMES_BY_ID.garden.recommendedDurationSec}
      durationLabelSi={PIP_GAMES_BY_ID.garden.durationLabelSi}
      hideBannerPip
      showRetryButton
      retryButtonLabel="නැවත කරමු"
      onToggleSound={() => setSoundEnabled((s) => !s)}
      onReset={handleReset}
      readyButtonLabel="මම සූදානම් ✨"
    >
      {/* Top Progress + Optional Mode Switcher Strip (wraps cleanly on any phone width) */}
      <View style={styles.metaBar}>
        {gardenMode === 'pattern' ? (
          <View style={[styles.progressDotsRow, isMobileCompact && styles.progressDotsRowCompact]}>
            {PATTERN_ROUNDS.slice(0, 6).map((r, idx) => {
              const isDone = idx < Math.min(6, solvedCount);
              const isCurrent = idx === Math.min(5, solvedCount) && solvedCount < 6;
              return (
                <View
                  key={r.id}
                  style={[
                    styles.stepDot,
                    isMobileCompact && styles.stepDotCompact,
                    {
                      backgroundColor: isDone
                        ? r.bloomPetalColor
                        : isCurrent
                          ? '#DCFCE7'
                          : '#E2E8F0',
                      borderColor: isCurrent ? '#16A34A' : 'transparent',
                      borderWidth: isCurrent ? 2 : 0,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={isDone ? 'flower' : 'sprout'}
                    size={isMobileCompact ? 11 : 13}
                    color={isDone ? '#FFFFFF' : isCurrent ? '#15803D' : '#94A3B8'}
                  />
                </View>
              );
            })}
            <View style={styles.countChip}>
              <AppText size="xs" weight="extrabold" color="#15803D">
                🌸 {solvedCount}
              </AppText>
            </View>
          </View>
        ) : (
          <View style={styles.countChip}>
            <AppText size="xs" weight="extrabold" color="#15803D">
              🌸 {exploreBloomedCount}/{exploreFlowers.length}
            </AppText>
          </View>
        )}

        <TouchableOpacity
          onPress={() => switchMode(gardenMode === 'pattern' ? 'explore' : 'pattern')}
          style={[styles.modePill, isMobileCompact && styles.modePillCompact, ThemeShadow.sm]}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name={gardenMode === 'pattern' ? 'leaf' : 'puzzle'}
            size={14}
            color="#15803D"
          />
          <AppText
            size="xs"
            weight="extrabold"
            color="#15803D"
            numberOfLines={1}
          >
            {gardenMode === 'pattern' ? 'නිදහස් උයන' : 'රටා ක්‍රීඩාව'}
          </AppText>
        </TouchableOpacity>
      </View>

      {/* Instruction + Repeat Voice + Visual Hint Strip */}
      <View style={[styles.instructionBar, ThemeShadow.sm]}>
        <TouchableOpacity
          onPress={handleRepeatInstruction}
          style={styles.repeatSpeakerBtn}
          activeOpacity={0.8}
          accessibilityLabel="උපදෙස් නැවත අසන්න"
        >
          <MaterialCommunityIcons name="volume-high" size={18} color="#0284C7" />
        </TouchableOpacity>

        <AppText size="sm" weight="extrabold" color="#1E293B" style={styles.instructionText}>
          {gardenMode === 'explore'
            ? 'මල්, වලාකුළ සහ සමනලයා ස්පර්ශ කරන්න'
            : 'ඊළඟට ගැළපෙන රූපය තෝරන්න'}
        </AppText>

        {gardenMode === 'pattern' && (
          <TouchableOpacity
            onPress={handleToggleHint}
            style={[
              styles.hintPill,
              showHint && { backgroundColor: '#FEF3C7', borderColor: '#F59E0B' },
            ]}
            activeOpacity={0.82}
            accessibilityLabel="ඉඟිය"
          >
            <MaterialCommunityIcons
              name="lightbulb-on-outline"
              size={15}
              color={showHint ? '#B45309' : '#64748B'}
            />
            <AppText
              size="xs"
              weight="extrabold"
              color={showHint ? '#B45309' : '#64748B'}
            >
              ඉඟිය
            </AppText>
          </TouchableOpacity>
        )}
      </View>

      {/* Main 3D Cartoon Garden Card */}
      <View style={[styles.gardenCanvas, ThemeShadow.sm]}>
        <View style={[styles.sceneStage, isMobileCompact && styles.sceneStageMobile]}>
          <Svg
            width="100%"
            height="100%"
            viewBox="0 0 360 225"
            preserveAspectRatio="none"
            style={StyleSheet.absoluteFill}
          >
            <Defs>
              <LinearGradient id="magicSkyGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#DBEAFE" />
                <Stop offset="0.65" stopColor="#E0F2FE" />
                <Stop offset="1" stopColor="#FEFCE8" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="360" height="225" fill="url(#magicSkyGrad)" />

            {/* Soft Pastel Rainbow in Open Center Sky */}
            {showRainbow && (
              <>
                <Path
                  d="M 68 170 A 112 112 0 0 1 292 170"
                  stroke="#FBCFE8"
                  strokeWidth="9"
                  fill="none"
                  opacity="0.82"
                />
                <Path
                  d="M 78 170 A 102 102 0 0 1 282 170"
                  stroke="#FDE68A"
                  strokeWidth="9"
                  fill="none"
                  opacity="0.82"
                />
                <Path
                  d="M 88 170 A 92 92 0 0 1 272 170"
                  stroke="#BAE6FD"
                  strokeWidth="9"
                  fill="none"
                  opacity="0.82"
                />
              </>
            )}

            {/* Distant Soft Cream-Green Hills */}
            <Ellipse cx="180" cy="204" rx="195" ry="52" fill="#D1FAE5" />
            <Ellipse cx="88" cy="214" rx="165" ry="52" fill="#BBF7D0" />
            <Ellipse cx="280" cy="216" rx="165" ry="54" fill="#86EFAC" />

            {/* Soft Distant Tree Behind Fence */}
            <Rect x="218" y="122" width="11" height="36" rx="4" fill="#A16207" opacity="0.65" />
            <Circle cx="223" cy="108" r="20" fill="#6EE7B7" />
            <Circle cx="211" cy="115" r="14" fill="#A7F3D0" />
            <Circle cx="235" cy="115" r="14" fill="#A7F3D0" />

            {/* Cozy Wooden Fence in Mid-Horizon (well behind foreground actors) */}
            {[124, 150, 176, 202, 228, 254].map((fx) => (
              <Rect
                key={fx}
                x={fx}
                y={136}
                width={7}
                height={24}
                rx={3}
                fill="#FDE68A"
                opacity={0.78}
              />
            ))}
            <Rect x="118" y="144" width="148" height="4.5" rx="2.2" fill="#FCD34D" opacity="0.72" />

            {/* Shady Cartoon Blossom Tree on Top-Left Horizon (above Pip) */}
            <Rect x="42" y="106" width="16" height="58" rx="6" fill="#92400E" />
            <Path d="M 50 124 L 35 110" stroke="#92400E" strokeWidth="5" strokeLinecap="round" />
            <Circle cx="50" cy="82" r="32" fill="#22C55E" />
            <Circle cx="28" cy="95" r="21" fill="#4ADE80" />
            <Circle cx="72" cy="95" r="21" fill="#4ADE80" />
            <Circle cx="50" cy="66" r="18" fill="#86EFAC" opacity="0.75" />
            <Circle cx="36" cy="82" r="3.5" fill="#FBCFE8" />
            <Circle cx="61" cy="77" r="3.5" fill="#FDE047" />
            <Circle cx="49" cy="93" r="3.2" fill="#FBCFE8" />

            {/* Cute Fruit/Blossom Tree on Top-Right Horizon (above Lotus Pond) */}
            <Rect x="310" y="104" width="16" height="58" rx="6" fill="#92400E" />
            <Circle cx="318" cy="82" r="29" fill="#10B981" />
            <Circle cx="298" cy="94" r="19" fill="#34D399" />
            <Circle cx="337" cy="94" r="19" fill="#34D399" />
            <Circle cx="309" cy="75" r="3.5" fill="#FB7185" />
            <Circle cx="326" cy="84" r="3.5" fill="#FDE047" />
            <Circle cx="317" cy="95" r="3.5" fill="#F472B6" />

            {/* Soft Bush tucked cleanly above-left horizon */}
            <Circle cx="16" cy="158" r="13" fill="#4ADE80" />
            <Circle cx="28" cy="161" r="10" fill="#22C55E" />
            <Circle cx="20" cy="155" r="2.5" fill="#FB7185" />

            {/* Cute Garden Mushroom cleanly between Fence and Right Tree */}
            <Rect x="275" y="152" width="5.5" height="9" rx="2.5" fill="#FEF3C7" />
            <Path d="M 268 154 C 268 144, 287 144, 287 154 Z" fill="#FB7185" />
            <Circle cx="275" cy="149.5" r="1.7" fill="#FFFBEB" />
            <Circle cx="280.5" cy="151" r="1.4" fill="#FFFBEB" />

            {/* Pastel Stepping Stones placed ONLY in open foreground gaps */}
            <Ellipse cx="104" cy="215" rx="11" ry="3.8" fill="#FEF3C7" opacity="0.88" />
            <Ellipse cx="262" cy="215" rx="10" ry="3.5" fill="#FDE68A" opacity="0.84" />

            {/* Clear Mid-Hill Decorative Flowers (placed along y=166..170 behind foreground actors) */}
            {[
              { x: 96, y: 168, p: '#F472B6', c: '#FEF08A' },
              { x: 168, y: 165, p: '#FBBF24', c: '#92400E' },
              { x: 242, y: 167, p: '#A78BFA', c: '#FEF08A' },
            ].map((fl, idx) => (
              <React.Fragment key={`bg-fl-${idx}`}>
                <Path d={`M ${fl.x} 179 L ${fl.x} ${fl.y}`} stroke="#16A34A" strokeWidth="2.2" />
                <Circle cx={fl.x} cy={fl.y - 4} r="3.2" fill={fl.p} />
                <Circle cx={fl.x + 4} cy={fl.y} r="3.2" fill={fl.p} />
                <Circle cx={fl.x - 4} cy={fl.y} r="3.2" fill={fl.p} />
                <Circle cx={fl.x} cy={fl.y + 3.8} r="3.2" fill={fl.p} />
                <Circle cx={fl.x} cy={fl.y} r="2.8" fill={fl.c} />
              </React.Fragment>
            ))}

            {/* Bloomed Pattern Reward Flowers cleanly lined up along the mid-hill flowerbed */}
            {gardenMode === 'pattern' &&
              PATTERN_ROUNDS.slice(0, 6).map((r, i) => {
                if (!bloomedRoundIds.includes(r.id)) return null;
                const fx = 114 + i * 24;
                const fy = i % 2 === 0 ? 163 : 168;
                return (
                  <React.Fragment key={r.id}>
                    <Path d={`M ${fx} 178 L ${fx} ${fy}`} stroke="#15803D" strokeWidth="2.5" />
                    <Circle cx={fx} cy={fy - 4.8} r="3.8" fill={r.bloomPetalColor} />
                    <Circle cx={fx + 4.8} cy={fy - 0.5} r="3.8" fill={r.bloomPetalColor} />
                    <Circle cx={fx - 4.8} cy={fy - 0.5} r="3.8" fill={r.bloomPetalColor} />
                    <Circle cx={fx} cy={fy + 4} r="3.8" fill={r.bloomPetalColor} />
                    <Circle cx={fx} cy={fy} r="3.4" fill={r.bloomCenterColor} />
                  </React.Fragment>
                );
              })}
          </Svg>

          {/* Interactive Sky Row: Multiple Drifting Clouds + Smiling Sun */}
          <View style={styles.skyRow}>
            <Animated.View style={{ transform: [{ translateX: cloudDrift }] }}>
              <TouchableOpacity
                onPress={handleTapCloud}
                activeOpacity={0.85}
                style={styles.cloudTouch}
                accessibilityLabel="වලාකුළ"
              >
                <Svg width={86} height={44} viewBox="0 0 94 50">
                  <Circle cx="28" cy="28" r="16" fill="#FFFFFF" />
                  <Circle cx="48" cy="20" r="19" fill="#FFFFFF" />
                  <Circle cx="67" cy="28" r="15" fill="#FFFFFF" />
                  <Rect x="24" y="26" width="46" height="18" rx="9" fill="#FFFFFF" />
                </Svg>
              </TouchableOpacity>
            </Animated.View>

            <Animated.View style={{ transform: [{ translateX: Animated.multiply(cloudDrift, -0.7) }] }}>
              <TouchableOpacity
                onPress={handleTapCloud}
                activeOpacity={0.85}
                accessibilityLabel="කුඩා වලාකුළ"
              >
                <Svg width={66} height={36} viewBox="0 0 74 42">
                  <Circle cx="22" cy="23" r="12" fill="#FFFFFF" opacity="0.94" />
                  <Circle cx="37" cy="17" r="14" fill="#FFFFFF" opacity="0.94" />
                  <Circle cx="52" cy="23" r="11" fill="#FFFFFF" opacity="0.94" />
                  <Rect x="20" y="21" width="34" height="14" rx="7" fill="#FFFFFF" opacity="0.94" />
                </Svg>
              </TouchableOpacity>
            </Animated.View>

            <Animated.View style={{ transform: [{ translateX: Animated.multiply(cloudDrift, 0.5) }] }}>
              <TouchableOpacity
                onPress={handleTapCloud}
                activeOpacity={0.85}
                accessibilityLabel="වලාකුළ"
              >
                <Svg width={56} height={32} viewBox="0 0 74 42">
                  <Circle cx="22" cy="23" r="11" fill="#FFFFFF" opacity="0.88" />
                  <Circle cx="37" cy="18" r="13" fill="#FFFFFF" opacity="0.88" />
                  <Circle cx="51" cy="23" r="10" fill="#FFFFFF" opacity="0.88" />
                  <Rect x="20" y="21" width="32" height="13" rx="6" fill="#FFFFFF" opacity="0.88" />
                </Svg>
              </TouchableOpacity>
            </Animated.View>

            <TouchableOpacity
              onPress={() => {
                playGentleSound('calm', soundEnabled);
                setSunWarm((s) => !s);
                setPipMood('happy');
                setPipSpeech('හරිම සනීපයි! ☀️');
                setReactionKey((k) => k + 1);
              }}
              activeOpacity={0.85}
              accessibilityLabel="හිරු"
            >
              <Svg width={50} height={50} viewBox="0 0 56 56">
                <Circle
                  cx="28"
                  cy="28"
                  r={sunWarm ? 25 : 22}
                  fill="#FEF08A"
                  opacity="0.75"
                />
                <Circle cx="28" cy="28" r="15" fill="#FACC15" />
              </Svg>
            </TouchableOpacity>
          </View>

          {/* Open-Sky Fluttering Butterfly & 3 Spaced Cheerful Birds (Zero Tree/Cloud Overlap) */}
          <Animated.View
            style={[
              styles.butterflySpot,
              { left: butterflyLeftPercent, transform: [{ translateY: butterflyFloat }] },
            ]}
          >
            <TouchableOpacity
              onPress={handleTapButterfly}
              activeOpacity={0.85}
              style={styles.butterflyBtn}
              accessibilityLabel="සමනලයා"
            >
              <CustomButterflySvg />
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={[styles.skyBirdSpot, { transform: [{ translateY: birdFloat }] }]}>
            <TouchableOpacity
              onPress={handleTapBird}
              activeOpacity={0.85}
              accessibilityLabel="කුරුල්ලා"
            >
              <CustomBirdSvg bodyColor="#38BDF8" wingColor="#BAE6FD" flip size={30} />
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={[styles.midBirdSpot, { transform: [{ translateY: Animated.multiply(birdFloat, -0.8) }] }]}>
            <TouchableOpacity
              onPress={handleTapBird}
              activeOpacity={0.85}
              accessibilityLabel="කහ කුරුල්ලා"
            >
              <CustomBirdSvg bodyColor="#FBBF24" wingColor="#FEF08A" size={28} />
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.fenceBirdSpot}>
            <TouchableOpacity
              onPress={handleTapBird}
              activeOpacity={0.85}
              accessibilityLabel="පුංචි කුරුල්ලා"
            >
              <CustomBirdSvg bodyColor="#FB7185" wingColor="#FBCFE8" flip size={24} />
            </TouchableOpacity>
          </View>

          {/* Live Walking Pip -> Blooming Pattern Plant (LEFT of Puppy!) + Puppy + Pastel Lotus Pond */}
          <View style={styles.sceneActorsRow}>
            <Animated.View
              style={[
                styles.pipZone,
                {
                  transform: [
                    { translateX: pipWalkX },
                    { translateY: pipStepY },
                  ],
                },
              ]}
            >
              {/* Short Reaction Pill (shown only briefly on actions, never clutters or clips left edge) */}
              {Boolean(pipSpeech) && (
                <TouchableOpacity
                  onPress={handleRepeatInstruction}
                  activeOpacity={0.88}
                  style={[styles.sceneSpeechBubble, ThemeShadow.sm]}
                >
                  <AppText size="xs" weight="extrabold" color="#1E293B" align="center" numberOfLines={1}>
                    {pipSpeech}
                  </AppText>
                </TouchableOpacity>
              )}

              <PipCharacter
                emotion={pipMood}
                pose="standing"
                size={isMobileCompact ? 86 : 102}
                speechLayout="none"
                showAura="none"
                soundEnabled={soundEnabled}
                reactionKey={reactionKey}
                onPress={() => {
                  playGentleSound('chime', soundEnabled);
                  setReactionKey((k) => k + 1);
                  handleRepeatInstruction();
                }}
              />
            </Animated.View>

            {/* Center Group: Magic Flower Growing IMMEDIATELY on the LEFT Side of the Puppy */}
            <View style={styles.puppyWithPlantGroup}>
              {gardenMode === 'pattern' ? (
                <View style={styles.heroPlantStage}>
                  <AnimatedGrowingPlant
                    bloomed={roundSolved}
                    petalColor={currentRound.bloomPetalColor}
                    centerColor={currentRound.bloomCenterColor}
                    reduceMotion={reduceMotion}
                    size={isMobileCompact ? 66 : 82}
                  />
                </View>
              ) : (
                <TouchableOpacity
                  onPress={handleTapSnail}
                  activeOpacity={0.85}
                  style={styles.snailSpot}
                  accessibilityLabel="ගොළුබෙල්ලා"
                >
                  <CustomSnailSvg size={isMobileCompact ? 32 : 38} />
                </TouchableOpacity>
              )}

              <Animated.View
                style={[
                  styles.puppySpot,
                  { transform: [{ translateY: puppyBounce }] },
                ]}
              >
                <TouchableOpacity
                  onPress={handleTapPuppy}
                  activeOpacity={0.85}
                  accessibilityLabel="බලු පැටියා"
                >
                  <CustomPuppySvg size={isMobileCompact ? 48 : 58} />
                </TouchableOpacity>
              </Animated.View>
            </View>

            {/* Serene Pastel Lotus Pond on the Right Side of the Garden */}
            <View style={styles.pondColumn}>
              {gardenMode === 'pattern' && (
                <TouchableOpacity
                  onPress={handleTapSnail}
                  activeOpacity={0.85}
                  style={styles.snailBesidePond}
                  accessibilityLabel="ගොළුබෙල්ලා"
                >
                  <CustomSnailSvg size={isMobileCompact ? 22 : 28} />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleTapPond}
                activeOpacity={0.86}
                accessibilityLabel="නෙළුම් පොකුණ"
              >
                <CustomLotusPondSvg size={isMobileCompact ? 62 : 80} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Bottom Tray: Continuous 1-Min Pattern Completion UI OR Calm Explore Flowers */}
        {gardenMode === 'pattern' ? (
          <View style={[styles.patternTray, isMobileCompact && styles.patternTrayMobile]}>
            {/* Visual Pattern Sequence Card: [A] -> [B] -> [A] -> [?] */}
            <View style={[styles.sequenceCard, isMobileCompact && styles.sequenceCardMobile]}>
              {currentRound.sequence.map((token, idx) => {
                const isHintTarget = showHint && idx === currentRound.hintMatchIndex;
                const compact = currentRound.sequence.length >= 4 || isMobileCompact;
                const tileIconSize =
                  currentRound.sequence.length >= 4 && isMobileCompact
                    ? 27
                    : compact
                      ? 33
                      : 40;
                return (
                  <React.Fragment key={`${currentRound.id}-${idx}`}>
                    <View
                      style={[
                        styles.patternTile,
                        compact && styles.patternTileCompact,
                        currentRound.sequence.length >= 4 &&
                          isMobileCompact &&
                          styles.patternTileMicro,
                        isHintTarget && styles.patternTileHint,
                      ]}
                    >
                      <GardenTokenSvg token={token} size={tileIconSize} />
                    </View>
                    <MaterialCommunityIcons
                      name="arrow-right-bold"
                      size={compact ? 12 : 16}
                      color="#64748B"
                    />
                  </React.Fragment>
                );
              })}

              {/* Missing Target Slot (?) — pops into the winning illustration on solve! */}
              <View
                style={[
                  styles.patternTile,
                  (currentRound.sequence.length >= 4 || isMobileCompact) &&
                    styles.patternTileCompact,
                  currentRound.sequence.length >= 4 &&
                    isMobileCompact &&
                    styles.patternTileMicro,
                  roundSolved ? styles.targetTileSolved : styles.targetTilePending,
                ]}
              >
                {roundSolved ? (
                  <GardenTokenSvg
                    token={currentRound.answer}
                    size={
                      currentRound.sequence.length >= 4 && isMobileCompact
                        ? 27
                        : currentRound.sequence.length >= 4 || isMobileCompact
                          ? 33
                          : 40
                    }
                  />
                ) : (
                  <AppText size={isMobileCompact ? 'lg' : 'xl'} weight="extrabold" color="#15803D">
                    ?
                  </AppText>
                )}
              </View>
            </View>

            {/* 3 or 4 Large Illustrated Answer Choices */}
            <Animated.View
              style={[
                styles.choicesRow,
                { transform: [{ translateX: wrongShake }] },
              ]}
            >
              {currentRound.choices.map((choice, idx) => {
                const isWrong = wrongChoiceToken === choice;
                const isCorrectPick = roundSolved && choice === currentRound.answer;
                const isHintedChoice = showHint && choice === currentRound.answer;
                return (
                  <TouchableOpacity
                    key={`${currentRound.id}-choice-${choice}-${idx}`}
                    onPress={() => handleSelectChoice(choice)}
                    activeOpacity={0.82}
                    style={[
                      styles.choiceCard,
                      isMobileCompact && styles.choiceCardMobile,
                      ThemeShadow.sm,
                      isHintedChoice && styles.choiceCardHint,
                      isWrong && styles.choiceCardWrong,
                      isCorrectPick && styles.choiceCardCorrect,
                    ]}
                    accessibilityRole="button"
                  >
                    <GardenTokenSvg
                      token={choice}
                      size={
                        isMobileCompact
                          ? currentRound.choices.length >= 4
                            ? 38
                            : 44
                          : currentRound.choices.length >= 4
                            ? 46
                            : 52
                      }
                    />
                  </TouchableOpacity>
                );
              })}
            </Animated.View>
          </View>
        ) : (
          /* Low-Stimulation Calm Explore Meadow Tray (Overwhelmed Safe Mode) */
          <View style={styles.meadow}>
            <View style={styles.flowersRow}>
              {exploreFlowers.map((flower) => (
                <TouchableOpacity
                  key={flower.id}
                  onPress={() => handleTapExploreFlower(flower.id)}
                  activeOpacity={0.82}
                  style={[
                    styles.flowerCard,
                    {
                      backgroundColor: flower.bloomed ? flower.cardBg : '#FFFFFF',
                      borderColor: flower.bloomed ? flower.petalColor : '#DCFCE7',
                    },
                    ThemeShadow.sm,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={flower.nameSi}
                >
                  <ExploreFlowerSvg
                    bloomed={flower.bloomed}
                    petalColor={flower.petalColor}
                    centerColor={flower.centerColor}
                  />
                  <AppText
                    size="xs"
                    weight="extrabold"
                    color={flower.bloomed ? '#1E293B' : '#16A34A'}
                    align="center"
                    numberOfLines={1}
                  >
                    {flower.nameSi}
                  </AppText>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </View>
    </PipGameShell>
  );
}

const styles = StyleSheet.create({
  metaBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  progressDotsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  progressDotsRowCompact: {
    gap: 4,
  },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotCompact: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  countChip: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    flexShrink: 0,
  },
  modePillCompact: {
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  instructionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFDF7',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: '#DCFCE7',
  },
  repeatSpeakerBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instructionText: {
    flex: 1,
    lineHeight: 20,
  },
  hintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  gardenCanvas: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#BBF7D0',
  },
  sceneStage: {
    height: 236,
    position: 'relative',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  sceneStageMobile: {
    height: 208,
  },
  skyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 3,
  },
  cloudTouch: {
    padding: 2,
  },
  butterflySpot: {
    position: 'absolute',
    top: 72,
    zIndex: 4,
  },
  butterflyBtn: {
    padding: 3,
  },
  skyBirdSpot: {
    position: 'absolute',
    top: 46,
    right: '24%',
    zIndex: 4,
  },
  midBirdSpot: {
    position: 'absolute',
    top: 48,
    left: '28%',
    zIndex: 4,
  },
  fenceBirdSpot: {
    position: 'absolute',
    bottom: 84,
    right: '29%',
    zIndex: 4,
  },
  puppyWithPlantGroup: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
    zIndex: 5,
  },
  puppySpot: {
    paddingBottom: 2,
    zIndex: 5,
  },
  snailSpot: {
    paddingBottom: 4,
    paddingRight: 6,
  },
  pondColumn: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    paddingBottom: 2,
    zIndex: 5,
  },
  snailBesidePond: {
    marginBottom: 4,
    marginRight: 10,
  },
  sceneActorsRow: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 2,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    zIndex: 5,
  },
  pipZone: {
    alignItems: 'flex-start',
  },
  sceneSpeechBubble: {
    backgroundColor: '#FFFDF7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
    marginBottom: -2,
    marginLeft: 6,
    maxWidth: 140,
  },
  heroPlantStage: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 2,
  },
  heroPlantWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroSparkleHalo: {
    position: 'absolute',
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FEF08A',
  },
  patternTray: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderTopWidth: 2,
    borderTopColor: '#BBF7D0',
    gap: 10,
  },
  patternTrayMobile: {
    paddingHorizontal: 8,
    paddingVertical: 10,
    gap: 8,
  },
  sequenceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FFFDF7',
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderWidth: 2,
    borderColor: '#D1FAE5',
  },
  sequenceCardMobile: {
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 7,
  },
  patternTile: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  patternTileCompact: {
    width: 46,
    height: 46,
    borderRadius: 13,
  },
  patternTileMicro: {
    width: 39,
    height: 39,
    borderRadius: 11,
  },
  patternTileHint: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  targetTilePending: {
    backgroundColor: '#DCFCE7',
    borderColor: '#22C55E',
    borderStyle: 'dashed',
  },
  targetTileSolved: {
    backgroundColor: '#DCFCE7',
    borderColor: '#16A34A',
  },
  choicesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  choiceCard: {
    flex: 1,
    minHeight: 74,
    maxWidth: 94,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderBottomWidth: 5,
    borderBottomColor: '#94A3B8',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  choiceCardMobile: {
    minHeight: 64,
    borderRadius: 18,
  },
  choiceCardHint: {
    backgroundColor: '#FFFBEB',
    borderColor: '#F59E0B',
    borderBottomColor: '#D97706',
  },
  choiceCardWrong: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FBBF24',
    borderBottomColor: '#D97706',
  },
  choiceCardCorrect: {
    backgroundColor: '#DCFCE7',
    borderColor: '#22C55E',
    borderBottomColor: '#16A34A',
  },
  completedBox: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  playAgainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#16A34A',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    borderBottomWidth: 4,
    borderBottomColor: '#15803D',
  },
  meadow: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 14,
    borderTopWidth: 2,
    borderTopColor: '#BBF7D0',
  },
  flowersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  flowerCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 22,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
});

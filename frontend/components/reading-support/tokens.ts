/**
 * nena-man · frontend/components/reading-support/tokens.ts
 * Scoped design tokens & child-friendly presentation helpers for Module 2:
 * Sinhala Text Difficulty Analysis & Progressive Reading Support.
 *
 * Kept strictly local to the M2 module so shared global theme tokens remain
 * untouched (avoiding merge conflicts with other teammates' branches).
 */

import type { DifficultyLevel } from '@/api/types';

export const M2Colors = {
  // Core calm learning palette
  primary: '#117B47',
  primaryDark: '#0C5C35',
  primarySoft: '#E8F4EB',
  primaryBorder: '#BFE0CB',

  // Text hierarchy
  text: '#20382D',
  textSecondary: '#4E6B5D',
  textMuted: '#7A9185',

  // Neutral surfaces
  surface: '#FFFFFF',
  surfaceMuted: '#F3F7F4',
  surfaceLocked: '#F4F6F5',
  border: '#DCE7E0',
  borderSubtle: '#E6EFE9',

  // Focus Highlight (Step 1) — warm, soft amber
  focus: '#F5C451',
  focusSoft: '#FEF7DF',
  focusBorder: '#EFC35E',
  focusText: '#7A5608',

  // Audio Support (Step 3) — calm sky blue
  audio: '#528BC9',
  audioDark: '#3B6FA8',
  audioSoft: '#EDF4FB',
  audioBorder: '#C5DAF0',

  // Medium difficulty — calm blue
  medium: '#3B6FA8',
  mediumSoft: '#EDF4FB',
  mediumBorder: '#C5DAF0',

  // Hard ("Challenge") — encouraging amber instead of alarming red
  challenge: '#9A630A',
  challengeSoft: '#FDF3D7',
  challengeBorder: '#F2D28B',
  challengeDot: '#D9931E',

  // Gentle notice (e.g. OOV / spell-check)
  warningSoft: '#FEF5E1',
  warningBorder: '#F0D395',
  warningText: '#7A510A',

  // Subtle error text (only for inline technical TTS error)
  errorText: '#B4433E',
} as const;

export interface DifficultyDisplayMeta {
  label: string;
  accessibilityLabel: string;
  icon: 'leaf-outline' | 'layers-outline' | 'star-outline';
  bars: 1 | 2 | 3;
  barColor: string;
  bg: string;
  border: string;
  color: string;
}

/**
 * Maps ML backend difficulty predictions (Easy / Medium / Hard) to calm,
 * encouraging Sinhala labels and accessible icons. Does NOT alter the
 * underlying classification.
 */
export function getDifficultyMeta(level: DifficultyLevel | string): DifficultyDisplayMeta {
  switch (level) {
    case 'Easy':
      return {
        label: 'පහසු',
        accessibilityLabel: 'දුෂ්කරතා මට්ටම: පහසු',
        icon: 'leaf-outline',
        bars: 1,
        barColor: M2Colors.primary,
        bg: M2Colors.primarySoft,
        border: M2Colors.primaryBorder,
        color: M2Colors.primary,
      };
    case 'Hard':
      return {
        label: 'අභියෝගයක්',
        accessibilityLabel: 'දුෂ්කරතා මට්ටම: අභියෝගයක්',
        icon: 'star-outline',
        bars: 3,
        barColor: M2Colors.challengeDot,
        bg: M2Colors.challengeSoft,
        border: M2Colors.challengeBorder,
        color: M2Colors.challenge,
      };
    case 'Medium':
    default:
      return {
        label: 'මධ්‍යම',
        accessibilityLabel: 'දුෂ්කරතා මට්ටම: මධ්‍යම',
        icon: 'layers-outline',
        bars: 2,
        barColor: M2Colors.audio,
        bg: M2Colors.mediumSoft,
        border: M2Colors.mediumBorder,
        color: M2Colors.medium,
      };
  }
}

export const M2StepMeta = {
  0: {
    label: 'තනිව කියවීම',
    icon: 'book-outline' as const,
    accent: M2Colors.primary,
    softBg: M2Colors.primarySoft,
  },
  1: {
    label: 'වචන දෙස බලමු',
    icon: 'sunny-outline' as const,
    accent: M2Colors.focusText,
    softBg: M2Colors.focusSoft,
  },
  2: {
    label: 'අකුරු වෙන් කරමු',
    icon: 'grid-outline' as const,
    accent: M2Colors.primary,
    softBg: M2Colors.primarySoft,
  },
  3: {
    label: 'අසා කියවමු',
    icon: 'volume-high-outline' as const,
    accent: M2Colors.audio,
    softBg: M2Colors.audioSoft,
  },
  4: {
    label: 'සරලව කියවමු',
    icon: 'sparkles-outline' as const,
    accent: M2Colors.primary,
    softBg: M2Colors.primarySoft,
  },
} as const;

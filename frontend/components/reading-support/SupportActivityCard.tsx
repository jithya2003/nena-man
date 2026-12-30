/**
 * nena-man · frontend/components/reading-support/SupportActivityCard.tsx
 * Interactive, single-surface content views rendered INSIDE the adaptive reading card
 * for Module 2 Progressive Reading Support (eliminating duplicate sentences!):
 *   Level 1: Focus Highlight (වචන දෙස බලමු / අකුරෙන් අකුර බලමු) — tap-to-focus + prev/next controls
 *   Level 2: Akuru / Syllable Split (අකුරු වෙන් කරමු) — spaced orthographic units with gentle tap focus
 *   Level 3: Audio Support (අසා කියවමු) — reading text + play/stop/replay controls + gentle progress cue
 *   Level 4: AI Text Simplification (සරලව කියවමු) — simplified sentence as sole primary focus
 *
 * Strictly presentational: preserves all existing segmentation, highlighting,
 * audio playback, simplification outputs, and research data internally.
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import type { SplitWord } from '@/services/readingTextService';
import { M2Colors } from './tokens';
import { useReducedMotion } from './useReducedMotion';

// ── Level 1: Unified Reusable Highlight Tile & Automatic Sequential Cycling ───

interface HighlightTileProps {
  text: string;
  isFocused: boolean;
  reduceMotion: boolean;
}

/**
 * Shared rounded tile used identically for BOTH sentence words and individual
 * word graphemes (including two-letter words). Highlighting applies ONLY to
 * the tile background & border — text colour, size, weight, opacity, and
 * layout geometry remain strictly identical in both states.
 */
function HighlightTile({ text, isFocused, reduceMotion }: HighlightTileProps) {
  const highlightOpacity = useRef(new Animated.Value(isFocused ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      highlightOpacity.setValue(isFocused ? 1 : 0);
      return;
    }
    Animated.timing(highlightOpacity, {
      toValue: isFocused ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [isFocused, reduceMotion, highlightOpacity]);

  return (
    <View
      accessibilityLabel={text}
      accessibilityState={{ selected: isFocused }}
      style={styles.highlightTile}
    >
      {/* Gentle animated amber overlay strictly behind text (never alters text colour/size) */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.highlightTileOverlay,
          { opacity: highlightOpacity },
        ]}
      />
      <AppText
        size="xl"
        weight="extrabold"
        color="#172820"
        style={styles.sinhalaDisplay}
      >
        {text}
      </AppText>
    </View>
  );
}

interface WordFocusCardProps {
  isWord: boolean;
  graphemes: string[];
  highlightUnits: string[];
  activeHighlightIndex: number;
}

export function WordFocusCard({
  isWord,
  graphemes,
  highlightUnits,
  activeHighlightIndex,
}: WordFocusCardProps) {
  const reduceMotion = useReducedMotion();
  const items = isWord ? graphemes : highlightUnits;
  const total = items.length;
  const safeIdx = total > 0 ? activeHighlightIndex % total : 0;

  return (
    <View style={styles.surfaceWrap}>
      <View style={styles.tilesRow}>
        {items.map((unit, idx) => (
          <HighlightTile
            key={`${isWord ? 'akuru' : 'unit'}-${idx}`}
            text={unit}
            isFocused={idx === safeIdx}
            reduceMotion={reduceMotion}
          />
        ))}
      </View>
    </View>
  );
}

// ── Level 2: Akuru / Syllable Split (with gentle tap-to-focus emphasis) ───────

interface SyllableSplitCardProps {
  isMultiWord: boolean;
  segmentedWords: SplitWord[];
  fallbackParts: string[];
}

export function SyllableSplitCard({
  isMultiWord,
  segmentedWords,
  fallbackParts,
}: SyllableSplitCardProps) {
  const [focusedKey, setFocusedKey] = useState<string | null>(null);

  return (
    <View style={[styles.surfaceWrap, styles.calmGreenSurface]}>
      {isMultiWord ? (
        <View style={styles.sentenceGroups}>
          {segmentedWords.map((wordGroup, wIdx) => (
            <View key={`word-${wIdx}-${wordGroup.word}`} style={styles.wordGroup}>
              <View style={styles.wordPartsRow}>
                {wordGroup.parts.map((part, pIdx) => {
                  const key = `${wIdx}-${pIdx}`;
                  const isFocused = focusedKey === key;
                  return (
                    <TouchableOpacity
                      key={`part-${key}`}
                      activeOpacity={0.8}
                      onPress={() => setFocusedKey(isFocused ? null : key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isFocused }}
                      accessibilityLabel={part}
                      style={[styles.syllableChip, isFocused && styles.syllableChipFocused]}
                    >
                      <AppText
                        size="lg"
                        weight="extrabold"
                        color={isFocused ? M2Colors.focusText : M2Colors.primary}
                        style={styles.syllableText}
                      >
                        {part}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <AppText size="xs" weight="semibold" color={M2Colors.textSecondary}>
                {wordGroup.word}
              </AppText>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.singlePartsRow}>
          {fallbackParts.map((part, i) => {
            const key = `single-${i}`;
            const isFocused = focusedKey === key;
            return (
              <TouchableOpacity
                key={`split-${key}`}
                activeOpacity={0.8}
                onPress={() => setFocusedKey(isFocused ? null : key)}
                accessibilityRole="button"
                accessibilityState={{ selected: isFocused }}
                accessibilityLabel={part}
                style={[styles.syllableChip, isFocused && styles.syllableChipFocused]}
              >
                <AppText
                  size="xl"
                  weight="extrabold"
                  color={isFocused ? M2Colors.focusText : M2Colors.primary}
                  style={styles.syllableText}
                >
                  {part}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

// ── Level 3: Audio Support (reading text + play/stop/replay + gentle pulse) ───

interface AudioSupportCardProps {
  readingText: string;
  audioAssistance: boolean;
  isPlaying: boolean;
  playingLabel: string;
  audioOffLabel: string;
  ttsError: string | null;
  onPlay: () => void;
  onStop?: () => void;
}

export function AudioSupportCard({
  readingText,
  audioAssistance,
  isPlaying,
  playingLabel,
  audioOffLabel,
  ttsError,
  onPlay,
  onStop,
}: AudioSupportCardProps) {
  const reduceMotion = useReducedMotion();
  const pulseAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (!isPlaying || reduceMotion) {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(isPlaying ? 1 : 0.35);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isPlaying, reduceMotion, pulseAnim]);

  return (
    <View style={[styles.surfaceWrap, styles.calmBlueSurface]}>
      <AppText
        size="xxl"
        weight="extrabold"
        color={M2Colors.text}
        align="center"
        style={styles.sinhalaMain}
      >
        {readingText}
      </AppText>

      {audioAssistance ? (
        <View style={styles.audioControlsCol}>
          <View style={styles.audioBtnRow}>
            <TouchableOpacity
              style={[styles.audioPlayBtn, isPlaying && styles.audioPlayBtnActive]}
              onPress={isPlaying && onStop ? onStop : onPlay}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityState={{ busy: isPlaying }}
              accessibilityLabel={isPlaying ? 'නවත්වන්න' : 'හඬ අසමු'}
            >
              <Ionicons
                name={isPlaying ? 'stop-circle-outline' : 'volume-high'}
                size={22}
                color="#FFFFFF"
              />
              <AppText size="md" weight="extrabold" color="#FFFFFF">
                {isPlaying ? playingLabel : 'හඬ අසමු'}
              </AppText>
            </TouchableOpacity>

            {isPlaying && (
              <TouchableOpacity
                style={styles.replayBtn}
                onPress={onPlay}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel="නැවත අසමු"
              >
                <Ionicons name="refresh" size={20} color={M2Colors.audio} />
              </TouchableOpacity>
            )}
          </View>

          {/* Subtle playback activity bar (no flashing, respects reduced motion) */}
          <View style={styles.audioProgressTrack}>
            <Animated.View
              style={[
                styles.audioProgressFill,
                {
                  width: isPlaying ? '100%' : '0%',
                  opacity: isPlaying ? pulseAnim : 0,
                },
              ]}
            />
          </View>

          {ttsError && (
            <AppText size="xs" color={M2Colors.errorText} weight="bold" align="center">
              {ttsError}
            </AppText>
          )}
        </View>
      ) : (
        <AppText size="sm" weight="semibold" color={M2Colors.textSecondary} align="center">
          {audioOffLabel}
        </AppText>
      )}
    </View>
  );
}

// ── Level 4: AI Text Simplification (simplified text as sole primary focus) ───

interface SimplificationCardProps {
  originalText: string;
  simplifiedText: string | null | undefined;
  isSimpAvailable: boolean;
  simplificationNeeded: boolean;
}

export function SimplificationCard({
  originalText,
  simplifiedText,
  isSimpAvailable,
  simplificationNeeded,
}: SimplificationCardProps) {
  const showSimplified = Boolean(isSimpAvailable && simplifiedText);

  return (
    <View style={[styles.surfaceWrap, showSimplified && styles.calmGreenSurface]}>
      <AppText
        size="xxl"
        weight="extrabold"
        color={showSimplified ? M2Colors.primaryDark : M2Colors.text}
        align="center"
        style={styles.sinhalaMain}
      >
        {showSimplified ? simplifiedText : originalText}
      </AppText>

      {!showSimplified && (
        <View style={styles.simpNoticeRow}>
          <Ionicons name="information-circle-outline" size={16} color={M2Colors.textSecondary} />
          <AppText size="xs" color={M2Colors.textSecondary} align="center">
            {simplificationNeeded
              ? 'සරල පාඨයක් දැන් ලබා ගත නොහැක.'
              : 'මෙම පාඨය දැනටමත් පහසුයි.'}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  surfaceWrap: {
    backgroundColor: '#E4F3E9',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    minHeight: 112,
  },
  calmGreenSurface: {
    backgroundColor: '#E4F3E9',
  },
  calmBlueSurface: {
    backgroundColor: M2Colors.audioSoft,
  },
  sinhalaMain: {
    lineHeight: 44,
    letterSpacing: 0.4,
  },
  sinhalaDisplay: {
    lineHeight: 40,
    letterSpacing: 0.3,
  },
  // Level 1: Unified rounded tile style for BOTH sentence words and individual word units
  tilesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    width: '100%',
  },
  highlightTile: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#CDE4D5',
    minWidth: 48,
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  highlightTileOverlay: {
    position: 'absolute',
    top: -2,
    right: -2,
    bottom: -2,
    left: -2,
    borderRadius: 14,
    backgroundColor: '#FFE29A',
    borderWidth: 2,
    borderColor: '#E6B13D',
  },
  // Level 2: Akuru / Syllable Split
  sentenceGroups: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    columnGap: 20,
    rowGap: 14,
    alignItems: 'flex-start',
    width: '100%',
  },
  wordGroup: {
    alignItems: 'center',
    gap: 6,
  },
  wordPartsRow: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: 5,
  },
  singlePartsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  syllableChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: M2Colors.primaryBorder,
    minWidth: 42,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syllableChipFocused: {
    backgroundColor: M2Colors.focusSoft,
    borderColor: M2Colors.focus,
    borderWidth: 2,
  },
  syllableText: {
    lineHeight: 28,
  },
  // Level 3: Audio Support
  audioControlsCol: {
    width: '100%',
    gap: 10,
    alignItems: 'center',
  },
  audioBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
    justifyContent: 'center',
  },
  audioPlayBtn: {
    flex: 1,
    maxWidth: 260,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: M2Colors.audio,
    borderBottomWidth: 3,
    borderBottomColor: M2Colors.audioDark,
    borderRadius: 16,
    minHeight: 50,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  audioPlayBtnActive: {
    backgroundColor: M2Colors.audioDark,
  },
  replayBtn: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: M2Colors.audioBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioProgressTrack: {
    width: '100%',
    maxWidth: 260,
    height: 4,
    borderRadius: 2,
    backgroundColor: M2Colors.audioBorder,
    overflow: 'hidden',
  },
  audioProgressFill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: M2Colors.audio,
  },
  // Level 4: AI Text Simplification
  simpNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});

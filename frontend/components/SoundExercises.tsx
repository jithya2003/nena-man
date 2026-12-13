/**
 * nena-man · frontend/components/SoundExercises.tsx
 * The exercises inside a sound lesson. Pictures carry every task, so they also work on a
 * device with no Sinhala voice: the child says the words aloud.
 */

import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemeColors, ThemeRadius, ThemeSpacing } from '@/constants/theme';
import { SoundStep, SoundWord, spell } from '@/constants/soundLessons';
import AppText from '@/components/AppText';
import { Glyph, Tile, useSingleChoice } from '@/components/LetterExercises';
import type { StepHandlers } from '@/components/PictureLessonScreen';

type Step<T extends SoundStep['type']> = Extract<SoundStep, { type: T }>;

interface ExerciseProps<T extends SoundStep['type']> extends StepHandlers {
  step: Step<T>;
}

/** The word with its first or last part in green. */
function MarkedWord({
  word,
  position,
  isLabel,
}: {
  word: SoundWord;
  position: 'first' | 'last';
  /** Small and fixed, to fit under a picture. */
  isLabel?: boolean;
}) {
  const markedIndex = position === 'first' ? 0 : word.parts.length - 1;
  return (
    <AppText size={28} weight="bold" align="center" style={isLabel && styles.label}>
      {word.parts.map((part, index) => (
        <AppText
          key={index}
          size={28}
          style={isLabel && styles.label}
          weight={index === markedIndex ? 'extrabold' : 'bold'}
          color={index === markedIndex ? ThemeColors.kidEmerald : ThemeColors.textPrimary}
        >
          {part}
        </AppText>
      ))}
    </AppText>
  );
}

/** One clap for each part of the word. */
export function ClapParts({ step, onCorrect, onSpeak }: ExerciseProps<'clap'>) {
  const { parts, picture } = step.word;
  const [claps, setClaps] = useState(0);
  const isDone = claps === parts.length;

  const handleClap = () => {
    if (isDone) return;
    setClaps(claps + 1);
    if (claps + 1 === parts.length) onCorrect();
    else onSpeak?.(parts[claps]);
  };

  return (
    <View style={styles.column}>
      <Glyph text={picture} size={96} />
      <View style={styles.partRow}>
        {parts.map((part, index) => (
          <View key={index} style={[styles.part, index < claps && styles.partFilled]}>
            <Glyph text={index < claps ? part : ' '} size={32} color={ThemeColors.kidEmerald} />
          </View>
        ))}
      </View>
      <TouchableOpacity
        style={[styles.clapButton, isDone && styles.clapButtonDone]}
        onPress={handleClap}
        disabled={isDone}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel="අත්පුඩි ගහන්න"
      >
        <Glyph text="👏" size={64} />
      </TouchableOpacity>
    </View>
  );
}

/** Find the picture whose first or last sound is the same. */
export function MatchSound({ step, onCorrect, onWrong, onSpeak }: ExerciseProps<'matchSound'>) {
  const { choose, stateOf } = useSingleChoice(onCorrect, onWrong);
  return (
    <View style={styles.column}>
      <TouchableOpacity
        style={styles.target}
        onPress={() => onSpeak?.(spell(step.word))}
        disabled={!onSpeak}
        accessibilityLabel={spell(step.word)}
      >
        <Glyph text={step.word.picture} size={76} />
        <MarkedWord word={step.word} position={step.position} />
      </TouchableOpacity>
      <View style={styles.optionRow}>
        {step.options.map((option) => {
          const word = spell(option);
          const isRight = option === step.answer;
          const state = stateOf(word, isRight);
          return (
            <Tile
              key={word}
              state={state}
              label={word}
              onPress={() => {
                // The right word is read out with the praise
                if (!isRight) onSpeak?.(word);
                choose(word, isRight);
              }}
            >
              <Glyph text={option.picture} size={48} />
              {state === 'correct' ? (
                <MarkedWord word={option} position={step.position} isLabel />
              ) : (
                <AppText weight="bold" align="center" style={styles.label}>
                  {word}
                </AppText>
              )}
            </Tile>
          );
        })}
      </View>
    </View>
  );
}

/** Tap the parts in order to make the word. */
export function BuildWord({ step, onCorrect, onWrong, onSpeak }: ExerciseProps<'build'>) {
  const { parts, picture } = step.word;
  const [used, setUsed] = useState<number[]>([]);

  const handlePress = (index: number) => {
    const isRight = step.tiles[index] === parts[used.length];
    if (!isRight) {
      onSpeak?.(step.tiles[index]);
      onWrong();
      return;
    }
    setUsed([...used, index]);
    if (used.length + 1 === parts.length) onCorrect();
    else onSpeak?.(step.tiles[index]);
  };

  return (
    <View style={styles.column}>
      <Glyph text={picture} size={96} />
      <View style={styles.partRow}>
        {parts.map((part, index) => (
          <View key={index} style={[styles.part, index < used.length && styles.partFilled]}>
            <Glyph
              text={index < used.length ? part : ' '}
              size={32}
              color={ThemeColors.kidEmerald}
            />
          </View>
        ))}
      </View>
      <View style={styles.optionRow}>
        {step.tiles.map((tile, index) => (
          <Tile
            key={index}
            state={used.includes(index) ? 'wrong' : 'idle'}
            label={tile}
            onPress={() => handlePress(index)}
          >
            <Glyph text={tile} size={40} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

/** Read the word and choose its picture. Nothing is read aloud until it is answered. */
export function ReadWord({ step, onCorrect, onWrong }: ExerciseProps<'read'>) {
  const { choose, stateOf } = useSingleChoice(onCorrect, onWrong);
  return (
    <View style={styles.column}>
      <View style={styles.partRow}>
        {step.word.parts.map((part, index) => (
          <View key={index} style={[styles.part, styles.readPart]}>
            <Glyph text={part} size={44} />
          </View>
        ))}
      </View>
      <View style={styles.optionRow}>
        {step.options.map((option) => {
          const word = spell(option);
          const isRight = option === step.word;
          return (
            <Tile
              key={word}
              state={stateOf(word, isRight)}
              label={word}
              onPress={() => choose(word, isRight)}
            >
              <Glyph text={option.picture} size={56} />
            </Tile>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    width: '100%',
    alignItems: 'center',
    gap: ThemeSpacing.lg,
  },
  optionRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
  },
  label: {
    fontSize: 16,
    lineHeight: 26,
    letterSpacing: 0,
  },
  target: {
    minWidth: 168,
    alignItems: 'center',
    paddingHorizontal: ThemeSpacing.lg,
    paddingVertical: ThemeSpacing.md,
    borderRadius: ThemeRadius.xl,
    borderWidth: 4,
    borderColor: '#A7F3D0',
    backgroundColor: ThemeColors.kidEmeraldLight,
  },
  partRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
  },
  part: {
    minWidth: 56,
    minHeight: 60,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ThemeSpacing.xs,
    borderRadius: ThemeRadius.md,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: ThemeColors.kidHoney,
    backgroundColor: ThemeColors.kidHoneyLight,
  },
  partFilled: {
    borderStyle: 'solid',
    borderColor: ThemeColors.kidEmerald,
    backgroundColor: '#D1FAE5',
  },
  readPart: {
    minHeight: 84,
    minWidth: 72,
    borderStyle: 'solid',
    borderColor: '#FDE68A',
    backgroundColor: ThemeColors.kidCream,
  },
  clapButton: {
    width: 128,
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 64,
    borderBottomWidth: 8,
    borderBottomColor: ThemeColors.kidHoneyDark,
    backgroundColor: ThemeColors.kidHoney,
  },
  clapButtonDone: {
    opacity: 0.4,
  },
});

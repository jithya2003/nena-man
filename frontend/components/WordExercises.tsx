/**
 * nena-man · frontend/components/WordExercises.tsx
 * The exercises inside a word lesson.
 */

import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemeColors, ThemeRadius, ThemeSpacing } from '@/constants/theme';
import { LessonWord, spellWord, WordStep } from '@/constants/wordLessons';
import AppText from '@/components/AppText';
import { Glyph, MatchPairs, Tile, useSingleChoice } from '@/components/LetterExercises';
import type { StepHandlers } from '@/components/PictureLessonScreen';

type Step<T extends WordStep['type']> = Extract<WordStep, { type: T }>;

interface ExerciseProps<T extends WordStep['type']> extends StepHandlers {
  step: Step<T>;
}

/** The word with the part this lesson practises in green. */
function PractisedWord({ word }: { word: LessonWord }) {
  return (
    <AppText weight="extrabold" style={styles.meetWord}>
      {word.parts.map((part, index) => (
        <AppText
          key={index}
          weight="extrabold"
          style={styles.meetWord}
          color={index === word.gap ? ThemeColors.kidEmerald : ThemeColors.textPrimary}
        >
          {part}
        </AppText>
      ))}
    </AppText>
  );
}

export function MeetWords({ step, onSpeak }: ExerciseProps<'meet'>) {
  return (
    <View style={styles.list}>
      {step.words.map((word) => (
        <TouchableOpacity
          key={spellWord(word)}
          style={styles.meetRow}
          onPress={() => onSpeak?.(spellWord(word))}
          disabled={!onSpeak}
          accessibilityLabel={spellWord(word)}
        >
          <View style={styles.meetPicture}>
            <Glyph text={word.picture} size={60} />
          </View>
          <PractisedWord word={word} />
        </TouchableOpacity>
      ))}
    </View>
  );
}

/** See the picture, choose its word from words that look similar. */
export function PickWord({ step, onCorrect, onWrong }: ExerciseProps<'pickWord'>) {
  const { choose, stateOf } = useSingleChoice(onCorrect, onWrong);
  const answer = spellWord(step.word);
  return (
    <View style={styles.column}>
      <Glyph text={step.word.picture} size={72} />
      <View style={styles.list}>
        {step.options.map((option) => (
          <Tile
            key={option}
            isWide
            isShort
            state={stateOf(option, option === answer)}
            label={option}
            onPress={() => choose(option, option === answer)}
          >
            <Glyph text={option} size={34} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

/** Choose the missing part. The choices differ mostly by their vowel sign. */
export function FillPart({ step, onCorrect, onWrong }: ExerciseProps<'fillPart'>) {
  const { choose, stateOf } = useSingleChoice(onCorrect, onWrong);
  const { parts, gap, picture } = step.word;
  const isSolved = stateOf(parts[gap], true) === 'correct';
  return (
    <View style={styles.column}>
      <Glyph text={picture} size={96} />
      <View style={styles.partRow}>
        {parts.map((part, index) =>
          index === gap ? (
            <View key={index} style={[styles.gap, isSolved && styles.gapFilled]}>
              <Glyph text={isSolved ? part : ' '} size={40} color={ThemeColors.kidEmerald} />
            </View>
          ) : (
            <Glyph key={index} text={part} size={40} />
          )
        )}
      </View>
      <View style={styles.optionRow}>
        {step.options.map((option) => (
          <Tile
            key={option}
            state={stateOf(option, option === parts[gap])}
            label={option}
            onPress={() => choose(option, option === parts[gap])}
          >
            <Glyph text={option} size={44} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

export function MatchWords({ step, onCorrect, onWrong }: ExerciseProps<'match'>) {
  const pairs = step.right.map((word) => ({
    letter: spellWord(word),
    word: spellWord(word),
    picture: word.picture,
  }));
  return (
    <MatchPairs
      step={{ type: 'match', letters: step.left, pairs }}
      textSize={32}
      onCorrect={onCorrect}
      onWrong={onWrong}
    />
  );
}

/** Read the whole word, then choose its picture. */
export function ReadWholeWord({ step, onCorrect, onWrong }: ExerciseProps<'read'>) {
  const { choose, stateOf } = useSingleChoice(onCorrect, onWrong);
  return (
    <View style={styles.column}>
      <View style={styles.readCard}>
        <Glyph text={spellWord(step.word)} size={56} />
      </View>
      <View style={styles.optionRow}>
        {step.options.map((option) => {
          const word = spellWord(option);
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
  list: {
    width: '100%',
    gap: ThemeSpacing.sm,
  },
  meetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.lg,
    paddingHorizontal: ThemeSpacing.lg,
    paddingVertical: ThemeSpacing.sm,
    borderRadius: ThemeRadius.lg,
    borderWidth: 2,
    borderColor: '#A7F3D0',
    backgroundColor: ThemeColors.kidEmeraldLight,
  },
  meetPicture: {
    width: 84,
    alignItems: 'center',
  },
  meetWord: {
    fontSize: 36,
    lineHeight: 52,
    letterSpacing: 0,
  },
  partRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.xs,
  },
  gap: {
    minWidth: 68,
    minHeight: 68,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ThemeSpacing.xs,
    borderRadius: ThemeRadius.md,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: ThemeColors.kidHoney,
    backgroundColor: ThemeColors.kidHoneyLight,
  },
  gapFilled: {
    borderStyle: 'solid',
    borderColor: ThemeColors.kidEmerald,
    backgroundColor: '#D1FAE5',
  },
  optionRow: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
  },
  readCard: {
    minWidth: 200,
    alignItems: 'center',
    paddingHorizontal: ThemeSpacing.lg,
    paddingVertical: ThemeSpacing.md,
    borderRadius: ThemeRadius.xl,
    borderWidth: 3,
    borderColor: '#FDE68A',
    backgroundColor: ThemeColors.kidCream,
  },
});

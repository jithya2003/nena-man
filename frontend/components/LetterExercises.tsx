/**
 * nena-man · frontend/components/LetterExercises.tsx
 * The exercises inside a letter lesson. A wrong tap only fades that choice, so the
 * child can keep trying.
 */

import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemeColors, ThemeRadius, ThemeSpacing } from '@/constants/theme';
import type { LessonStep, PictureWord } from '@/constants/letterLessons';
import AppText from '@/components/AppText';

type Step<T extends LessonStep['type']> = Extract<LessonStep, { type: T }>;

interface ExerciseProps<T extends LessonStep['type']> {
  step: Step<T>;
  onCorrect: () => void;
  onWrong: () => void;
}

type TileState = 'idle' | 'selected' | 'correct' | 'wrong';

/** Fixed size, so pictures and big letters always fit their tile. */
export function Glyph({ text, size, color }: { text: string; size: number; color?: string }) {
  return (
    <AppText
      weight="extrabold"
      align="center"
      color={color}
      style={{ fontSize: size, lineHeight: Math.round(size * 1.35), letterSpacing: 0 }}
    >
      {text}
    </AppText>
  );
}

interface TileProps {
  state: TileState;
  label: string;
  onPress: () => void;
  isWide?: boolean;
  isShort?: boolean;
  children: React.ReactNode;
}

export function Tile({ state, label, onPress, isWide, isShort, children }: TileProps) {
  return (
    <TouchableOpacity
      style={[
        styles.tile,
        isWide && styles.tileWide,
        isShort && styles.tileShort,
        state === 'selected' && styles.tileSelected,
        state === 'correct' && styles.tileCorrect,
        state === 'wrong' && styles.tileWrong,
      ]}
      onPress={onPress}
      disabled={state === 'correct' || state === 'wrong'}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: state === 'selected' }}
    >
      {children}
    </TouchableOpacity>
  );
}

/** The word with its first letter in green. */
function WordWithLetter({ word }: { word: string }) {
  return (
    <AppText size="xl" weight="bold" align="center">
      <AppText size="xl" weight="extrabold" color={ThemeColors.kidEmerald}>
        {word[0]}
      </AppText>
      {word.slice(1)}
    </AppText>
  );
}

interface MeetLetterProps {
  step: Step<'meet'>;
  /** Missing when sound is off or the device has no Sinhala voice. */
  onSpeak?: (text: string) => void;
}

export function MeetLetter({ step, onSpeak }: MeetLetterProps) {
  return (
    <View style={styles.column}>
      <TouchableOpacity
        style={styles.bigLetter}
        onPress={() => onSpeak?.(step.letter)}
        disabled={!onSpeak}
        accessibilityLabel={step.letter}
      >
        <Glyph text={step.letter} size={92} color={ThemeColors.kidEmerald} />
      </TouchableOpacity>
      <View style={styles.row}>
        {step.words.map((item) => (
          <TouchableOpacity
            key={item.word}
            style={[styles.tile, styles.meetTile]}
            onPress={() => onSpeak?.(item.word)}
            disabled={!onSpeak}
            accessibilityLabel={item.word}
          >
            <Glyph text={item.picture} size={64} />
            <WordWithLetter word={item.word} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export function useSingleChoice(onCorrect: () => void, onWrong: () => void) {
  const [tapped, setTapped] = useState<string[]>([]);
  const [isDone, setIsDone] = useState(false);

  const choose = (choice: string, isRight: boolean) => {
    if (isDone) return;
    setTapped((prev) => [...prev, choice]);
    if (isRight) {
      setIsDone(true);
      onCorrect();
    } else {
      onWrong();
    }
  };
  const stateOf = (choice: string, isRight: boolean): TileState =>
    tapped.includes(choice) ? (isRight ? 'correct' : 'wrong') : 'idle';

  return { choose, stateOf };
}

export function PickPicture({ step, onCorrect, onWrong }: ExerciseProps<'pickPicture'>) {
  const { choose, stateOf } = useSingleChoice(onCorrect, onWrong);
  const isRight = (option: PictureWord) => option.word === step.answer.word;
  return (
    <View style={styles.column}>
      <View style={styles.bigLetter}>
        <Glyph text={step.letter} size={92} color={ThemeColors.kidEmerald} />
      </View>
      <View style={styles.row}>
        {step.options.map((option) => (
          <Tile
            key={option.word}
            state={stateOf(option.word, isRight(option))}
            label={option.word}
            onPress={() => choose(option.word, isRight(option))}
          >
            <Glyph text={option.picture} size={56} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

export function PickLetter({ step, onCorrect, onWrong }: ExerciseProps<'pickLetter'>) {
  const { choose, stateOf } = useSingleChoice(onCorrect, onWrong);
  const isSolved = stateOf(step.letter, true) === 'correct';
  return (
    <View style={styles.column}>
      <View style={styles.pictureCard}>
        <Glyph text={step.answer.picture} size={96} />
        <View style={styles.wordRow}>
          <View style={[styles.letterGap, isSolved && styles.letterGapFilled]}>
            <Glyph text={isSolved ? step.letter : ' '} size={32} color={ThemeColors.kidEmerald} />
          </View>
          <Glyph text={step.answer.word.slice(1)} size={32} />
        </View>
      </View>
      <View style={styles.row}>
        {step.options.map((option) => (
          <Tile
            key={option}
            state={stateOf(option, option === step.letter)}
            label={option}
            onPress={() => choose(option, option === step.letter)}
          >
            <Glyph text={option} size={48} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

export function FindLetter({ step, onCorrect, onWrong }: ExerciseProps<'findLetter'>) {
  const [tapped, setTapped] = useState<number[]>([]);
  const total = step.tiles.filter((tile) => tile === step.letter).length;
  const found = tapped.filter((index) => step.tiles[index] === step.letter).length;

  const handlePress = (index: number) => {
    if (found === total || tapped.includes(index)) return;
    setTapped([...tapped, index]);
    if (step.tiles[index] !== step.letter) onWrong();
    else if (found + 1 === total) onCorrect();
  };

  return (
    <View style={styles.column}>
      <View style={styles.targetRow}>
        <View style={styles.targetLetter}>
          <Glyph text={step.letter} size={56} color={ThemeColors.kidEmerald} />
        </View>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.dot, i < found && styles.dotFilled]} />
        ))}
      </View>
      <View style={styles.row}>
        {step.tiles.map((tile, index) => (
          <Tile
            key={index}
            state={!tapped.includes(index) ? 'idle' : tile === step.letter ? 'correct' : 'wrong'}
            label={tile}
            onPress={() => handlePress(index)}
          >
            <Glyph text={tile} size={48} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

export function MatchPairs({
  step,
  textSize = 48,
  onCorrect,
  onWrong,
}: ExerciseProps<'match'> & { textSize?: number }) {
  const [letter, setLetter] = useState<string | null>(null);
  const [picture, setPicture] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);

  /** A letter or a picture can be tapped first. Both are identified by their letter. */
  const select = (nextLetter: string | null, nextPicture: string | null) => {
    if (!nextLetter || !nextPicture) {
      setLetter(nextLetter);
      setPicture(nextPicture);
      return;
    }
    setLetter(null);
    setPicture(null);
    if (nextLetter !== nextPicture) {
      onWrong();
      return;
    }
    setMatched([...matched, nextLetter]);
    if (matched.length + 1 === step.pairs.length) onCorrect();
  };
  const stateOf = (id: string, selected: string | null): TileState =>
    matched.includes(id) ? 'correct' : selected === id ? 'selected' : 'idle';

  return (
    <View style={styles.matchRow}>
      <View style={styles.matchColumn}>
        {step.letters.map((id) => (
          <Tile
            key={id}
            isWide
            state={stateOf(id, letter)}
            label={id}
            onPress={() => select(id, picture)}
          >
            <Glyph text={id} size={textSize} />
          </Tile>
        ))}
      </View>
      <View style={styles.matchColumn}>
        {step.pairs.map((pair) => (
          <Tile
            key={pair.letter}
            isWide
            state={stateOf(pair.letter, picture)}
            label={pair.word}
            onPress={() => select(letter, pair.letter)}
          >
            <Glyph text={pair.picture} size={52} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    width: '100%',
    alignItems: 'center',
    gap: ThemeSpacing.xl,
  },
  row: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
  },
  tile: {
    width: 100,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ThemeRadius.lg,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.card,
  },
  tileWide: {
    width: '100%',
  },
  tileShort: {
    height: 68,
  },
  tileSelected: {
    borderColor: ThemeColors.kidSky,
    backgroundColor: ThemeColors.kidSkyLight,
  },
  tileCorrect: {
    borderColor: ThemeColors.kidEmerald,
    backgroundColor: '#D1FAE5',
  },
  tileWrong: {
    borderBottomWidth: 2,
    opacity: 0.3,
  },
  meetTile: {
    width: 156,
    height: 'auto',
    minHeight: 156,
    paddingHorizontal: ThemeSpacing.xs,
    paddingVertical: ThemeSpacing.sm,
  },
  bigLetter: {
    width: 168,
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 84,
    borderWidth: 4,
    borderColor: '#A7F3D0',
    backgroundColor: ThemeColors.kidEmeraldLight,
  },
  pictureCard: {
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  wordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.xs,
  },
  letterGap: {
    minWidth: 52,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ThemeRadius.sm,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: ThemeColors.kidHoney,
    backgroundColor: ThemeColors.kidHoneyLight,
  },
  letterGapFilled: {
    borderStyle: 'solid',
    borderColor: ThemeColors.kidEmerald,
    backgroundColor: '#D1FAE5',
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  targetLetter: {
    width: 100,
    height: 100,
    marginRight: ThemeSpacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#A7F3D0',
    backgroundColor: ThemeColors.kidEmeraldLight,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: ThemeColors.border,
    backgroundColor: ThemeColors.card,
  },
  dotFilled: {
    borderColor: ThemeColors.kidEmerald,
    backgroundColor: ThemeColors.kidEmerald,
  },
  matchRow: {
    width: '100%',
    flexDirection: 'row',
    gap: ThemeSpacing.lg,
  },
  matchColumn: {
    flex: 1,
    gap: ThemeSpacing.md,
  },
});

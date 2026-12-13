/**
 * nena-man · frontend/components/SentenceExercises.tsx
 * The exercises inside a sentence lesson, including reading aloud.
 */

import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, ThemeRadius, ThemeSpacing } from '@/constants/theme';
import { scene, SentenceStep } from '@/constants/sentenceLessons';
import AppText from '@/components/AppText';
import { Glyph, Tile, useSingleChoice } from '@/components/LetterExercises';
import type { StepHandlers } from '@/components/PictureLessonScreen';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import { CheckedWord, checkSpeech } from '@/services/speechCheckService';

type Step<T extends SentenceStep['type']> = Extract<SentenceStep, { type: T }>;

interface ExerciseProps<T extends SentenceStep['type']> extends StepHandlers {
  step: Step<T>;
}

/** The child can move on after this many tries, because recognition makes mistakes too. */
const TRIES_BEFORE_SKIP = 2;

type SpeakState =
  | 'ready'
  | 'starting'
  | 'recording'
  | 'checking'
  /** M1 checked it. */
  | 'checked'
  /** M1 is not available, so the child listens and decides. */
  | 'selfCheck'
  | 'done'
  | 'noMicrophone';

/** Read the words aloud, then see which ones were right. */
export function SpeakAloud({ step, onCorrect, onWrong, onSpeak, onSkip }: ExerciseProps<'speak'>) {
  const recorder = useVoiceRecorder();
  const [state, setState] = useState<SpeakState>('ready');
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [checked, setChecked] = useState<CheckedWord[] | null>(null);
  const [wrongTries, setWrongTries] = useState(0);
  const isMountedRef = useRef(true);
  const isSentence = step.words.length > 1;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleStart = async () => {
    setState('starting');
    setChecked(null);
    const hasStarted = await recorder.start();
    if (isMountedRef.current) setState(hasStarted ? 'recording' : 'noMicrophone');
  };

  const handleStop = async () => {
    setState('checking');
    const uri = await recorder.stop();
    const result = uri ? await checkSpeech(uri, step.words) : null;
    if (!isMountedRef.current) return;

    setAudioUri(uri);
    setChecked(result);
    if (!uri) {
      setState('noMicrophone');
    } else if (!result) {
      setState('selfCheck');
    } else if (result.every((word) => word.isRight)) {
      setState('done');
      onCorrect();
    } else {
      setState('checked');
      setWrongTries((tries) => tries + 1);
      onWrong();
    }
  };

  // Stops by itself if the child forgets to tap again
  const stopRef = useRef(handleStop);
  stopRef.current = handleStop;
  useEffect(() => {
    if (state !== 'recording') return;
    const timer = setTimeout(() => stopRef.current(), isSentence ? 12000 : 6000);
    return () => clearTimeout(timer);
  }, [state, isSentence]);

  const handleSelfRight = () => {
    setState('done');
    onCorrect();
  };

  const heard = checked?.map((word) => word.heard).filter(Boolean).join(' ');
  const showsMicButton = state !== 'selfCheck' && state !== 'done';
  const needsHint = state === 'checked' || state === 'selfCheck' || state === 'done';
  const canSkip = state === 'noMicrophone' || (state === 'checked' && wrongTries >= TRIES_BEFORE_SKIP);

  return (
    <View style={styles.column}>
      <View style={styles.readCard}>
        {needsHint && <Glyph text={step.picture} size={48} />}
        <View style={styles.wordRow}>
          {step.words.map((word, index) => {
            const result = checked?.[index];
            return (
              <View
                key={index}
                style={[
                  styles.word,
                  result && (result.isRight ? styles.wordRight : styles.wordAgain),
                ]}
              >
                <Glyph text={word} size={isSentence ? 34 : 56} />
                {result && (
                  <MaterialCommunityIcons
                    name={result.isRight ? 'check-circle' : 'refresh-circle'}
                    size={26}
                    color={result.isRight ? ThemeColors.kidEmerald : ThemeColors.kidHoneyDark}
                  />
                )}
              </View>
            );
          })}
        </View>
      </View>

      {state === 'checked' && (
        <View style={styles.heardRow}>
          <Glyph text="👂" size={26} />
          <AppText size="lg" weight="bold" style={styles.shrink}>
            {heard || 'ඇහුණේ නැහැ'}
          </AppText>
          {onSpeak && (
            <RoundButton
              icon="volume-high"
              label="අහන්න"
              onPress={() => onSpeak(step.words.join(' '))}
            />
          )}
        </View>
      )}

      {showsMicButton && (
        <View style={styles.micArea}>
          <TouchableOpacity
            style={[styles.mic, state === 'recording' && styles.micRecording]}
            onPress={state === 'recording' ? handleStop : handleStart}
            disabled={state === 'starting' || state === 'checking'}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={state === 'recording' ? 'නවත්වන්න' : 'කියන්න'}
          >
            {state === 'starting' || state === 'checking' ? (
              <ActivityIndicator size="large" color="#FFFFFF" />
            ) : (
              <MaterialCommunityIcons
                name={
                  state === 'recording'
                    ? 'stop'
                    : state === 'noMicrophone'
                      ? 'microphone-off'
                      : 'microphone'
                }
                size={64}
                color="#FFFFFF"
              />
            )}
          </TouchableOpacity>
          <AppText size="md" weight="bold" align="center" color={ThemeColors.textSecondary}>
            {state === 'recording'
              ? '🔴 අහගෙන ඉන්නවා'
              : state === 'checking'
                ? 'බලමු...'
                : state === 'noMicrophone'
                  ? 'මයික් එකට අවසර දෙන්න'
                  : 'තට්ටු කර කියවන්න'}
          </AppText>
        </View>
      )}

      {state === 'selfCheck' && audioUri && (
        <>
          <TouchableOpacity
            style={styles.listenButton}
            onPress={() => recorder.play(audioUri)}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="play" size={34} color="#FFFFFF" />
            <AppText size="lg" weight="extrabold" color="#FFFFFF">
              මගේ හඬ
            </AppText>
          </TouchableOpacity>
          <AppText size="lg" weight="bold">
            හරියට කිව්වද?
          </AppText>
          <View style={styles.optionRow}>
            <Tile isShort state="idle" label="ආයෙත්" onPress={handleStart}>
              <Glyph text="🔁" size={38} />
            </Tile>
            <Tile isShort state="idle" label="හරි" onPress={handleSelfRight}>
              <Glyph text="👍" size={38} />
            </Tile>
          </View>
        </>
      )}

      {canSkip && (
        <TouchableOpacity style={styles.skip} onPress={onSkip} accessibilityRole="button">
          <AppText size="md" weight="bold" color={ThemeColors.primary}>
            පස්සේ කරමු →
          </AppText>
        </TouchableOpacity>
      )}
    </View>
  );
}

function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      style={styles.roundButton}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <MaterialCommunityIcons name={icon} size={26} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

/** Tap the words in order to make the sentence. */
export function OrderWords({ step, onCorrect, onWrong, onSpeak }: ExerciseProps<'order'>) {
  const { words } = step.sentence;
  const [placed, setPlaced] = useState(0);

  const handlePress = (tile: string) => {
    if (tile !== words[placed]) {
      onWrong();
      return;
    }
    setPlaced(placed + 1);
    if (placed + 1 === words.length) onCorrect();
    else onSpeak?.(tile);
  };

  return (
    <View style={styles.column}>
      <Glyph text={scene(step.sentence)} size={72} />
      <View style={styles.wordRow}>
        {words.map((word, index) => (
          <View key={word} style={[styles.slot, index < placed && styles.wordRight]}>
            <Glyph text={index < placed ? word : ' '} size={24} color={ThemeColors.kidEmerald} />
          </View>
        ))}
      </View>
      <View style={styles.list}>
        {step.tiles.map((tile) => (
          <Tile
            key={tile}
            isWide
            isShort
            state={words.indexOf(tile) < placed ? 'wrong' : 'idle'}
            label={tile}
            onPress={() => handlePress(tile)}
          >
            <Glyph text={tile} size={30} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

/** Read the sentence and choose the picture that shows it. */
export function UnderstandSentence({ step, onCorrect, onWrong }: ExerciseProps<'understand'>) {
  const { choose, stateOf } = useSingleChoice(onCorrect, onWrong);
  return (
    <View style={styles.column}>
      <View style={styles.readCard}>
        <View style={styles.wordRow}>
          {step.sentence.words.map((word) => (
            <View key={word} style={styles.word}>
              <Glyph text={word} size={34} />
            </View>
          ))}
        </View>
      </View>
      <View style={styles.list}>
        {step.options.map((option) => (
          <Tile
            key={option}
            isWide
            isShort
            state={stateOf(option, option === step.answer)}
            label={option}
            onPress={() => choose(option, option === step.answer)}
          >
            <Glyph text={option} size={40} />
          </Tile>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shrink: {
    flexShrink: 1,
  },
  column: {
    width: '100%',
    alignItems: 'center',
    gap: ThemeSpacing.md,
  },
  list: {
    width: '100%',
    gap: ThemeSpacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: ThemeSpacing.md,
  },
  readCard: {
    width: '100%',
    alignItems: 'center',
    gap: ThemeSpacing.xs,
    padding: ThemeSpacing.md,
    borderRadius: ThemeRadius.xl,
    borderWidth: 3,
    borderColor: '#FDE68A',
    backgroundColor: ThemeColors.kidCream,
  },
  wordRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
  },
  word: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.xs,
    paddingHorizontal: ThemeSpacing.sm,
    borderRadius: ThemeRadius.md,
  },
  wordRight: {
    borderColor: ThemeColors.kidEmerald,
    borderStyle: 'solid',
    backgroundColor: '#D1FAE5',
  },
  wordAgain: {
    backgroundColor: ThemeColors.kidHoneyLight,
  },
  slot: {
    minWidth: 92,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ThemeSpacing.xs,
    borderRadius: ThemeRadius.md,
    borderWidth: 2.5,
    borderStyle: 'dashed',
    borderColor: ThemeColors.kidHoney,
    backgroundColor: ThemeColors.kidHoneyLight,
  },
  heardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ThemeColors.kidSky,
  },
  micArea: {
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  mic: {
    width: 124,
    height: 124,
    borderRadius: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 8,
    borderBottomColor: ThemeColors.kidSkyDark,
    backgroundColor: ThemeColors.kidSky,
  },
  micRecording: {
    borderBottomColor: ThemeColors.kidCoralDark,
    backgroundColor: ThemeColors.kidCoral,
  },
  listenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
    minHeight: 64,
    paddingHorizontal: ThemeSpacing.xl,
    borderRadius: ThemeRadius.kidButton,
    borderBottomWidth: 6,
    borderBottomColor: ThemeColors.kidSkyDark,
    backgroundColor: ThemeColors.kidSky,
  },
  skip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: ThemeSpacing.md,
  },
});

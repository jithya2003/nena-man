/**
 * nena-man · frontend/components/PictureLessonScreen.tsx
 * A path of short picture lessons. The letter and sound lessons share this screen and
 * bring their own steps and exercises.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { ThemeColors, ThemeRadius, ThemeSpacing } from '@/constants/theme';
import { CHARACTER_AVATAR_SOURCES } from '@/assets/avatars';
import AppText from '@/components/AppText';
import { useAuth } from '@/context/AuthContext';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { useChildStoreBase } from '@/store/childStore';
import { getCompletedStops, LessonPathName, saveCompletedStops } from '@/utils/lessonProgress';

const NATIVE_DRIVER = Platform.OS !== 'web';
/** How far each stop on the path sits from the centre. */
const PATH_OFFSETS = [0, 64, 28, -44, -64, 0];

export interface StepPrompt {
  /** Two or three words at most. */
  instruction: string;
  /** Read aloud from the sound button. Leave out when it would give the answer away. */
  sound?: string;
  /** Also read the sound when the step opens. */
  autoPlay?: boolean;
  /** Shown beside "well done". */
  praise?: string;
  praiseSound?: string;
  /** Nothing to answer, so the child can go straight on. */
  isInfo?: boolean;
}

export interface StepHandlers {
  onCorrect: () => void;
  onWrong: () => void;
  /** Missing when sound is off or the device has no Sinhala voice. */
  onSpeak?: (text: string) => void;
  /** Moves on without an answer. */
  onSkip: () => void;
}

interface LessonContent<S> {
  buildSteps: (lessonIndex: number) => S[];
  getPrompt: (step: S) => StepPrompt;
  renderStep: (step: S, handlers: StepHandlers) => React.ReactNode;
}

interface PictureLessonScreenProps<S> extends LessonContent<S> {
  title: string;
  /** Progress is saved under this name for each child. */
  storageName: LessonPathName;
  /** What each stop on the path shows. The last one is the review. */
  stops: string[];
}

export default function PictureLessonScreen<S>({
  title,
  storageName,
  stops,
  ...content
}: PictureLessonScreenProps<S>) {
  const router = useRouter();
  const { user } = useAuth();
  const currentChild = useChildStoreBase((s) => s.currentChild);
  const childId = currentChild?.id || user?.uid || 'guest';

  const [completed, setCompleted] = useState<number | null>(null);
  const [activeLesson, setActiveLesson] = useState<number | null>(null);

  useEffect(() => {
    let isCurrent = true;
    getCompletedStops(storageName, childId)
      .then((saved) => {
        if (isCurrent) setCompleted(saved);
      })
      .catch(() => {
        if (isCurrent) setCompleted(0);
      });
    return () => {
      isCurrent = false;
    };
  }, [storageName, childId]);

  const closeLesson = useCallback(() => setActiveLesson(null), []);

  const handleLessonDone = (lessonIndex: number) => {
    const next = Math.max(completed ?? 0, lessonIndex + 1);
    setCompleted(next);
    saveCompletedStops(storageName, childId, next).catch((err) =>
      console.warn('[PictureLesson] save progress error:', err)
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {activeLesson === null ? (
        <LessonPath
          title={title}
          stops={stops}
          completed={completed}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/(child)/reading'))}
          onStart={setActiveLesson}
        />
      ) : (
        <Lesson
          {...content}
          lessonIndex={activeLesson}
          isReview={activeLesson === stops.length - 1}
          onDone={() => handleLessonDone(activeLesson)}
          onClose={closeLesson}
        />
      )}
    </SafeAreaView>
  );
}

/** Gentle up-and-down movement, still when the child has turned motion off. */
function Bob({ children }: { children: React.ReactNode }) {
  const { reduceMotion } = useDyslexiaTheme();
  const offset = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(offset, { toValue: -6, duration: 700, useNativeDriver: NATIVE_DRIVER }),
        Animated.timing(offset, { toValue: 0, duration: 700, useNativeDriver: NATIVE_DRIVER }),
      ])
    );
    loop.start();
    return () => {
      loop.stop();
      offset.setValue(0);
    };
  }, [offset, reduceMotion]);

  return <Animated.View style={{ transform: [{ translateY: offset }] }}>{children}</Animated.View>;
}

function Guide({ size }: { size: number }) {
  return (
    <Image
      source={CHARACTER_AVATAR_SOURCES.elephant}
      style={[styles.guide, { width: size, height: size, borderRadius: size / 2 }]}
    />
  );
}

interface LessonPathProps {
  title: string;
  stops: string[];
  /** null while saved progress is loading */
  completed: number | null;
  onBack: () => void;
  onStart: (lessonIndex: number) => void;
}

function LessonPath({ title, stops, completed, onBack, onStart }: LessonPathProps) {
  return (
    <>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="ආපසු"
        >
          <MaterialCommunityIcons name="arrow-left" size={28} color={ThemeColors.primary} />
        </TouchableOpacity>
        <AppText size="lg" weight="extrabold" color={ThemeColors.primary}>
          {title}
        </AppText>
        <View style={styles.starCount}>
          <AppText size="md" weight="extrabold" color={ThemeColors.textAmber}>
            ⭐ {completed ?? 0}
          </AppText>
        </View>
      </View>

      {completed !== null && (
        <ScrollView contentContainerStyle={styles.path} showsVerticalScrollIndicator={false}>
          {stops.map((stop, index) => {
            const offset = PATH_OFFSETS[index % PATH_OFFSETS.length];
            const isDone = index < completed;
            const isNext = index === completed;
            const isLocked = index > completed;
            return (
              <View key={index} style={[styles.stop, { transform: [{ translateX: offset }] }]}>
                {isNext && (
                  <Bob>
                    <View style={styles.startBubble}>
                      <AppText size="md" weight="extrabold" color={ThemeColors.kidEmerald}>
                        පටන් ගමු
                      </AppText>
                    </View>
                  </Bob>
                )}
                <View>
                  <TouchableOpacity
                    style={[
                      styles.node,
                      isDone && styles.nodeDone,
                      isNext && styles.nodeNext,
                      isLocked && styles.nodeLocked,
                    ]}
                    onPress={() => onStart(index)}
                    disabled={isLocked}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`පාඩම ${index + 1}`}
                    accessibilityState={{ disabled: isLocked }}
                  >
                    <AppText
                      weight="extrabold"
                      color={isLocked ? '#7F9489' : '#FFFFFF'}
                      style={styles.nodeLetter}
                    >
                      {stop}
                    </AppText>
                  </TouchableOpacity>
                  {isNext ? (
                    <View
                      style={[
                        styles.pathGuide,
                        offset > 0 ? styles.pathGuideLeft : styles.pathGuideRight,
                      ]}
                    >
                      <Guide size={76} />
                    </View>
                  ) : (
                    <View style={styles.nodeBadge}>
                      <MaterialCommunityIcons
                        name={isDone ? 'star' : 'lock'}
                        size={20}
                        color={isDone ? ThemeColors.kidHoney : '#7F9489'}
                      />
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </>
  );
}

interface LessonProps<S> extends LessonContent<S> {
  lessonIndex: number;
  isReview: boolean;
  onDone: () => void;
  onClose: () => void;
}

function Lesson<S>({
  lessonIndex,
  isReview,
  buildSteps,
  getPrompt,
  renderStep,
  onDone,
  onClose,
}: LessonProps<S>) {
  const [steps] = useState(() => buildSteps(lessonIndex));
  const [stepIndex, setStepIndex] = useState(0);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const speak = useSinhalaVoice();

  // Android's back button leaves the lesson, not the whole screen
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => subscription.remove();
  }, [onClose]);

  const step: S | undefined = steps[stepIndex];
  const prompt = step && getPrompt(step);

  // Runs again once the voice is ready, which can be after the first step opens
  const openingSound = prompt?.autoPlay ? prompt.sound : undefined;
  const canSpeak = speak !== undefined;
  useEffect(() => {
    if (openingSound && canSpeak) speak?.(openingSound);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, canSpeak]);

  if (!step || !prompt) return <LessonDone isReview={isReview} onClose={onClose} />;

  const handleCorrect = () => {
    setFeedback('correct');
    if (prompt.praiseSound) speak?.(prompt.praiseSound);
  };
  const handleWrong = () => setFeedback('wrong');
  const handleNext = () => {
    setFeedback('none');
    setStepIndex(stepIndex + 1);
    if (stepIndex + 1 === steps.length) onDone();
  };

  const canContinue = prompt.isInfo || feedback === 'correct';
  const progress = (stepIndex + (feedback === 'correct' ? 1 : 0)) / steps.length;

  return (
    <>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.iconButton}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="වසන්න"
        >
          <MaterialCommunityIcons name="close" size={30} color={ThemeColors.textSecondary} />
        </TouchableOpacity>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${Math.max(progress, 0.06) * 100}%` }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.lesson} showsVerticalScrollIndicator={false}>
        <View style={styles.promptRow}>
          <Guide size={64} />
          <View style={styles.speechBubble}>
            <AppText size="lg" weight="extrabold">
              {prompt.instruction}
            </AppText>
          </View>
          {speak && prompt.sound && (
            <TouchableOpacity
              style={styles.soundButton}
              onPress={() => prompt.sound && speak(prompt.sound)}
              accessibilityRole="button"
              accessibilityLabel="අහන්න"
            >
              <MaterialCommunityIcons name="volume-high" size={30} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>

        {/* The key gives every step fresh state */}
        <View key={stepIndex} style={styles.exercise}>
          {renderStep(step, {
            onCorrect: handleCorrect,
            onWrong: handleWrong,
            onSpeak: speak,
            onSkip: handleNext,
          })}
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          feedback === 'correct' && styles.footerCorrect,
          feedback === 'wrong' && styles.footerWrong,
        ]}
        accessibilityLiveRegion="polite"
      >
        {feedback === 'correct' && (
          <View style={styles.feedbackRow}>
            <MaterialCommunityIcons name="check-circle" size={36} color={ThemeColors.kidEmerald} />
            <AppText size="xl" weight="extrabold" color={ThemeColors.kidEmeraldDark}>
              නියමයි!
            </AppText>
            {prompt.praise && (
              <AppText size="xl" weight="bold">
                {prompt.praise}
              </AppText>
            )}
          </View>
        )}
        {feedback === 'wrong' && (
          <View style={styles.feedbackRow}>
            <AppText size="xl">💪</AppText>
            <AppText size="lg" weight="extrabold" color={ThemeColors.textAmber}>
              ආයෙත් බලමු
            </AppText>
          </View>
        )}
        {canContinue && <NextButton onPress={handleNext} />}
      </View>
    </>
  );
}

function NextButton({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      style={styles.nextButton}
      onPress={onPress}
      activeOpacity={0.85}
      accessibilityRole="button"
    >
      <AppText size="lg" weight="extrabold" color="#FFFFFF">
        ඉදිරියට
      </AppText>
      <MaterialCommunityIcons name="arrow-right" size={26} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

function LessonDone({ isReview, onClose }: { isReview: boolean; onClose: () => void }) {
  return (
    <>
      <View style={styles.done}>
        <AppText style={styles.doneStar}>{isReview ? '🏆' : '⭐'}</AppText>
        <Bob>
          <Guide size={180} />
        </Bob>
        <AppText size="xxl" weight="extrabold" color={ThemeColors.kidEmerald}>
          නියමයි!
        </AppText>
      </View>
      <View style={styles.footer}>
        <NextButton onPress={onClose} />
      </View>
    </>
  );
}

/**
 * Returns a function that reads Sinhala aloud, or undefined when the child has turned
 * sound off or the device has no Sinhala voice. Other voices misread Sinhala.
 */
function useSinhalaVoice(): ((text: string) => void) | undefined {
  const { audioAssistance } = useDyslexiaTheme();
  const [voice, setVoice] = useState<Speech.Voice | null>(null);

  useEffect(() => {
    let isCurrent = true;
    Speech.getAvailableVoicesAsync()
      .then((voices) => {
        const sinhala = voices.find((v) => /^si([-_]|$)/i.test(v.language));
        if (isCurrent && sinhala) setVoice(sinhala);
      })
      .catch((err) => console.warn('[PictureLesson] voices error:', err));
    return () => {
      isCurrent = false;
      Speech.stop();
    };
  }, []);

  if (!audioAssistance || !voice) return undefined;
  return (text) => {
    Speech.stop();
    Speech.speak(text, { language: voice.language, voice: voice.identifier, rate: 0.8 });
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ThemeColors.card,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, height: '100vh' as any } : {}),
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ThemeSpacing.sm,
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.sm,
  },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starCount: {
    minWidth: 48,
    alignItems: 'center',
    paddingHorizontal: ThemeSpacing.sm,
    paddingVertical: ThemeSpacing.xs,
    borderRadius: ThemeRadius.full,
    backgroundColor: ThemeColors.kidHoneyLight,
  },
  guide: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: '#CCFBF1',
  },

  // Path
  path: {
    flexGrow: 1,
    alignItems: 'center',
    gap: ThemeSpacing.lg,
    paddingTop: ThemeSpacing.md,
    paddingBottom: ThemeSpacing.xxl,
  },
  stop: {
    alignItems: 'center',
  },
  startBubble: {
    marginBottom: ThemeSpacing.sm,
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.xs,
    borderRadius: ThemeRadius.md,
    borderWidth: 2,
    borderColor: '#A7F3D0',
    backgroundColor: ThemeColors.card,
  },
  node: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 8,
  },
  nodeDone: {
    backgroundColor: ThemeColors.kidHoney,
    borderBottomColor: ThemeColors.kidHoneyDark,
  },
  nodeNext: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: ThemeColors.kidEmerald,
    borderBottomColor: ThemeColors.kidEmeraldDark,
  },
  nodeLocked: {
    backgroundColor: '#E3EAE6',
    borderBottomColor: '#CBD6D0',
  },
  nodeLetter: {
    fontSize: 42,
    lineHeight: 58,
    letterSpacing: 0,
  },
  nodeBadge: {
    position: 'absolute',
    right: -6,
    bottom: -2,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E3EAE6',
    backgroundColor: ThemeColors.card,
  },
  pathGuide: {
    position: 'absolute',
    top: 14,
  },
  pathGuideLeft: {
    right: 124,
  },
  pathGuideRight: {
    left: 124,
  },

  // Lesson
  progressTrack: {
    flex: 1,
    height: 18,
    marginRight: ThemeSpacing.sm,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: '#E3EAE6',
  },
  progressFill: {
    height: 18,
    borderRadius: 9,
    backgroundColor: ThemeColors.kidEmerald,
  },
  lesson: {
    flexGrow: 1,
    gap: ThemeSpacing.lg,
    padding: ThemeSpacing.md,
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  speechBubble: {
    flexShrink: 1,
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.sm,
    borderRadius: ThemeRadius.lg,
    borderBottomLeftRadius: ThemeSpacing.xs,
    borderWidth: 2,
    borderColor: ThemeColors.border,
  },
  soundButton: {
    width: 56,
    height: 56,
    marginLeft: 'auto',
    borderRadius: ThemeRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 5,
    borderBottomColor: ThemeColors.kidSkyDark,
    backgroundColor: ThemeColors.kidSky,
  },
  exercise: {
    flex: 1,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    justifyContent: 'center',
  },
  footer: {
    minHeight: 92,
    justifyContent: 'center',
    gap: ThemeSpacing.md,
    padding: ThemeSpacing.md,
  },
  footerCorrect: {
    backgroundColor: '#D1FAE5',
  },
  footerWrong: {
    backgroundColor: ThemeColors.kidHoneyLight,
  },
  feedbackRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
    minHeight: 60,
    borderRadius: ThemeRadius.kidButton,
    borderBottomWidth: 5,
    borderBottomColor: ThemeColors.kidEmeraldDark,
    backgroundColor: ThemeColors.kidEmerald,
  },
  done: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.md,
  },
  doneStar: {
    fontSize: 72,
    lineHeight: 96,
  },
});

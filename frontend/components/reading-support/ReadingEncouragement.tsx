/**
 * nena-man · frontend/components/reading-support/ReadingEncouragement.tsx
 * Interactive encouragement artwork shown strictly before the initial
 * Independent Reading Attempt begins.
 *
 * Audio asset: normalized prerecorded clip ("Come on! ඔයාට පුළුවන්!")
 * saved at `frontend/assets/audio/reading-encouragement.m4a`.
 */

import React, { useCallback, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Image,
  Animated,
  Pressable,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { Audio, type AVPlaybackSource, type AVPlaybackStatus } from 'expo-av';
import * as Speech from 'expo-speech';
import AppText from '@/components/AppText';
import { M2Colors } from './tokens';
import { useReducedMotion } from './useReducedMotion';

const READING_COMPANIONS_SOURCE = require('@/assets/images/reading-companions.png');
const COMPANIONS_ASPECT_RATIO = 1122 / 1402;
const ENCOURAGEMENT_PHRASE = 'ඔයාට පුළුවන්!';
const ENCOURAGEMENT_AUDIO_SOURCE: AVPlaybackSource = require('@/assets/audio/reading-encouragement.m4a');

interface ReadingEncouragementProps {
  audioEnabled?: boolean;
  hasPlayed?: boolean;
  onPlayed?: () => void;
  stopSignal?: number;
  audioSource?: AVPlaybackSource | null;
}

export default function ReadingEncouragement({
  audioEnabled = true,
  hasPlayed = false,
  onPlayed,
  stopSignal = 0,
  audioSource = ENCOURAGEMENT_AUDIO_SOURCE,
}: ReadingEncouragementProps) {
  const reduceMotion = useReducedMotion();
  const { width, height } = useWindowDimensions();

  const preferredHeight = Math.round(
    Math.min(220, Math.max(150, height * 0.26), (width - 64) / COMPANIONS_ASPECT_RATIO)
  );
  const imageWidth = Math.round(preferredHeight * COMPANIONS_ASPECT_RATIO);

  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : 12)).current;
  const tapScale = useRef(new Animated.Value(1)).current;

  const soundRef = useRef<Audio.Sound | null>(null);
  const isPlayingRef = useRef(false);
  const localPlayedRef = useRef(hasPlayed);

  useEffect(() => {
    if (hasPlayed) {
      localPlayedRef.current = true;
    }
  }, [hasPlayed]);

  const stopAndUnloadSound = useCallback(async () => {
    const active = soundRef.current;
    soundRef.current = null;
    isPlayingRef.current = false;
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    } else {
      try {
        Speech.stop();
      } catch {
        // Ignore
      }
    }
    if (!active) return;
    try {
      await active.stopAsync();
    } catch {
      // Ignore if already stopped
    }
    try {
      await active.unloadAsync();
    } catch {
      // Ignore if already unloaded
    }
  }, []);

  // Gentle one-time entrance animation
  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        useNativeDriver: true,
      }),
    ]).start();
  }, [reduceMotion, opacity, translateY]);

  // Immediately stop playback when recording starts or parent signals stop
  useEffect(() => {
    if (stopSignal > 0) {
      stopAndUnloadSound();
    }
  }, [stopSignal, stopAndUnloadSound]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAndUnloadSound();
    };
  }, [stopAndUnloadSound]);

  const runBounceAnimation = useCallback(() => {
    if (reduceMotion) return;
    tapScale.stopAnimation();
    Animated.sequence([
      Animated.timing(tapScale, {
        toValue: 1.07,
        duration: 140,
        useNativeDriver: true,
      }),
      Animated.timing(tapScale, {
        toValue: 0.97,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.spring(tapScale, {
        toValue: 1,
        tension: 120,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, [reduceMotion, tapScale]);

  const handlePress = useCallback(async () => {
    // Only animate & play once per session; prevent overlapping playback
    if (localPlayedRef.current || isPlayingRef.current) {
      return;
    }

    runBounceAnimation();

    if (!audioEnabled) {
      return;
    }

    localPlayedRef.current = true;
    isPlayingRef.current = true;
    onPlayed?.();

    if (audioSource) {
      try {
        await stopAndUnloadSound();
        if (Platform.OS !== 'web') {
          await Audio.setAudioModeAsync({
            playsInSilentModeIOS: true,
            allowsRecordingIOS: false,
          }).catch(() => {});
        }
        const { sound } = await Audio.Sound.createAsync(
          audioSource,
          { shouldPlay: true, volume: 0.45 },
          (status: AVPlaybackStatus) => {
            if (status.isLoaded && status.didJustFinish) {
              stopAndUnloadSound();
            }
          }
        );
        soundRef.current = sound;
      } catch {
        isPlayingRef.current = false;
        localPlayedRef.current = false;
      }
      return;
    }

    // Fallback: cheerful Sinhala TTS until reading-encouragement.mp3 is added
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(ENCOURAGEMENT_PHRASE);
          const voices = window.speechSynthesis.getVoices();
          const siVoice = voices.find((v) => v.lang.toLowerCase().startsWith('si'));
          if (siVoice) {
            utterance.voice = siVoice;
            utterance.lang = siVoice.lang;
          } else {
            utterance.lang = 'si-LK';
          }
          utterance.pitch = 1.12;
          utterance.rate = 0.92;
          utterance.onend = () => {
            isPlayingRef.current = false;
          };
          utterance.onerror = () => {
            isPlayingRef.current = false;
          };
          window.speechSynthesis.speak(utterance);
        } else {
          isPlayingRef.current = false;
        }
      } else {
        Speech.speak(ENCOURAGEMENT_PHRASE, {
          language: 'si-LK',
          pitch: 1.12,
          rate: 0.92,
          onDone: () => {
            isPlayingRef.current = false;
          },
          onStopped: () => {
            isPlayingRef.current = false;
          },
          onError: () => {
            isPlayingRef.current = false;
          },
        });
      }
    } catch {
      isPlayingRef.current = false;
    }
  }, [audioEnabled, audioSource, onPlayed, runBounceAnimation, stopAndUnloadSound]);

  return (
    <Animated.View
      style={[
        styles.container,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      <Pressable
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="ඔයාට පුළුවන්!"
        style={styles.pressArea}
      >
        <Animated.View style={{ transform: [{ scale: tapScale }] }}>
          <Image
            source={READING_COMPANIONS_SOURCE}
            resizeMode="contain"
            style={{ width: imageWidth, height: preferredHeight }}
            accessibilityLabel="නැණ මං වීරයන්"
          />
        </Animated.View>
      </Pressable>
      <AppText
        size="lg"
        weight="extrabold"
        color={M2Colors.primary}
        align="center"
        style={styles.message}
      >
        ඔයාට පුළුවන්!
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 14,
    paddingBottom: 6,
    gap: 10,
  },
  pressArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  message: {
    lineHeight: 28,
    letterSpacing: 0.2,
  },
});

/**
 * nena-man · frontend/services/pipAudio.ts
 * Module 4: Gentle Sound Effects, Haptics & Universal Offline Sinhala Voice
 *
 * Playback priority for Sinhala speech:
 *   1. Bundled offline Sinhala MP3 voice clips (`assets/pip/audio/`) via `expo-av`
 *      -> Guaranteed to work on EVERY Android phone, iPhone, and Web browser
 *         without requiring OS Sinhala TTS voice packs or internet!
 *   2. Native `expo-speech` / Web `SpeechSynthesis` fallback for any dynamic
 *      phrase not in the bundled clip dictionary.
 */

import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';
import { PIP_SINHALA_AUDIO_CLIPS } from '@/assets/pip/audio';
import { PIP_SFX_CLIPS } from '@/assets/pip/sfx';

type TonePreset = 'pop' | 'chime' | 'star' | 'calm' | 'success';

let webAudioCtx: AudioContext | null = null;
let cachedNativeSinhalaVoice: Speech.Voice | null | undefined = undefined;
let nativeAudioModeConfigured = false;
let activeVoiceSound: Audio.Sound | null = null;
let speechSeq = 0;
let webSpeakTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Strips emojis and decorative symbols while preserving Sinhala ZWJ (\u200D).
 */
function cleanSpeechText(raw: string): string {
  return raw
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalizes text to match keys in `PIP_SINHALA_AUDIO_CLIPS`.
 */
function normalizeAudioLookupKey(raw: string): string {
  return cleanSpeechText(raw)
    .replace(/[!?.…,:;'"]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function unloadActiveVoiceSound(): Promise<void> {
  const prev = activeVoiceSound;
  activeVoiceSound = null;
  if (!prev) return;
  try {
    await prev.stopAsync().catch(() => {});
    await prev.unloadAsync().catch(() => {});
  } catch {
    // Ignore unload errors
  }
}

function getWebAudioContext(): AudioContext | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const AudioCtx =
      (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!webAudioCtx) {
      webAudioCtx = new AudioCtx();
    }
    const ctx = webAudioCtx;
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

/**
 * Plays a soft, soothing musical chime/pop using Web Audio API on web
 * and gentle haptic feedback on native devices.
 */
export function playGentleSound(preset: TonePreset, enabled: boolean = true): void {
  if (!enabled) return;

  if (Platform.OS !== 'web') {
    try {
      if (preset === 'success') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    } catch {
      // Ignore unsupported haptic environments
    }

    // Play soft audible click/chime WAV via expo-av on iOS & Android
    const sfxAsset = PIP_SFX_CLIPS[preset];
    if (sfxAsset) {
      (async () => {
        try {
          if (!nativeAudioModeConfigured) {
            nativeAudioModeConfigured = true;
            await Audio.setAudioModeAsync({
              allowsRecordingIOS: false,
              playsInSilentModeIOS: true,
              shouldDuckAndroid: true,
            }).catch(() => {});
          }
          const { sound } = await Audio.Sound.createAsync(sfxAsset, {
            shouldPlay: true,
            volume: 0.65,
          });
          sound.setOnPlaybackStatusUpdate((status) => {
            if (status.isLoaded && status.didJustFinish) {
              sound.unloadAsync().catch(() => {});
            }
          });
        } catch {
          // Graceful no-op if native sound cannot initialize
        }
      })();
    }
    return;
  }

  const ctx = getWebAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const scheduleNote = (freq: number, startOffset: number, duration: number, peakGain = 0.08) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + startOffset);

      if (preset === 'pop') {
        osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + startOffset + duration);
      }

      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    switch (preset) {
      case 'pop':
        scheduleNote(420, 0, 0.14, 0.07);
        break;
      case 'star':
        scheduleNote(587.33, 0, 0.18, 0.06);
        scheduleNote(783.99, 0.09, 0.24, 0.06);
        break;
      case 'calm':
        scheduleNote(392.0, 0, 0.35, 0.045);
        break;
      case 'chime':
        scheduleNote(523.25, 0, 0.22, 0.055);
        break;
      case 'success':
        scheduleNote(523.25, 0, 0.18, 0.06);
        scheduleNote(659.25, 0.1, 0.2, 0.06);
        scheduleNote(783.99, 0.2, 0.32, 0.06);
        break;
    }
  } catch {
    // Ignore audio context restrictions
  }
}

async function resolveWebSinhalaVoice(): Promise<SpeechSynthesisVoice | null> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  const pickSinhala = (voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null => {
    if (!voices || voices.length === 0) return null;
    const exact = voices.find((v) => /^si[-_]lk$/i.test(v.lang));
    if (exact) return exact;
    return voices.find((v) => /^si([-_]|$)/i.test(v.lang)) || null;
  };

  const immediate = window.speechSynthesis.getVoices();
  if (immediate && immediate.length > 0) {
    return pickSinhala(immediate);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.onvoiceschanged = null;
      const list = window.speechSynthesis.getVoices() || [];
      resolve(pickSinhala(list));
    };

    const timer = setTimeout(finish, 600);
    window.speechSynthesis.onvoiceschanged = () => {
      clearTimeout(timer);
      finish();
    };
  });
}

async function resolveNativeSinhalaVoice(): Promise<Speech.Voice | null> {
  if (cachedNativeSinhalaVoice !== undefined) {
    return cachedNativeSinhalaVoice;
  }
  try {
    const voices = await Speech.getAvailableVoicesAsync();
    const exact = voices.find((v) => /^si[-_]lk$/i.test(v.language));
    const match = exact || voices.find((v) => /^si([-_]|$)/i.test(v.language)) || null;
    cachedNativeSinhalaVoice = match;
    return match;
  } catch {
    cachedNativeSinhalaVoice = null;
    return null;
  }
}

/**
 * Ensures audio playback mode is ready (main speaker, even in iOS silent mode).
 */
export async function preloadSinhalaVoice(): Promise<void> {
  if (!nativeAudioModeConfigured && Platform.OS !== 'web') {
    nativeAudioModeConfigured = true;
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    }).catch(() => {});
  }

  if (Platform.OS === 'web') {
    await resolveWebSinhalaVoice();
    return;
  }
  await resolveNativeSinhalaVoice();
}

/**
 * Speaks Pip's Sinhala instruction on ANY device using bundled MP3 clips first,
 * falling back to Web/Native TTS if an unlisted phrase is passed.
 */
export async function speakPipInstruction(
  text: string,
  enabled: boolean = true,
  language?: 'si-LK' | 'en-US'
): Promise<void> {
  const cleaned = cleanSpeechText(text);
  if (!enabled || !cleaned) return;

  const mySeq = ++speechSeq;

  // Cancel any active TTS or previous bundled audio clip
  if (webSpeakTimer) {
    clearTimeout(webSpeakTimer);
    webSpeakTimer = null;
  }
  if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  } else {
    await Speech.stop().catch(() => {});
  }
  await unloadActiveVoiceSound();
  if (mySeq !== speechSeq) return;

  // 1. Primary: Bundled offline Sinhala MP3 clip via expo-av (works on ALL devices)
  const lookupKey = normalizeAudioLookupKey(cleaned);
  const clipAsset = PIP_SINHALA_AUDIO_CLIPS[lookupKey];
  if (clipAsset) {
    try {
      if (!nativeAudioModeConfigured && Platform.OS !== 'web') {
        nativeAudioModeConfigured = true;
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
        }).catch(() => {});
      }
      if (mySeq !== speechSeq) return;

      const { sound } = await Audio.Sound.createAsync(clipAsset, {
        shouldPlay: true,
        volume: 1.0,
      });

      if (mySeq !== speechSeq) {
        await sound.unloadAsync().catch(() => {});
        return;
      }

      activeVoiceSound = sound;
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          if (activeVoiceSound === sound) {
            activeVoiceSound = null;
          }
          sound.unloadAsync().catch(() => {});
        }
      });
      return;
    } catch {
      // Fall through to OS/Web TTS fallback if audio asset playback fails
    }
  }

  // 2. Fallback: Web SpeechSynthesis or Native expo-speech for unlisted phrases
  const isSinhala = /[\u0D80-\u0DFF]/.test(cleaned);
  const resolvedLang = language ?? (isSinhala ? 'si-LK' : 'en-US');

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    try {
      const siVoice = isSinhala ? await resolveWebSinhalaVoice() : null;
      if (mySeq !== speechSeq) return;

      webSpeakTimer = setTimeout(() => {
        if (mySeq !== speechSeq) return;
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          const utterance = new SpeechSynthesisUtterance(cleaned);
          if (siVoice) {
            utterance.voice = siVoice;
            utterance.lang = siVoice.lang;
          } else {
            utterance.lang = resolvedLang;
          }
          utterance.rate = 0.86;
          utterance.pitch = 1.06;
          utterance.volume = 1.0;
          window.speechSynthesis.speak(utterance);
        } catch {
          // Ignore browser speech synthesis failures
        }
      }, 50);
    } catch {
      // Graceful fallback
    }
    return;
  }

  try {
    const siVoice = isSinhala ? await resolveNativeSinhalaVoice() : null;
    if (mySeq !== speechSeq) return;

    Speech.speak(cleaned, {
      language: siVoice?.language || resolvedLang,
      ...(siVoice ? { voice: siVoice.identifier } : {}),
      rate: 0.85,
      pitch: 1.06,
    });
  } catch {
    // Graceful no-op
  }
}

export function stopPipSpeech(): void {
  speechSeq++;
  if (webSpeakTimer) {
    clearTimeout(webSpeakTimer);
    webSpeakTimer = null;
  }
  unloadActiveVoiceSound().catch(() => {});

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    return;
  }
  try {
    Speech.stop().catch(() => {});
  } catch {
    // Ignore
  }
}

/**
 * nena-man · frontend/hooks/useVoiceRecorder.ts
 * Records and plays back the child's voice on phones and in the browser. Unlike
 * useAudioRecorder it never returns a simulated recording.
 */

import { useCallback, useEffect, useRef } from 'react';
import { Audio } from 'expo-av';

export function useVoiceRecorder() {
  const recordingRef = useRef<Audio.Recording | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const isMountedRef = useRef(true);

  const stopPlayback = useCallback(async () => {
    const sound = soundRef.current;
    soundRef.current = null;
    await sound?.unloadAsync().catch(() => {});
  }, []);

  /** Returns the recording's URI, or null when there is none. */
  const stop = useCallback(async (): Promise<string | null> => {
    const recording = recordingRef.current;
    recordingRef.current = null;
    if (!recording) return null;
    try {
      await recording.stopAndUnloadAsync();
      // Otherwise iPhones play the recording through the quiet earpiece
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false, playsInSilentModeIOS: true });
      return recording.getURI();
    } catch (err) {
      console.warn('[useVoiceRecorder] stop error:', err);
      return null;
    }
  }, []);

  /** Returns false when the microphone cannot be used. */
  const start = useCallback(async (): Promise<boolean> => {
    try {
      await stopPlayback();
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) return false;
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      // The child may have left while the microphone was starting
      if (!isMountedRef.current) await stop();
      return true;
    } catch (err) {
      console.warn('[useVoiceRecorder] start error:', err);
      return false;
    }
  }, [stop, stopPlayback]);

  const play = useCallback(
    async (uri: string) => {
      try {
        await stopPlayback();
        const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true });
        if (isMountedRef.current) soundRef.current = sound;
        else await sound.unloadAsync();
      } catch (err) {
        console.warn('[useVoiceRecorder] play error:', err);
      }
    },
    [stopPlayback]
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stop();
      stopPlayback();
    };
  }, [stop, stopPlayback]);

  return { start, stop, play };
}

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Ellipse,
  G,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { Audio } from 'expo-av';
import * as Haptics from 'expo-haptics';

const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface YeahDoodleAnimationRef {
  play: () => void;
}

export interface YeahDoodleAnimationProps {
  width?: number;
  height?: number;
  autoPlay?: boolean;
  onComplete?: () => void;
}

const OUTLINE = '#1E293B';

export const YeahDoodleAnimation = forwardRef<
  YeahDoodleAnimationRef,
  YeahDoodleAnimationProps
>(({ width = 280, height = 300, autoPlay = false, onComplete }, ref) => {
  // Shared animation values
  const charScale = useSharedValue(1);
  const charTranslateY = useSharedValue(0);
  const charRotate = useSharedValue(0);

  const leftArmRotate = useSharedValue(0);
  const rightArmRotate = useSharedValue(0);

  const mouthOpen = useSharedValue(0); // 0 = smile, 1 = open "YEAH!"
  const bubbleScale = useSharedValue(0);
  const bubbleOpacity = useSharedValue(0);

  const confettiProgress = useSharedValue(0);
  const confettiOpacity = useSharedValue(0);

  const soundRef = useRef<Audio.Sound | null>(null);
  const audioTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPlayingRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const cleanupTimers = useCallback(() => {
    if (audioTimerRef.current) {
      clearTimeout(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    if (completeTimerRef.current) {
      clearTimeout(completeTimerRef.current);
      completeTimerRef.current = null;
    }
  }, []);

  const unloadSound = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.unloadAsync();
      } catch {
        // Ignore unload errors
      }
      soundRef.current = null;
    }
  }, []);

  const playYeahSound = useCallback(async () => {
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Haptics optional
    }
    // Note: Add `frontend/assets/audio/yeah.mp3` and load it here with Audio.Sound.createAsync when ready.
  }, []);

  const triggerComplete = useCallback(() => {
    isPlayingRef.current = false;
    onCompleteRef.current?.();
  }, []);

  const play = useCallback(() => {
    cleanupTimers();
    cancelAnimation(charScale);
    cancelAnimation(charTranslateY);
    cancelAnimation(charRotate);
    cancelAnimation(leftArmRotate);
    cancelAnimation(rightArmRotate);
    cancelAnimation(mouthOpen);
    cancelAnimation(bubbleScale);
    cancelAnimation(bubbleOpacity);
    cancelAnimation(confettiProgress);
    cancelAnimation(confettiOpacity);

    isPlayingRef.current = true;

    // Reset initial state
    charScale.value = 0.6;
    charTranslateY.value = 16;
    charRotate.value = 0;
    leftArmRotate.value = 0;
    rightArmRotate.value = 0;
    mouthOpen.value = 0;
    bubbleScale.value = 0;
    bubbleOpacity.value = 0;
    confettiProgress.value = 0;
    confettiOpacity.value = 0;

    // 0.0 - 0.8s: Gentle pop-in with bounce
    charScale.value = withSequence(
      withSpring(1.06, { damping: 9, stiffness: 150 }),
      withTiming(1, { duration: 250 })
    );
    charTranslateY.value = withSequence(
      withSpring(0, { damping: 10, stiffness: 140 }),
      // 0.8 - 1.6s: Enthusiastic jump
      withDelay(150, withTiming(-26, { duration: 260, easing: Easing.out(Easing.quad) })),
      withTiming(0, { duration: 240, easing: Easing.in(Easing.quad) }),
      // 2.6 - 3.5s: Celebratory bounce
      withDelay(950, withTiming(-14, { duration: 200, easing: Easing.out(Easing.quad) })),
      withTiming(0, { duration: 200, easing: Easing.in(Easing.quad) }),
      withTiming(-8, { duration: 160, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 180, easing: Easing.in(Easing.quad) })
    );

    // 0.8 - 1.6s: Raise both hands & hold through celebration
    leftArmRotate.value = withSequence(
      withDelay(800, withSpring(-52, { damping: 8, stiffness: 140 })),
      withDelay(2200, withSpring(0, { damping: 12, stiffness: 120 }))
    );
    rightArmRotate.value = withSequence(
      withDelay(800, withSpring(52, { damping: 8, stiffness: 140 })),
      withDelay(2200, withSpring(0, { damping: 12, stiffness: 120 }))
    );

    // 1.6 - 2.6s: Open mouth for "YEAH!" + Speech bubble
    mouthOpen.value = withSequence(
      withDelay(1600, withTiming(1, { duration: 150 })),
      withDelay(850, withTiming(0, { duration: 200 }))
    );
    bubbleOpacity.value = withSequence(
      withDelay(1600, withTiming(1, { duration: 150 })),
      withDelay(1500, withTiming(0, { duration: 250 }))
    );
    bubbleScale.value = withSequence(
      withDelay(1600, withSpring(1, { damping: 8, stiffness: 180 })),
      withDelay(1500, withTiming(0.85, { duration: 250 }))
    );

    // 2.6 - 3.5s: Celebratory wiggle + confetti & sparkles
    charRotate.value = withSequence(
      withDelay(2600, withTiming(-7, { duration: 150 })),
      withTiming(7, { duration: 180 }),
      withTiming(-5, { duration: 160 }),
      withTiming(5, { duration: 160 }),
      withTiming(0, { duration: 180 })
    );

    confettiOpacity.value = withSequence(
      withDelay(2500, withTiming(1, { duration: 150 })),
      withDelay(950, withTiming(0, { duration: 300 }))
    );
    confettiProgress.value = withDelay(
      2500,
      withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) })
    );

    // Sync "Yeah!" voice with mouth opening at 1.6s
    audioTimerRef.current = setTimeout(() => {
      playYeahSound();
    }, 1600);

    // 4.0s total timeline completion
    completeTimerRef.current = setTimeout(() => {
      runOnJS(triggerComplete)();
    }, 4000);
  }, [
    bubbleOpacity,
    bubbleScale,
    charRotate,
    charScale,
    charTranslateY,
    cleanupTimers,
    confettiOpacity,
    confettiProgress,
    leftArmRotate,
    mouthOpen,
    playYeahSound,
    rightArmRotate,
    triggerComplete,
  ]);

  useImperativeHandle(ref, () => ({ play }), [play]);

  useEffect(() => {
    if (autoPlay) {
      play();
    }
    return () => {
      cleanupTimers();
      unloadSound();
    };
  }, [autoPlay, cleanupTimers, play, unloadSound]);

  // Animated styles & props
  const characterContainerStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: charTranslateY.value },
      { scale: charScale.value },
      { rotate: `${charRotate.value}deg` },
    ],
  }));

  const leftArmProps = useAnimatedProps(() => ({
    transform: [
      { translateX: 98 },
      { translateY: 186 },
      { rotate: `${leftArmRotate.value}deg` },
      { translateX: -98 },
      { translateY: -186 },
    ],
  }));

  const rightArmProps = useAnimatedProps(() => ({
    transform: [
      { translateX: 182 },
      { translateY: 186 },
      { rotate: `${rightArmRotate.value}deg` },
      { translateX: -182 },
      { translateY: -186 },
    ],
  }));

  const openMouthProps = useAnimatedProps(() => ({
    ry: 2 + mouthOpen.value * 12,
    opacity: mouthOpen.value,
  }));

  const smileMouthProps = useAnimatedProps(() => ({
    opacity: 1 - mouthOpen.value,
  }));

  const bubbleGroupProps = useAnimatedProps(() => ({
    opacity: bubbleOpacity.value,
  }));

  const confettiGroupProps = useAnimatedProps(() => ({
    opacity: confettiOpacity.value,
  }));

  return (
    <View style={[styles.container, { width, height }]}>
      <Animated.View style={[styles.svgWrap, characterContainerStyle]}>
        <Svg width={width} height={height} viewBox="0 0 280 300">
          {/* Confetti & Sparkles (2.6 - 3.5s) */}
          <AnimatedG animatedProps={confettiGroupProps}>
            <Polygon
              points="46,72 50,82 60,82 52,88 55,98 46,92 37,98 40,88 32,82 42,82"
              fill="#FBBF24"
              stroke={OUTLINE}
              strokeWidth={2}
            />
            <Polygon
              points="234,116 237,124 245,124 239,129 241,137 234,132 227,137 229,129 223,124 231,124"
              fill="#34D399"
              stroke={OUTLINE}
              strokeWidth={2}
            />
            <Circle cx="64" cy="136" r="6" fill="#F472B6" stroke={OUTLINE} strokeWidth={2} />
            <Circle cx="222" cy="164" r="5" fill="#60A5FA" stroke={OUTLINE} strokeWidth={2} />
            <Rect
              x="44"
              y="184"
              width="10"
              height="10"
              rx="2"
              fill="#A78BFA"
              stroke={OUTLINE}
              strokeWidth={2}
              transform="rotate(25 49 189)"
            />
            <Rect
              x="232"
              y="196"
              width="10"
              height="10"
              rx="2"
              fill="#FBBF24"
              stroke={OUTLINE}
              strokeWidth={2}
              transform="rotate(-20 237 201)"
            />
          </AnimatedG>

          {/* Hand-drawn "YEAH!" Speech Bubble (1.6 - 2.6s) */}
          <AnimatedG animatedProps={bubbleGroupProps}>
            <Path
              d="M 152 24 C 152 12, 256 12, 256 36 C 256 60, 232 64, 200 64 L 182 80 L 184 64 C 162 64, 152 50, 152 24 Z"
              fill="#FEF08A"
              stroke={OUTLINE}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <SvgText
              x="204"
              y="46"
              fontSize="22"
              fontWeight="900"
              fill="#0B7A44"
              textAnchor="middle"
            >
              YEAH!
            </SvgText>
          </AnimatedG>

          {/* Little Feet */}
          <Ellipse
            cx="118"
            cy="254"
            rx="16"
            ry="10"
            fill="#FDBA74"
            stroke={OUTLINE}
            strokeWidth={3.5}
          />
          <Ellipse
            cx="162"
            cy="254"
            rx="16"
            ry="10"
            fill="#FDBA74"
            stroke={OUTLINE}
            strokeWidth={3.5}
          />

          {/* Left Arm */}
          <Path
            d="M 98 186 Q 70 176 66 154"
            fill="none"
            stroke={OUTLINE}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Circle cx="65" cy="152" r="9" fill="#FDE68A" stroke={OUTLINE} strokeWidth={3.2} />

          {/* Right Arm */}
          <Path
            d="M 182 186 Q 210 176 214 154"
            fill="none"
            stroke={OUTLINE}
            strokeWidth={4}
            strokeLinecap="round"
          />
          <Circle cx="215" cy="152" r="9" fill="#FDE68A" stroke={OUTLINE} strokeWidth={3.2} />

          {/* Soft Rounded Pastel Body */}
          <Rect
            x="92"
            y="108"
            width="96"
            height="136"
            rx="48"
            fill="#A7F3D0"
            stroke={OUTLINE}
            strokeWidth={4}
          />

          {/* Cute Hair Tuft */}
          <Path
            d="M 134 108 Q 130 88 144 92 Q 152 80 156 98 Q 148 106 140 108 Z"
            fill="#6EE7B7"
            stroke={OUTLINE}
            strokeWidth={3.2}
            strokeLinejoin="round"
          />

          {/* Expressive Eyes */}
          <Circle cx="120" cy="150" r="8.5" fill={OUTLINE} />
          <Circle cx="117" cy="147" r="3" fill="#FFFFFF" />
          <Circle cx="160" cy="150" r="8.5" fill={OUTLINE} />
          <Circle cx="157" cy="147" r="3" fill="#FFFFFF" />

          {/* Rosy Cheeks */}
          <Ellipse cx="106" cy="166" rx="9" ry="5.5" fill="#FDA4AF" opacity={0.85} />
          <Ellipse cx="174" cy="166" rx="9" ry="5.5" fill="#FDA4AF" opacity={0.85} />

          {/* Cheerful Smile (Default & Final Pose) */}
          <AnimatedPath
            animatedProps={smileMouthProps}
            d="M 124 174 Q 140 190 156 174"
            fill="none"
            stroke={OUTLINE}
            strokeWidth={3.8}
            strokeLinecap="round"
          />

          {/* Open Mouth ("YEAH!" 1.6 - 2.6s) */}
          <AnimatedEllipse
            animatedProps={openMouthProps}
            cx="140"
            cy="178"
            rx="14"
            ry="12"
            fill="#FB7185"
            stroke={OUTLINE}
            strokeWidth={3.5}
          />
        </Svg>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

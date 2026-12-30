import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import * as Haptics from 'expo-haptics';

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
  const charScale = useRef(new Animated.Value(0.6)).current;
  const charTranslateY = useRef(new Animated.Value(16)).current;
  const charRotate = useRef(new Animated.Value(0)).current;
  const bubbleOpacity = useRef(new Animated.Value(0)).current;
  const bubbleScale = useRef(new Animated.Value(0.5)).current;

  const audioTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  const play = useCallback(() => {
    cleanupTimers();
    charScale.setValue(0.6);
    charTranslateY.setValue(16);
    charRotate.setValue(0);
    bubbleOpacity.setValue(0);
    bubbleScale.setValue(0.5);

    // 0.0 - 0.8s: Pop in with spring bounce
    Animated.parallel([
      Animated.spring(charScale, {
        toValue: 1,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.spring(charTranslateY, {
          toValue: 0,
          friction: 6,
          tension: 110,
          useNativeDriver: true,
        }),
        // 0.8 - 1.6s: Enthusiastic jump
        Animated.delay(150),
        Animated.timing(charTranslateY, {
          toValue: -26,
          duration: 260,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(charTranslateY, {
          toValue: 0,
          duration: 240,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
        // 2.6 - 3.5s: Celebratory bounce
        Animated.delay(950),
        Animated.timing(charTranslateY, {
          toValue: -14,
          duration: 200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(charTranslateY, {
          toValue: 0,
          duration: 200,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      // 1.6 - 2.6s: "YEAH!" speech bubble
      Animated.sequence([
        Animated.delay(1600),
        Animated.parallel([
          Animated.timing(bubbleOpacity, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.spring(bubbleScale, {
            toValue: 1,
            friction: 5,
            tension: 140,
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(1500),
        Animated.timing(bubbleOpacity, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]),
      // 2.6 - 3.5s: Celebratory wiggle
      Animated.sequence([
        Animated.delay(2600),
        Animated.timing(charRotate, { toValue: -7, duration: 150, useNativeDriver: true }),
        Animated.timing(charRotate, { toValue: 7, duration: 180, useNativeDriver: true }),
        Animated.timing(charRotate, { toValue: -5, duration: 160, useNativeDriver: true }),
        Animated.timing(charRotate, { toValue: 5, duration: 160, useNativeDriver: true }),
        Animated.timing(charRotate, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]),
    ]).start();

    audioTimerRef.current = setTimeout(async () => {
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch {
        // Haptics optional
      }
    }, 1600);

    completeTimerRef.current = setTimeout(() => {
      onCompleteRef.current?.();
    }, 4000);
  }, [bubbleOpacity, bubbleScale, charRotate, charScale, charTranslateY, cleanupTimers]);

  useImperativeHandle(ref, () => ({ play }), [play]);

  useEffect(() => {
    if (autoPlay) {
      play();
    }
    return cleanupTimers;
  }, [autoPlay, cleanupTimers, play]);

  const rotateInterpolate = charRotate.interpolate({
    inputRange: [-10, 10],
    outputRange: ['-10deg', '10deg'],
  });

  return (
    <View style={[styles.container, { width, height }]}>
      <Animated.View
        style={[
          styles.svgWrap,
          {
            transform: [
              { translateY: charTranslateY },
              { scale: charScale },
              { rotate: rotateInterpolate },
            ],
          },
        ]}
      >
        <Svg width={width} height={height} viewBox="0 0 280 300">
          {/* Confetti & Sparkles */}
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

          {/* Little Feet */}
          <Ellipse cx="118" cy="254" rx="16" ry="10" fill="#FDBA74" stroke={OUTLINE} strokeWidth={3.5} />
          <Ellipse cx="162" cy="254" rx="16" ry="10" fill="#FDBA74" stroke={OUTLINE} strokeWidth={3.5} />

          {/* Left Arm (Raised) */}
          <Path d="M 98 186 Q 70 166 66 138" fill="none" stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" />
          <Circle cx="65" cy="136" r="9" fill="#FDE68A" stroke={OUTLINE} strokeWidth={3.2} />

          {/* Right Arm (Raised) */}
          <Path d="M 182 186 Q 210 166 214 138" fill="none" stroke={OUTLINE} strokeWidth={4} strokeLinecap="round" />
          <Circle cx="215" cy="136" r="9" fill="#FDE68A" stroke={OUTLINE} strokeWidth={3.2} />

          {/* Soft Rounded Pastel Body */}
          <Rect x="92" y="108" width="96" height="136" rx="48" fill="#A7F3D0" stroke={OUTLINE} strokeWidth={4} />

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

          {/* Cheerful Open Smile */}
          <Ellipse cx="140" cy="178" rx="14" ry="11" fill="#FB7185" stroke={OUTLINE} strokeWidth={3.5} />
        </Svg>

        {/* Hand-drawn "YEAH!" Speech Bubble */}
        <Animated.View
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            opacity: bubbleOpacity,
            transform: [{ scale: bubbleScale }],
          }}
        >
          <Svg width={120} height={74} viewBox="0 0 120 74">
            <Path
              d="M 8 14 C 8 4, 112 4, 112 28 C 112 52, 88 56, 56 56 L 38 70 L 40 56 C 18 56, 8 42, 8 14 Z"
              fill="#FEF08A"
              stroke={OUTLINE}
              strokeWidth={3.5}
              strokeLinejoin="round"
            />
            <SvgText x="60" y="38" fontSize="22" fontWeight="900" fill="#0B7A44" textAnchor="middle">
              YEAH!
            </SvgText>
          </Svg>
        </Animated.View>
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

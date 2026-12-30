import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, Modal, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Polygon } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { playGentleSound } from '@/services/pipAudio';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

interface CheerBalloonsOverlayProps {
  visible: boolean;
  childName?: string;
  onComplete?: () => void;
}

const BALLOONS = [
  { x: 0.08, color: '#F472B6', delay: 0, duration: 2700, scale: 1.0 },
  { x: 0.22, color: '#34D399', delay: 140, duration: 2900, scale: 0.9 },
  { x: 0.38, color: '#60A5FA', delay: 60, duration: 2600, scale: 1.1 },
  { x: 0.54, color: '#FBBF24', delay: 200, duration: 2800, scale: 0.95 },
  { x: 0.70, color: '#A78BFA', delay: 90, duration: 2750, scale: 1.05 },
  { x: 0.85, color: '#FB7185', delay: 170, duration: 2850, scale: 0.9 },
  { x: 0.15, color: '#FBBF24', delay: 320, duration: 2600, scale: 0.85 },
  { x: 0.46, color: '#34D399', delay: 280, duration: 2700, scale: 1.0 },
  { x: 0.78, color: '#60A5FA', delay: 350, duration: 2650, scale: 0.95 },
];

const STARS = [
  { x: 0.12, color: '#FBBF24', delay: 100, size: 26 },
  { x: 0.32, color: '#F472B6', delay: 220, size: 22 },
  { x: 0.62, color: '#34D399', delay: 150, size: 28 },
  { x: 0.88, color: '#A78BFA', delay: 260, size: 24 },
];

export const CheerBalloonsOverlay: React.FC<CheerBalloonsOverlayProps> = ({
  visible,
  childName,
  onComplete,
}) => {
  const balloonAnims = useRef(BALLOONS.map(() => new Animated.Value(0))).current;
  const starAnims = useRef(STARS.map(() => new Animated.Value(0))).current;
  const badgeScale = useRef(new Animated.Value(0.5)).current;
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!visible) return;

    balloonAnims.forEach((a) => a.setValue(0));
    starAnims.forEach((a) => a.setValue(0));
    badgeScale.setValue(0.5);
    badgeOpacity.setValue(0);

    // Play "Yeah!" voice + success chime + haptics together
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Optional
    }
    try {
      playGentleSound('success', true);
    } catch {
      // Optional
    }
    try {
      Speech.speak('Yeah!', { language: 'en-US', pitch: 1.35, rate: 0.95 });
    } catch {
      // Optional
    }

    const animations = [
      ...balloonAnims.map((anim, i) =>
        Animated.sequence([
          Animated.delay(BALLOONS[i].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: BALLOONS[i].duration,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ])
      ),
      ...starAnims.map((anim, i) =>
        Animated.sequence([
          Animated.delay(STARS[i].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2400,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ])
      ),
      Animated.sequence([
        Animated.parallel([
          Animated.spring(badgeScale, {
            toValue: 1,
            friction: 5,
            tension: 120,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(badgeOpacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
        Animated.delay(2200),
        Animated.timing(badgeOpacity, {
          toValue: 0,
          duration: 350,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ];

    Animated.parallel(animations).start();

    const timer = setTimeout(() => {
      onCompleteRef.current?.();
    }, 3200);

    return () => {
      clearTimeout(timer);
    };
  }, [visible, balloonAnims, starAnims, badgeScale, badgeOpacity]);

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <View style={styles.overlay} pointerEvents="none">
      {/* Rising Cheer Balloons */}
      {BALLOONS.map((b, idx) => {
        const translateY = balloonAnims[idx].interpolate({
          inputRange: [0, 1],
          outputRange: [SCREEN_H + 60, -140],
        });
        const translateX = balloonAnims[idx].interpolate({
          inputRange: [0, 0.25, 0.5, 0.75, 1],
          outputRange: [0, -14, 14, -10, 8],
        });
        return (
          <Animated.View
            key={`balloon-${idx}`}
            style={[
              styles.item,
              {
                left: b.x * SCREEN_W - 26,
                transform: [{ translateY }, { translateX }, { scale: b.scale }],
              },
            ]}
          >
            <Svg width={52} height={82} viewBox="0 0 52 82">
              <Path
                d="M 26 52 Q 20 64 28 74 Q 24 78 26 82"
                fill="none"
                stroke="#64748B"
                strokeWidth={2}
              />
              <Ellipse
                cx="26"
                cy="26"
                rx="22"
                ry="25"
                fill={b.color}
                stroke="#1E293B"
                strokeWidth={2.5}
              />
              <Ellipse cx="18" cy="18" rx="5" ry="8" fill="#FFFFFF" opacity={0.45} />
            </Svg>
          </Animated.View>
        );
      })}

      {/* Rising Stars & Confetti */}
      {STARS.map((s, idx) => {
        const translateY = starAnims[idx].interpolate({
          inputRange: [0, 1],
          outputRange: [SCREEN_H * 0.85, -80],
        });
        const rotate = starAnims[idx].interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '360deg'],
        });
        return (
          <Animated.View
            key={`star-${idx}`}
            style={[
              styles.item,
              {
                left: s.x * SCREEN_W,
                transform: [{ translateY }, { rotate }],
              },
            ]}
          >
            <Svg width={s.size} height={s.size} viewBox="0 0 32 32">
              <Polygon
                points="16,2 20,11 30,11 22,17 25,27 16,21 7,27 10,17 2,11 12,11"
                fill={s.color}
                stroke="#1E293B"
                strokeWidth={2}
              />
            </Svg>
          </Animated.View>
        );
      })}

      {/* Center Cheer Badge */}
      <Animated.View
        style={[
          styles.badge,
          {
            opacity: badgeOpacity,
            transform: [{ scale: badgeScale }],
          },
        ]}
      >
        <Svg width={240} height={84} viewBox="0 0 240 84">
          <Circle cx="24" cy="24" r="8" fill="#FBBF24" />
          <Circle cx="216" cy="24" r="8" fill="#F472B6" />
        </Svg>
        <View style={styles.badgePill}>
          <Animated.Text style={styles.badgeText}>
            🎉 Yeah! නියමයි{childName ? `, ${childName}` : ''}! 🌟
          </Animated.Text>
        </View>
      </Animated.View>
    </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    elevation: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  item: {
    position: 'absolute',
    top: 0,
  },
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    position: 'absolute',
    backgroundColor: '#0B7A44',
    paddingHorizontal: 26,
    paddingVertical: 14,
    borderRadius: 24,
    borderBottomWidth: 5,
    borderBottomColor: '#065F46',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
});

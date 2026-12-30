/**
 * nena-man · frontend/components/reading-support/DifficultyIndicator.tsx
 * Minimal icon-only speedometer difficulty indicator for Module 2 Reading Session.
 *
 * - Default screen shows ONLY the compact speedometer (zero difficulty text).
 * - Arc colour & needle position update dynamically from the real ML prediction:
 *     Easy   → #65BF87, needle left
 *     Medium → #F5CE56, needle centre
 *     Hard   → #ED7373, needle right
 * - Single tap opens a compact floating popover ("පාඨයේ දුෂ්කරතාව") with
 *   three informational horizontal level cards (non-selectable).
 * - Dismisses on tapping anywhere outside the card or tapping the close icon.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
  Animated,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path, Circle, Polygon } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import type { DifficultyLevel } from '@/api/types';
import { M2Colors } from './tokens';
import { useReducedMotion } from './useReducedMotion';

interface DifficultyIndicatorProps {
  level: DifficultyLevel | string;
}

type NormalizedLevel = 'Easy' | 'Medium' | 'Hard';

const LEVEL_SPECS: Record<
  NormalizedLevel,
  {
    key: NormalizedLevel;
    label: string;
    a11yLabel: string;
    color: string;
    tintBg: string;
    angleDeg: number;
  }
> = {
  Easy: {
    key: 'Easy',
    label: 'පහසු',
    a11yLabel: 'පාඨයේ දුෂ්කරතාව: පහසු',
    color: '#65BF87',
    tintBg: '#EDF8F1',
    angleDeg: -56,
  },
  Medium: {
    key: 'Medium',
    label: 'මධ්‍යම',
    a11yLabel: 'පාඨයේ දුෂ්කරතාව: මධ්‍යම',
    color: '#F5CE56',
    tintBg: '#FEF9E6',
    angleDeg: 0,
  },
  Hard: {
    key: 'Hard',
    label: 'ඉහළ',
    a11yLabel: 'පාඨයේ දුෂ්කරතාව: ඉහළ',
    color: '#ED7373',
    tintBg: '#FDEFEF',
    angleDeg: 56,
  },
};

const LEVEL_ORDER: NormalizedLevel[] = ['Easy', 'Medium', 'Hard'];

function normalizeDifficulty(level: DifficultyLevel | string): NormalizedLevel {
  const lower = String(level || '').toLowerCase();
  if (lower === 'easy') return 'Easy';
  if (lower === 'hard') return 'Hard';
  return 'Medium';
}

export default function DifficultyIndicator({ level }: DifficultyIndicatorProps) {
  const normalized = normalizeDifficulty(level);
  const spec = LEVEL_SPECS[normalized];
  const reduceMotion = useReducedMotion();
  const { width: windowWidth } = useWindowDimensions();

  const triggerRef = useRef<View>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [anchor, setAnchor] = useState({ x: 16, y: 120, height: 44 });

  // Subtle needle angle transition (-56deg .. 0deg .. +56deg)
  const needleAnim = useRef(new Animated.Value(spec.angleDeg)).current;

  useEffect(() => {
    if (reduceMotion) {
      needleAnim.setValue(spec.angleDeg);
      return;
    }
    Animated.timing(needleAnim, {
      toValue: spec.angleDeg,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [spec.angleDeg, reduceMotion, needleAnim]);

  const needleRotate = needleAnim.interpolate({
    inputRange: [-60, 60],
    outputRange: ['-60deg', '60deg'],
  });

  // Popover fade & scale transition
  const popOpacity = useRef(new Animated.Value(0)).current;
  const popScale = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    if (!popoverOpen) return;
    if (reduceMotion) {
      popOpacity.setValue(1);
      popScale.setValue(1);
      return;
    }
    popOpacity.setValue(0);
    popScale.setValue(0.95);
    Animated.parallel([
      Animated.timing(popOpacity, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(popScale, {
        toValue: 1,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start();
  }, [popoverOpen, reduceMotion, popOpacity, popScale]);

  const handleOpenPopover = () => {
    const node = triggerRef.current;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((x, y, _w, height) => {
        if (typeof x === 'number' && typeof y === 'number') {
          setAnchor({ x, y, height: height || 44 });
        }
        setPopoverOpen(true);
      });
    } else {
      setPopoverOpen(true);
    }
  };

  const popoverWidth = Math.min(284, Math.max(240, windowWidth - 32));
  const popoverLeft = Math.min(
    Math.max(16, anchor.x),
    Math.max(16, windowWidth - popoverWidth - 16)
  );
  const popoverTop = anchor.y + anchor.height + 8;

  return (
    <>
      <View ref={triggerRef} collapsable={false}>
        <TouchableOpacity
          onPress={handleOpenPopover}
          activeOpacity={0.78}
          style={styles.iconBtn}
          accessibilityRole="button"
          accessibilityLabel={spec.a11yLabel}
          accessibilityHint="පාඨයේ දුෂ්කරතාව බැලීමට ඔබන්න"
        >
          {/* Minimalist Speedometer Arc */}
          <View style={styles.gaugeWrap} importantForAccessibility="no-hide-descendants">
            <Svg width={30} height={22} viewBox="0 0 36 26">
              <Path
                d="M 5 21 A 13 13 0 0 1 31 21"
                stroke={spec.color}
                strokeWidth={5}
                strokeLinecap="round"
                fill="none"
              />
            </Svg>

            {/* Tapered Needle pivoting cleanly at arc centre */}
            <Animated.View
              style={[
                styles.needlePivot,
                { transform: [{ rotate: needleRotate }] },
              ]}
            >
              <Svg width={10} height={22} viewBox="0 0 10 22">
                <Polygon points="5,0 7.2,11 2.8,11" fill="#32463C" />
                <Circle cx={5} cy={11} r={2.6} fill="#32463C" />
              </Svg>
            </Animated.View>
          </View>
        </TouchableOpacity>
      </View>

      {/* Transparent full-screen Modal ensures outside taps ALWAYS dismiss */}
      <Modal
        visible={popoverOpen}
        transparent
        animationType="none"
        onRequestClose={() => setPopoverOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setPopoverOpen(false)}
          accessibilityLabel="වසන්න"
        >
          <Animated.View
            onStartShouldSetResponder={() => true}
            style={[
              styles.popoverCard,
              {
                width: popoverWidth,
                left: popoverLeft,
                top: popoverTop,
                opacity: popOpacity,
                transform: [{ scale: popScale }],
              },
            ]}
          >
            <View style={styles.popoverHeader}>
              <AppText size="sm" weight="extrabold" color={M2Colors.text}>
                පාඨයේ දුෂ්කරතාව
              </AppText>
              <TouchableOpacity
                onPress={() => setPopoverOpen(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.closeBtn}
                accessibilityRole="button"
                accessibilityLabel="වසන්න"
              >
                <Ionicons name="close" size={16} color={M2Colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.levelsRow}>
              {LEVEL_ORDER.map((lvlKey) => {
                const item = LEVEL_SPECS[lvlKey];
                const isActive = lvlKey === normalized;
                return (
                  <View
                    key={lvlKey}
                    accessibilityRole="text"
                    accessibilityLabel={`${item.label}${isActive ? ', වත්මන් මට්ටම' : ''}`}
                    style={[
                      styles.levelItem,
                      isActive && {
                        backgroundColor: item.tintBg,
                        borderColor: item.color,
                        borderWidth: 1.5,
                      },
                    ]}
                  >
                    <View style={[styles.levelBar, { backgroundColor: item.color }]} />
                    <AppText
                      size="xs"
                      weight={isActive ? 'extrabold' : 'semibold'}
                      color={isActive ? '#172820' : M2Colors.textSecondary}
                      align="center"
                    >
                      {item.label}
                    </AppText>
                    <View style={styles.checkSlot}>
                      {isActive && (
                        <View style={styles.checkBadge}>
                          <Ionicons name="checkmark" size={11} color="#FFFFFF" />
                        </View>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: M2Colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gaugeWrap: {
    width: 30,
    height: 22,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  needlePivot: {
    position: 'absolute',
    width: 10,
    height: 22,
    bottom: -6,
    left: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 40, 32, 0.08)',
  },
  popoverCard: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: M2Colors.borderSubtle,
    shadowColor: '#0F1E14',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 6,
  },
  popoverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: M2Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  levelItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: 'transparent',
    gap: 7,
  },
  levelBar: {
    width: '78%',
    height: 7,
    borderRadius: 4,
  },
  checkSlot: {
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBadge: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#1F9D55',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

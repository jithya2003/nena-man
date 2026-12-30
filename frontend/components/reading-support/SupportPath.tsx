/**
 * nena-man · frontend/components/reading-support/SupportPath.tsx
 * Minimal, icon-driven guided learning path for Module 2 Progressive Reading Support.
 *
 * Design principles:
 *   - Independent Attempt (Level 0) is a prerequisite tracked internally, NOT shown here.
 *   - Inapplicable conditional stages are completely omitted (never shown as locked).
 *   - Zero redundant status badges, text ("දැන්", "අගුළුලා ඇත", "සම්පූර්ණයි"), or numbering.
 *   - State is communicated via icons, colours, borders, and emphasis:
 *       Completed → green checkmark
 *       Active    → soft green background, green border, active play icon
 *       Locked    → muted surface with lock icon
 *   - Full Sinhala status descriptions are preserved internally via accessibilityLabel.
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { M2Colors, M2StepMeta } from './tokens';
import { useReducedMotion } from './useReducedMotion';

export type SupportStageStatus = 'completed' | 'current' | 'locked' | 'skipped';

interface SupportPathProps {
  currentSupportLevel: 0 | 1 | 2 | 3 | 4;
  applicableLevels: (1 | 2 | 3 | 4)[];
  isWord?: boolean;
  getItemStatus: (level: 1 | 2 | 3 | 4) => SupportStageStatus;
  onSelectLevel: (level: 1 | 2 | 3 | 4) => void;
  audioLabelOverride?: string;
}

interface PathRowProps {
  level: 1 | 2 | 3 | 4;
  label: string;
  status: SupportStageStatus;
  isLast: boolean;
  reduceMotion: boolean;
  onPress: () => void;
}

function PathRow({
  label,
  status,
  isLast,
  reduceMotion,
  onPress,
}: PathRowProps) {
  const isCurrent = status === 'current';
  const isCompleted = status === 'completed';
  const isLocked = status === 'locked';

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const prevStatusRef = useRef<SupportStageStatus>(status);

  // Subtle one-shot confirmation pop when a step becomes completed or active
  useEffect(() => {
    if (prevStatusRef.current !== status && !reduceMotion) {
      if (status === 'completed' || status === 'current') {
        scaleAnim.setValue(0.92);
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 120,
          friction: 9,
          useNativeDriver: true,
        }).start();
      }
    }
    prevStatusRef.current = status;
  }, [status, reduceMotion, scaleAnim]);

  const a11yStatus = isCurrent
    ? 'දැනට ක්‍රියාත්මක පියවර'
    : isCompleted
      ? 'සම්පූර්ණයි'
      : 'අගුළුලා ඇත';

  return (
    <View style={styles.rowWrap}>
      {/* Left track: status icon circle + subtle connector line */}
      <View style={styles.trackCol}>
        <Animated.View
          style={[
            styles.nodeCircle,
            isCompleted && styles.nodeCompleted,
            isCurrent && styles.nodeCurrent,
            isLocked && styles.nodeLocked,
            { transform: [{ scale: scaleAnim }] },
          ]}
        >
          {isCompleted ? (
            <Ionicons name="checkmark" size={16} color="#FFFFFF" />
          ) : isCurrent ? (
            <Ionicons name="play" size={13} color="#FFFFFF" style={{ marginLeft: 2 }} />
          ) : (
            <Ionicons name="lock-closed" size={12} color={M2Colors.textMuted} />
          )}
        </Animated.View>
        {!isLast && (
          <View
            style={[
              styles.connector,
              isCompleted && styles.connectorCompleted,
            ]}
          />
        )}
      </View>

      {/* Right clean stage card — label only, no redundant badges/numbering */}
      <TouchableOpacity
        disabled={isLocked}
        activeOpacity={isLocked ? 1 : 0.78}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ disabled: isLocked, selected: isCurrent }}
        accessibilityLabel={`${label} — ${a11yStatus}`}
        style={[
          styles.stepCard,
          isLast && { marginBottom: 0 },
          isCurrent && styles.stepCardCurrent,
          isCompleted && styles.stepCardCompleted,
          isLocked && styles.stepCardLocked,
        ]}
      >
        <AppText
          size="sm"
          weight={isCurrent ? 'extrabold' : 'bold'}
          color={
            isLocked
              ? M2Colors.textMuted
              : isCurrent
                ? M2Colors.text
                : M2Colors.primary
          }
          style={{ flex: 1 }}
        >
          {label}
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

export default function SupportPath({
  applicableLevels,
  isWord = false,
  getItemStatus,
  onSelectLevel,
  audioLabelOverride,
}: SupportPathProps) {
  const reduceMotion = useReducedMotion();

  const nodes = applicableLevels
    .map((lvl) => {
      const label =
        lvl === 1
          ? isWord
            ? 'අකුරෙන් අකුර බලමු'
            : M2StepMeta[1].label
          : lvl === 3 && audioLabelOverride
            ? audioLabelOverride
            : M2StepMeta[lvl].label;
      return {
        level: lvl,
        label,
        status: getItemStatus(lvl),
      };
    })
    .filter((node) => node.status !== 'skipped');

  if (nodes.length === 0) return null;

  return (
    <View
      style={styles.container}
      accessibilityRole="list"
      accessibilityLabel="පියවරෙන් පියවර"
    >
      <View style={styles.header}>
        <Ionicons name="footsteps-outline" size={18} color={M2Colors.primary} />
        <AppText size="sm" weight="extrabold" color={M2Colors.text}>
          පියවරෙන් පියවර
        </AppText>
      </View>

      <View style={styles.pathList}>
        {nodes.map((node, index) => (
          <PathRow
            key={`path-step-${node.level}`}
            level={node.level}
            label={node.label}
            status={node.status}
            isLast={index === nodes.length - 1}
            reduceMotion={reduceMotion}
            onPress={() => {
              if (node.status !== 'locked') onSelectLevel(node.level);
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: M2Colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: M2Colors.borderSubtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  pathList: {
    paddingLeft: 2,
  },
  rowWrap: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  trackCol: {
    width: 30,
    alignItems: 'center',
    marginRight: 10,
  },
  nodeCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    zIndex: 1,
  },
  nodeCompleted: {
    backgroundColor: M2Colors.primary,
  },
  nodeCurrent: {
    backgroundColor: M2Colors.primary,
    borderWidth: 3,
    borderColor: M2Colors.primarySoft,
    width: 30,
    height: 30,
    borderRadius: 15,
    marginTop: 9,
  },
  nodeLocked: {
    backgroundColor: M2Colors.surfaceLocked,
    borderWidth: 1.5,
    borderColor: M2Colors.border,
  },
  connector: {
    flex: 1,
    width: 2.5,
    backgroundColor: M2Colors.border,
    marginVertical: 2,
    borderRadius: 2,
    minHeight: 8,
  },
  connectorCompleted: {
    backgroundColor: M2Colors.primaryBorder,
  },
  stepCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 8,
    gap: 10,
  },
  stepCardCurrent: {
    backgroundColor: M2Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: M2Colors.primary,
  },
  stepCardCompleted: {
    backgroundColor: M2Colors.surface,
    borderWidth: 1,
    borderColor: M2Colors.primaryBorder,
  },
  stepCardLocked: {
    backgroundColor: M2Colors.surfaceLocked,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});

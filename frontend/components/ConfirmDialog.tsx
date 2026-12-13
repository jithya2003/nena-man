/**
 * nena-man · frontend/components/ConfirmDialog.tsx
 * Asks before an action that is easy to tap by accident. Looks the same on phones and web.
 */

import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, ThemeRadius, ThemeShadow, ThemeSpacing } from '@/constants/theme';
import AppText from '@/components/AppText';

interface ConfirmDialogProps {
  visible: boolean;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  isBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog({
  visible,
  icon,
  message,
  confirmLabel,
  cancelLabel,
  isBusy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={isBusy ? undefined : onCancel}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, ThemeShadow.md]} accessibilityViewIsModal>
          <MaterialCommunityIcons name={icon} size={48} color="#DC2626" />
          <AppText size="lg" weight="extrabold" align="center">
            {message}
          </AppText>
          <TouchableOpacity
            style={[styles.button, styles.cancel]}
            onPress={onCancel}
            disabled={isBusy}
            accessibilityRole="button"
          >
            <AppText size="md" weight="bold" align="center" color="#FFFFFF">
              {cancelLabel}
            </AppText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.confirm]}
            onPress={onConfirm}
            disabled={isBusy}
            accessibilityRole="button"
          >
            {isBusy ? (
              <ActivityIndicator color="#DC2626" />
            ) : (
              <AppText size="md" weight="bold" align="center" color="#DC2626">
                {confirmLabel}
              </AppText>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: ThemeSpacing.lg,
    backgroundColor: ThemeColors.overlay,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: ThemeSpacing.md,
    padding: ThemeSpacing.lg,
    borderRadius: ThemeRadius.xl,
    backgroundColor: ThemeColors.card,
  },
  button: {
    width: '100%',
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: ThemeSpacing.md,
    borderRadius: ThemeRadius.md,
  },
  cancel: {
    backgroundColor: ThemeColors.primary,
  },
  confirm: {
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    backgroundColor: '#FFF7F7',
  },
});

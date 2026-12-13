/**
 * nena-man · frontend/components/ProfileSettingsCard.tsx
 * Accessibility settings on the profile. Uses the same saved values as the Settings page.
 */

import React, { useState } from 'react';
import { StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, ThemeRadius, ThemeShadow, ThemeSpacing } from '@/constants/theme';
import AppText from '@/components/AppText';
import { useLanguage } from '@/context/LanguageContext';
import { FontSizeScale, useDyslexiaTheme } from '@/context/ThemeContext';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const TEXT_SIZES: Array<{ scale: FontSizeScale; labelKey: string }> = [
  { scale: 'normal', labelKey: 'profile.settings.normal' },
  { scale: 'large', labelKey: 'profile.settings.large' },
  { scale: 'extra-large', labelKey: 'profile.settings.extraLarge' },
];

export default function ProfileSettingsCard() {
  const { t } = useLanguage();
  const theme = useDyslexiaTheme();
  const [isSizeOpen, setIsSizeOpen] = useState(false);
  const currentSize = TEXT_SIZES.find((s) => s.scale === theme.fontSizeScale) || TEXT_SIZES[0];

  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        <MaterialCommunityIcons name="cog" size={24} color={ThemeColors.primary} />
        <AppText size="lg" weight="extrabold" style={styles.flex}>
          {t('profile.settings.title')}
        </AppText>
      </View>

      <View style={[styles.card, ThemeShadow.sm]}>
        <View style={styles.row}>
          <MaterialCommunityIcons
            name="format-letter-case"
            size={24}
            color={ThemeColors.primary}
          />
          <AppText size="sm" weight="semibold" style={styles.flex}>
            {t('profile.settings.textSize')}
          </AppText>
          <TouchableOpacity
            style={styles.sizeButton}
            onPress={() => setIsSizeOpen(!isSizeOpen)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityState={{ expanded: isSizeOpen }}
            accessibilityLabel={t('profile.settings.textSize')}
          >
            <AppText size="sm" weight="bold">
              {t(currentSize.labelKey)}
            </AppText>
            <MaterialCommunityIcons
              name={isSizeOpen ? 'chevron-up' : 'chevron-down'}
              size={20}
              color={ThemeColors.textPrimary}
            />
          </TouchableOpacity>
        </View>

        {isSizeOpen && (
          <View style={styles.sizeOptions}>
            {TEXT_SIZES.map(({ scale, labelKey }) => {
              const isSelected = scale === currentSize.scale;
              return (
                <TouchableOpacity
                  key={scale}
                  style={[styles.sizeOption, isSelected && styles.sizeOptionSelected]}
                  onPress={() => {
                    theme.setFontSizeScale(scale);
                    setIsSizeOpen(false);
                  }}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: isSelected }}
                >
                  <AppText
                    size="sm"
                    weight="bold"
                    align="center"
                    color={isSelected ? '#FFFFFF' : ThemeColors.textPrimary}
                  >
                    {t(labelKey)}
                  </AppText>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <ToggleRow
          icon="volume-high"
          label={t('profile.settings.sound')}
          value={theme.audioAssistance}
          onChange={theme.setAudioAssistance}
        />
        <ToggleRow
          icon="book-open-page-variant-outline"
          label={t('profile.settings.reading')}
          hint={t('profile.settings.readingHint')}
          value={theme.increasedSpacing}
          onChange={theme.setIncreasedSpacing}
        />
        <ToggleRow
          icon="motion-pause-outline"
          label={t('profile.settings.motion')}
          value={theme.reduceMotion}
          onChange={theme.setReduceMotion}
        />
      </View>
    </View>
  );
}

interface ToggleRowProps {
  icon: IconName;
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

function ToggleRow({ icon, label, hint, value, onChange }: ToggleRowProps) {
  return (
    <View style={[styles.row, styles.rowBorder]}>
      <MaterialCommunityIcons name={icon} size={24} color={ThemeColors.primary} />
      <View style={styles.flex}>
        <AppText size="sm" weight="semibold">
          {label}
        </AppText>
        {hint && (
          <AppText size="xs" color={ThemeColors.textSecondary}>
            {hint}
          </AppText>
        )}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: '#CBD5E1', true: ThemeColors.primary }}
        thumbColor="#FFFFFF"
        // react-native-web ignores thumbColor while the switch is on
        {...({ activeThumbColor: '#FFFFFF' } as object)}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: ThemeSpacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  flex: {
    flex: 1,
  },
  card: {
    backgroundColor: ThemeColors.card,
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
    paddingHorizontal: ThemeSpacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.md,
    minHeight: 56,
    paddingVertical: ThemeSpacing.sm,
  },
  rowBorder: {
    borderTopWidth: 1,
    borderTopColor: ThemeColors.borderLight,
  },
  sizeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.xs,
    minHeight: 40,
    paddingHorizontal: ThemeSpacing.md,
    borderRadius: ThemeRadius.full,
    backgroundColor: ThemeColors.surfaceIceBlue,
  },
  sizeOptions: {
    flexDirection: 'row',
    gap: ThemeSpacing.sm,
    paddingBottom: ThemeSpacing.md,
  },
  sizeOption: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ThemeRadius.md,
    backgroundColor: ThemeColors.primaryLight,
    padding: ThemeSpacing.xs,
  },
  sizeOptionSelected: {
    backgroundColor: ThemeColors.primary,
  },
});

import React from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '@/components/AppText';
import { ThemeColors, ThemeRadius, ThemeSpacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';

/** Marks values that come from a mocked module, not from a real measurement. */
export default function DemoTag() {
  const { t } = useLanguage();
  return (
    <View style={styles.tag}>
      <AppText size="xs" weight="bold" color={ThemeColors.textAmber}>
        {t('profile.data.demo')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: ThemeColors.surfaceAmber,
    borderWidth: 1,
    borderColor: ThemeColors.accentBorder,
    borderRadius: ThemeRadius.full,
    paddingHorizontal: ThemeSpacing.sm,
  },
});

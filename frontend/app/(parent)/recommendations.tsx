import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ThemeColors,
  ThemeSpacing,
  ThemeRadius,
  ThemeShadow,
} from '@/constants/theme';
import AppText from '@/components/AppText';
import Card from '@/components/Card';
import NavBar from '@/components/NavBar';
import BottomNav from '@/components/BottomNav';
import M3RecommendationCard from '@/components/M3RecommendationCard';
import DemoTag from '@/components/DemoTag';
import { IS_RECOMMENDATION_DEMO } from '@/config/flags';
import { useChildReport } from '@/hooks/useChildReport';
import { useCurrentChild } from '@/store/hooks';
import { useLanguage } from '@/context/LanguageContext';

export default function RecommendationsScreen() {
  const { language } = useLanguage();
  const { currentChild } = useCurrentChild();
  const activeChildName = currentChild?.name || (language === 'si' ? 'ශිෂ්‍යයා' : 'Student');
  const activeChildId = currentChild?.id || '';

  const { recommendation, isCloudUnavailable, reload } = useChildReport(activeChildId);

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Universal App Bar */}
      <NavBar
        title={language === 'si' ? 'ඊළඟ ක්‍රියාකාරකම' : 'Next Activity'}
        subtitle={activeChildName}
        showBack={true}
        fallbackRoute="/(parent)/dashboard"
        showSettings={true}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Notice banner if no active child selected */}
        {!activeChildId && (
          <Card style={styles.noticeCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <AppText size="lg">ℹ️</AppText>
              <View style={{ flex: 1 }}>
                <AppText size="xs" weight="bold" color={ThemeColors.textPrimary}>
                  {language === 'si' ? 'ශිෂ්‍යයෙකු තෝරාගෙන නොමැත' : 'No Student Profile Selected'}
                </AppText>
                <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 2 }}>
                  {language === 'si'
                    ? 'මුල් පිටුවෙන් දරුවෙකු තෝරන්න හෝ සම්බන්ධ කරන්න.'
                    : 'Choose or link a child on the dashboard.'}
                </AppText>
              </View>
            </View>
          </Card>
        )}

        {activeChildId ? (
          recommendation?.status === 'ok' ? (
            <>
              {IS_RECOMMENDATION_DEMO && <DemoTag />}
              <M3RecommendationCard data={recommendation.data} showLauncher={true} />
            </>
          ) : (
            <Card style={styles.stateCard}>
              <View style={{ alignItems: 'center', paddingVertical: ThemeSpacing.md, gap: 8 }}>
                {!recommendation ? (
                  <ActivityIndicator size="small" color={ThemeColors.primary} />
                ) : recommendation.status === 'unavailable' || isCloudUnavailable ? (
                  <>
                    <AppText size="sm" weight="bold" style={{ textAlign: 'center' }}>
                      {language === 'si' ? 'නිර්දේශය ලබාගත නොහැකි විය.' : 'The recommendation could not be loaded.'}
                    </AppText>
                    <TouchableOpacity onPress={reload} style={styles.retryBtn} accessibilityRole="button">
                      <AppText size="sm" weight="bold" color={ThemeColors.primary}>
                        {language === 'si' ? 'නැවත උත්සාහ කරන්න' : 'Try again'}
                      </AppText>
                    </TouchableOpacity>
                  </>
                ) : (
                  <>
                    <AppText size="sm" weight="bold" style={{ textAlign: 'center' }}>
                      {language === 'si' ? 'තවමත් දත්ත නැත' : 'No data yet'}
                    </AppText>
                    <AppText size="xs" color={ThemeColors.textSecondary} style={{ textAlign: 'center' }}>
                      {language === 'si'
                        ? 'දරුවා කියවීමක් අවසන් කළ පසු නිර්දේශයක් ලැබේ.'
                        : 'A recommendation appears after the child finishes a reading.'}
                    </AppText>
                  </>
                )}
              </View>
            </Card>
          )
        ) : null}

        <View style={{ height: ThemeSpacing.xxxl }} />
      </ScrollView>

      {/* Universal Bottom Navigation */}
      <BottomNav role="parent" activeTab="recommendations" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  retryBtn: {
    minHeight: 44,
    justifyContent: 'center',
  },
  container: {
    flex: 1,
    backgroundColor: ThemeColors.background,
  },
  scroll: {
    padding: ThemeSpacing.md,
    gap: ThemeSpacing.md,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  noticeCard: {
    backgroundColor: ThemeColors.surface,
    borderRadius: ThemeRadius.md,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  stateCard: {
    backgroundColor: ThemeColors.card,
    borderRadius: ThemeRadius.lg,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

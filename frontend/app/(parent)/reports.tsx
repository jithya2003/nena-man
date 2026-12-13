import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ThemeColors,
  ThemeSpacing,
  ThemeRadius,
  ThemeShadow,
} from '@/constants/theme';
import { BehaviorBadge } from '@/components/Badge';
import AppText from '@/components/AppText';
import Card from '@/components/Card';
import ProgressBar from '@/components/ProgressBar';
import NavBar from '@/components/NavBar';
import BottomNav from '@/components/BottomNav';
import M3RecommendationCard from '@/components/M3RecommendationCard';
import DemoTag from '@/components/DemoTag';
import PdfReportModal from '@/components/PdfReportModal';
import { IS_RECOMMENDATION_DEMO, USE_MOCK_READING_ANALYSIS } from '@/config/flags';
import { ERROR_GUIDANCE } from '@/constants/errorGuidance';
import { useChildReport } from '@/hooks/useChildReport';
import { useCurrentChild } from '@/store/hooks';
import { useLanguage } from '@/context/LanguageContext';
import { countErrors } from '@/utils/practiceHints';
import type { BehaviorState, ErrorType } from '@/types';

const ERROR_COLORS: Record<ErrorType, string> = {
  substitution: ThemeColors.m1,
  omission: ThemeColors.error,
  reversal: ThemeColors.warning,
  hesitation: ThemeColors.info,
};

const BEHAVIORS: BehaviorState[] = ['focused', 'engaged', 'frustrated', 'distracted', 'tired'];

function isKnownBehavior(state: string): state is BehaviorState {
  return BEHAVIORS.includes(state as BehaviorState);
}

/** Local calendar date, e.g. 2026-12-13. */
function formatDate(time: number): string {
  if (!time) return '—';
  const date = new Date(time);
  const pad = (n: number) => `${n}`.padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export default function ReportsScreen() {
  const router = useRouter();
  const { language } = useLanguage();
  const [showReport, setShowReport] = useState(false);
  const { currentChild } = useCurrentChild();

  const activeChildName = currentChild?.name || (language === 'si' ? 'ශිෂ්‍යයා' : 'Student');
  const activeChildGrade = currentChild?.grade;
  const activeChildId = currentChild?.id && currentChild.id !== 'child_default' ? currentChild.id : '';

  const { sessions, recommendation, isLoading, isCloudUnavailable } = useChildReport(activeChildId);
  const hasErrorData = sessions.some((s) => s.results?.errorAnalysis);
  const errorCounts = countErrors(sessions);
  const totalErrors = Object.values(errorCounts).reduce((sum, count) => sum + count, 0);

  // "No data yet" would be wrong when the data could not be read
  const noDataText = isCloudUnavailable
    ? (language === 'si' ? 'දත්ත ලබාගත නොහැකි විය.' : 'The data could not be loaded.')
    : (language === 'si' ? 'තවමත් දත්ත නැත' : 'No data yet');

  return (
    <SafeAreaView style={styles.container}>
      {/* Universal Top Navigation */}
      <NavBar
        title={language === 'si' ? 'කියවීමේ වාර්තාව' : 'Reading Report'}
        subtitle={activeChildName}
        showBack={true}
        fallbackRoute="/(parent)/dashboard"
        showSettings={true}
        showLogout={false}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Child Profile Quick Bar */}
        <View style={styles.childHeaderCard}>
          <View style={styles.childAvatar}>
            <AppText size="lg" weight="bold" color={ThemeColors.textPrimary}>
              {activeChildName.charAt(0)}
            </AppText>
          </View>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0 }}>
            <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary}>
              {activeChildName} — {language === 'si' ? 'ප්‍රගති වාර්තාව' : 'Progress Report'}
            </AppText>
            <AppText size="xs" color={ThemeColors.textSecondary}>
              {activeChildGrade ? (language === 'si' ? `${activeChildGrade} ශ්‍රේණිය` : `Grade ${activeChildGrade}`) : ''}
            </AppText>
          </View>
          <TouchableOpacity
            style={styles.backDashBtn}
            onPress={() => router.replace('/(parent)/dashboard')}
            activeOpacity={0.7}
          >
            <AppText size="xs" weight="bold" color={ThemeColors.textPrimary}>
              ← {language === 'si' ? 'පුවරුවට' : 'Dashboard'}
            </AppText>
          </TouchableOpacity>
        </View>

        {/* ── PDF EMAIL PROGRESS REPORT PROMO CARD ── */}
        <View style={[styles.pdfPromoCard, ThemeShadow.sm]}>
          <View style={styles.pdfPromoInner}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexGrow: 1, flexShrink: 1, flexBasis: 220, minWidth: 0 }}>
              <View style={styles.pdfIconCircle}>
                <AppText size="lg">📄</AppText>
              </View>
              <View style={{ marginLeft: 10, flex: 1, minWidth: 0 }}>
                <AppText size="sm" weight="extrabold" color="#0B7A44">
                  {language === 'si' ? 'PDF වාර්තාව' : 'PDF Report'}
                </AppText>
                <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 2, lineHeight: 17 }}>
                  {language === 'si'
                    ? 'පසුගිය දින 7 හෝ දින 30 තුළ කියවීම් PDF ලෙස බාගන්න.'
                    : 'Download the readings of the last 7 or 30 days as a PDF.'}
                </AppText>
              </View>
            </View>

            <TouchableOpacity
              style={styles.openPdfModalBtn}
              onPress={() => setShowReport(true)}
              activeOpacity={0.8}
            >
              <AppText size="xs" weight="extrabold" color="#FFFFFF">
                {language === 'si' ? 'PDF බාගන්න' : 'Download PDF'}
              </AppText>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── M3 recommendation ──────────────── */}
        <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary} style={styles.sectionTitle}>
          {language === 'si' ? 'ඊළඟට කළ යුතු ක්‍රියාකාරකම' : 'Next Recommended Activity'}
        </AppText>
        {recommendation?.status === 'ok' && IS_RECOMMENDATION_DEMO && <DemoTag />}
        {recommendation?.status === 'ok' ? (
          <M3RecommendationCard data={recommendation.data} showLauncher={false} />
        ) : (
          <Card style={styles.emptyCard}>
            <AppText size="sm" color={ThemeColors.textSecondary} style={{ textAlign: 'center' }}>
              {activeChildId && !recommendation
                ? (language === 'si' ? 'නිර්දේශ සූදානම් කරමින් පවතී...' : 'Preparing recommendations...')
                : recommendation?.status === 'unavailable'
                ? (language === 'si' ? 'නිර්දේශය ලබාගත නොහැකි විය.' : 'The recommendation could not be loaded.')
                : noDataText}
            </AppText>
          </Card>
        )}

        {/* Reading errors */}
        <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary} style={styles.sectionTitle}>
          {language === 'si' ? 'කියවීමේ වැරදි සහ පොදු උපදෙස්' : 'Reading Errors & General Tips'}
        </AppText>
        {hasErrorData && USE_MOCK_READING_ANALYSIS && <DemoTag />}
        {!hasErrorData ? (
          <Card style={styles.emptyCard}>
            <AppText size="sm" color={ThemeColors.textSecondary} style={{ textAlign: 'center' }}>
              {isLoading ? (language === 'si' ? 'පූරණය වෙමින් පවතී...' : 'Loading...') : noDataText}
            </AppText>
          </Card>
        ) : (
          (Object.keys(ERROR_GUIDANCE) as ErrorType[]).map((type) => {
            const text = ERROR_GUIDANCE[type][language === 'si' ? 'si' : 'en'];
            const color = ERROR_COLORS[type];
            return (
              <Card
                key={type}
                style={[styles.errorDetailCard, { borderLeftWidth: 4, borderLeftColor: color }]}
              >
                <View style={styles.errorDetailHeader}>
                  <AppText size="sm" weight="bold" color={color} style={{ flexShrink: 1 }}>
                    {ERROR_GUIDANCE[type].icon} {text.label}
                  </AppText>
                  <AppText size="xl" weight="extrabold" color={color}>
                    {errorCounts[type]}
                  </AppText>
                </View>
                <ProgressBar
                  value={totalErrors > 0 ? (errorCounts[type] / totalErrors) * 100 : 0}
                  color={color}
                  height={6}
                />
                <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: ThemeSpacing.sm }}>
                  {text.description}
                </AppText>
                {errorCounts[type] > 0 && (
                  <View style={styles.tipBox}>
                    <AppText size="xs" weight="bold" color="#9A3412" style={{ flex: 1 }}>
                      {language === 'si' ? 'පොදු උපදෙස' : 'General tip'}: {text.tip}
                    </AppText>
                  </View>
                )}
              </Card>
            );
          })
        )}

        {/* Session-by-Session Breakdown */}
        <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary} style={styles.sectionTitle}>
          {language === 'si' ? 'කියවීම් ඉතිහාසය' : 'Reading History'}
        </AppText>

        {sessions.length > 0 && USE_MOCK_READING_ANALYSIS && <DemoTag />}
        {sessions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <AppText size="sm" color={ThemeColors.textSecondary} style={{ textAlign: 'center' }}>
              {isLoading ? (language === 'si' ? 'පූරණය වෙමින් පවතී...' : 'Loading...') : noDataText}
            </AppText>
          </Card>
        ) : (
          sessions.map((s) => {
            const analysis = s.results?.errorAnalysis;
            const behavior = s.results?.behaviorState?.behavioralState;
            const values = [
              {
                label: language === 'si' ? 'නිරවද්‍යතාව' : 'Accuracy',
                value: Number.isFinite(s.overallAccuracy) ? `${Math.round(s.overallAccuracy!)}%` : '—',
              },
              {
                label: language === 'si' ? 'වැරදි' : 'Errors',
                value: `${analysis?.errorCount ?? analysis?.errors?.length ?? '—'}`,
              },
              {
                label: language === 'si' ? 'තත්පර' : 'Seconds',
                value: Number.isFinite(s.durationSeconds) ? `${Math.round(s.durationSeconds)}` : '—',
              },
              {
                label: language === 'si' ? 'තරු' : 'Stars',
                value: `${s.starsEarned ?? '—'}`,
              },
            ];
            return (
              <Card key={s.sessionId} style={styles.sessionCard}>
                <View style={styles.sessionHeader}>
                  <AppText size="sm" weight="bold" color={ThemeColors.textPrimary}>
                    {formatDate(s.startTime || Date.parse(s.createdAt))}
                  </AppText>
                  {behavior && isKnownBehavior(behavior) && <BehaviorBadge state={behavior} />}
                </View>
                <View style={styles.sessionStats}>
                  {values.map(({ label, value }) => (
                    <View key={label} style={styles.sessionStat}>
                      <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary}>
                        {value}
                      </AppText>
                      <AppText size="xs" color={ThemeColors.textMuted}>
                        {label}
                      </AppText>
                    </View>
                  ))}
                </View>
              </Card>
            );
          })
        )}

        <View style={{ height: ThemeSpacing.xl }} />
      </ScrollView>

      <PdfReportModal
        visible={showReport}
        onClose={() => setShowReport(false)}
        childId={activeChildId}
        childName={activeChildName}
        grade={activeChildGrade}
        recommendation={recommendation || (activeChildId ? null : { status: 'no_data', data: null })}
      />

      {/* Universal Parent Bottom Navigation */}
      <BottomNav role="parent" activeTab="reports" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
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
  childHeaderCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ThemeRadius.lg,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    gap: 12,
  },
  childAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ThemeColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: ThemeColors.primaryBorder,
  },
  backDashBtn: {
    backgroundColor: ThemeColors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: ThemeRadius.md,
  },
  pdfPromoCard: {
    backgroundColor: '#ECFDF5',
    borderRadius: ThemeRadius.lg,
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    padding: ThemeSpacing.md,
  },
  pdfPromoInner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  pdfIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openPdfModalBtn: {
    flexGrow: 1,
    backgroundColor: ThemeColors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    borderRadius: ThemeRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    marginTop: ThemeSpacing.sm,
  },
  errorDetailCard: {
    padding: ThemeSpacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    gap: 8,
  },
  errorDetailHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  tipBox: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 10,
    borderRadius: ThemeRadius.md,
    marginTop: 4,
  },
  sessionCard: {
    padding: ThemeSpacing.md,
    backgroundColor: '#FFFFFF',
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    gap: 10,
  },
  sessionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  sessionStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
    columnGap: 8,
    borderTopWidth: 1,
    borderTopColor: ThemeColors.borderLight,
    paddingTop: 8,
  },
  sessionStat: {
    alignItems: 'center',
  },
  emptyCard: {
    padding: ThemeSpacing.lg,
    backgroundColor: '#FFFFFF',
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import DemoTag from '@/components/DemoTag';
import { StudentAvatarPhoto } from '@/components/Illustrations';
import PdfReportModal from '@/components/PdfReportModal';
import ProgressBar from '@/components/ProgressBar';
import { IS_RECOMMENDATION_DEMO, USE_MOCK_READING_ANALYSIS } from '@/config/flags';
import { ERROR_GUIDANCE } from '@/constants/errorGuidance';
import { ThemeColors, ThemeRadius, ThemeShadow, ThemeSpacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useChildReport } from '@/hooks/useChildReport';
import { recommendationService } from '@/services/recommendationService';
import { countErrors, getMissedWords, getMostCommonError } from '@/utils/practiceHints';
import { getProfileStats } from '@/utils/profileStats';
import type { LinkedPerson } from '@/types';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Average accuracy bands, the same as on the teacher dashboard. */
const GOOD_ACCURACY = 75;
const FAIR_ACCURACY = 60;

interface ParentChildOverviewProps {
  child: LinkedPerson;
  onOpenChildApp: () => void;
}

/** Parent dashboard for one child: progress, next activity, home practice and the PDF report. */
export default function ParentChildOverview({ child, onOpenChildApp }: ParentChildOverviewProps) {
  const router = useRouter();
  const { language } = useLanguage();
  const isSinhala = language === 'si';
  const tr = (si: string, en: string) => (isSinhala ? si : en);
  const { sessions, recommendation, isLoading, isCloudUnavailable, reload } = useChildReport(
    child.uid
  );
  const [isReportOpen, setIsReportOpen] = useState(false);

  const stats = getProfileStats(sessions);
  const hasSessions = sessions.length > 0;
  const missedWords = getMissedWords(sessions);
  const commonError = getMostCommonError(countErrors(sessions));
  const guidance = commonError ? ERROR_GUIDANCE[commonError][isSinhala ? 'si' : 'en'] : null;
  const hasPractice = missedWords.length > 0 || guidance !== null;

  const accuracy = stats.averageAccuracy;
  const getSummary = (value: number) => {
    if (value >= GOOD_ACCURACY) return tr('හොඳින් කියවයි', 'Reading well');
    if (value >= FAIR_ACCURACY) {
      return tr('තව ටිකක් පුහුණු විය යුතුයි', 'Needs a little more practice');
    }
    return tr('කියවීමට සහාය අවශ්‍යයි', 'Needs help with reading');
  };

  // "No data yet" would be wrong when the data could not be read
  const emptyText = isCloudUnavailable
    ? tr('දත්ත ලබාගත නොහැකි විය.', 'The data could not be loaded.')
    : tr('තවමත් දත්ත නැත', 'No data yet');

  return (
    <View style={styles.wrap}>
      <View style={[styles.card, styles.childRow, ThemeShadow.sm]}>
        <StudentAvatarPhoto size={56} showEditBadge={false} />
        <View style={styles.flex}>
          <AppText size="lg" weight="bold">
            {child.name}
          </AppText>
          {child.grade ? (
            <AppText size="sm" color={ThemeColors.textSecondary}>
              {tr(`${child.grade} ශ්‍රේණිය`, `Grade ${child.grade}`)}
            </AppText>
          ) : null}
        </View>
      </View>

      {isCloudUnavailable && (
        <View style={styles.notice}>
          <AppText size="sm" color={ThemeColors.textAmber} style={styles.flex}>
            {tr('අලුත් දත්ත ලබාගත නොහැකි විය.', 'The latest data could not be loaded.')}
          </AppText>
          <TouchableOpacity
            onPress={reload}
            style={styles.retry}
            accessibilityRole="button"
            accessibilityLabel={tr('නැවත උත්සාහ කරන්න', 'Try again')}
          >
            <MaterialCommunityIcons name="refresh" size={22} color={ThemeColors.textAmber} />
          </TouchableOpacity>
        </View>
      )}

      <Section
        icon="chart-line"
        title={tr('දරුවා කියවන ආකාරය', 'How your child is doing')}
        isDemo={hasSessions && USE_MOCK_READING_ANALYSIS}
      >
        {isLoading ? (
          <ActivityIndicator color={ThemeColors.primary} />
        ) : !hasSessions ? (
          <>
            <AppText size="md" weight="bold">
              {emptyText}
            </AppText>
            {!isCloudUnavailable && (
              <AppText size="sm" color={ThemeColors.textSecondary}>
                {tr(
                  'දරුවා පළමු කියවීම අවසන් කළ පසු ප්‍රගතිය මෙහි පෙනේ.',
                  'Progress appears here after the first reading.'
                )}
              </AppText>
            )}
            <OutlineButton label={tr('කියවීමක් අරඹමු', 'Start a reading')} onPress={onOpenChildApp} />
          </>
        ) : (
          <>
            {accuracy === null ? (
              <AppText size="md">{tr('නිරවද්‍යතා දත්ත නැත', 'No accuracy data')}</AppText>
            ) : (
              <>
                <AppText size="md" weight="bold">
                  {getSummary(accuracy)}
                </AppText>
                <View style={styles.accuracyRow}>
                  <AppText size="sm" color={ThemeColors.textSecondary} style={styles.flex}>
                    {tr('සාමාන්‍ය නිරවද්‍යතාව', 'Average accuracy')}
                  </AppText>
                  <AppText size="lg" weight="bold" color={ThemeColors.primary}>
                    {accuracy}%
                  </AppText>
                </View>
                <ProgressBar value={accuracy} color={ThemeColors.primary} height={8} />
              </>
            )}
            <View style={styles.facts}>
              <Fact label={tr('මෑත කියවීම්', 'Recent readings')} value={stats.sessionCount} />
              <Fact label={tr('අඛණ්ඩ දින', 'Days in a row')} value={stats.streak} />
            </View>
            <TouchableOpacity
              onPress={() => router.push('/(parent)/reports')}
              style={styles.link}
              accessibilityRole="button"
            >
              <AppText size="sm" weight="bold" color={ThemeColors.primary}>
                {tr('සියලු කියවීම් බලන්න', 'See all readings')}
              </AppText>
            </TouchableOpacity>
          </>
        )}
      </Section>

      <Section
        icon="star-circle-outline"
        title={tr('ඊළඟට කළ යුතු ක්‍රියාකාරකම', 'Next activity')}
        isDemo={recommendation?.status === 'ok' && IS_RECOMMENDATION_DEMO}
      >
        {!recommendation ? (
          <ActivityIndicator color={ThemeColors.primary} />
        ) : recommendation.status === 'ok' ? (
          <>
            <AppText size="md" weight="bold">
              {recommendationService.getActivityName(
                recommendation.data.nextActivityLabel,
                isSinhala
              )}
            </AppText>
            <AppText size="xs" weight="bold" color={ThemeColors.textSecondary}>
              {tr('හේතුව (අවසන් කියවීම අනුව)', 'Reason (latest reading)')}
            </AppText>
            <AppText size="sm">
              {recommendationService.getSinhalaReason(recommendation.data) ||
                tr('හේතුවක් ලැබී නැත.', 'No reason was given.')}
            </AppText>
          </>
        ) : recommendation.status === 'unavailable' ? (
          <>
            <AppText size="sm">
              {tr('නිර්දේශය ලබාගත නොහැකි විය.', 'The recommendation could not be loaded.')}
            </AppText>
            <OutlineButton label={tr('නැවත උත්සාහ කරන්න', 'Try again')} onPress={reload} />
          </>
        ) : (
          <AppText size="md">{emptyText}</AppText>
        )}
      </Section>

      <Section
        icon="home-heart"
        title={tr('ගෙදරදී පුහුණු වෙමු', 'Practise at home')}
        isDemo={hasPractice && USE_MOCK_READING_ANALYSIS}
      >
        {isLoading ? (
          <ActivityIndicator color={ThemeColors.primary} />
        ) : !hasSessions ? (
          <AppText size="md">{emptyText}</AppText>
        ) : !hasPractice ? (
          <AppText size="sm">
            {tr('වැරදුණු වචන වාර්තා වී නැත.', 'No missed words were recorded.')}
          </AppText>
        ) : (
          <>
            {missedWords.length > 0 && (
              <>
                <AppText size="sm" color={ThemeColors.textSecondary}>
                  {tr('මෙම වචන දරුවා සමඟ කියවන්න:', 'Read these words together:')}
                </AppText>
                <View style={styles.words}>
                  {missedWords.map((word) => (
                    <View key={word} style={styles.word}>
                      <AppText size="md" weight="bold">
                        {word}
                      </AppText>
                    </View>
                  ))}
                </View>
              </>
            )}
            {guidance && (
              <View style={styles.tip}>
                <AppText size="sm" weight="bold">
                  {tr('වැඩිපුරම සිදු වූ වැරැද්ද', 'Most common error')}: {guidance.label}
                </AppText>
                <AppText size="sm">
                  {tr('පොදු උපදෙස', 'General tip')}: {guidance.tip}
                </AppText>
              </View>
            )}
          </>
        )}
      </Section>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={() => setIsReportOpen(true)}
        accessibilityRole="button"
      >
        <MaterialCommunityIcons name="file-download-outline" size={22} color="#FFFFFF" />
        <AppText size="sm" weight="bold" color="#FFFFFF">
          {tr('PDF වාර්තාව', 'PDF report')}
        </AppText>
      </TouchableOpacity>

      <PdfReportModal
        visible={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        childId={child.uid}
        childName={child.name}
        grade={child.grade}
        recommendation={recommendation}
      />
    </View>
  );
}

interface SectionProps {
  icon: IconName;
  title: string;
  isDemo: boolean;
  children: React.ReactNode;
}

function Section({ icon, title, isDemo, children }: SectionProps) {
  return (
    <View style={[styles.card, ThemeShadow.sm]}>
      <View style={styles.sectionTitle}>
        <MaterialCommunityIcons name={icon} size={24} color={ThemeColors.primary} />
        <AppText size="md" weight="bold" style={styles.titleText}>
          {title}
        </AppText>
        {isDemo && <DemoTag />}
      </View>
      {children}
    </View>
  );
}

function Fact({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.fact}>
      <AppText size="lg" weight="bold">
        {value}
      </AppText>
      <AppText size="xs" color={ThemeColors.textSecondary}>
        {label}
      </AppText>
    </View>
  );
}

function OutlineButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity style={styles.outlineButton} onPress={onPress} accessibilityRole="button">
      <AppText size="sm" weight="bold" color={ThemeColors.primary}>
        {label}
      </AppText>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: ThemeSpacing.md },
  flex: { flex: 1, minWidth: 0 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: ThemeRadius.xl,
    borderWidth: 1,
    borderColor: ThemeColors.border,
    padding: ThemeSpacing.md,
    gap: ThemeSpacing.sm,
  },
  childRow: { flexDirection: 'row', alignItems: 'center', gap: ThemeSpacing.md },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ThemeColors.surfaceAmber,
    borderRadius: ThemeRadius.lg,
    paddingHorizontal: ThemeSpacing.md,
  },
  retry: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  titleText: { flexShrink: 1 },
  accuracyRow: { flexDirection: 'row', alignItems: 'center' },
  facts: { flexDirection: 'row', gap: ThemeSpacing.sm },
  fact: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    borderRadius: ThemeRadius.lg,
    padding: ThemeSpacing.sm,
  },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  words: { flexDirection: 'row', flexWrap: 'wrap', gap: ThemeSpacing.sm },
  word: {
    backgroundColor: '#EAF7F0',
    borderRadius: ThemeRadius.lg,
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.xs,
  },
  tip: {
    backgroundColor: ThemeColors.background,
    borderRadius: ThemeRadius.lg,
    padding: ThemeSpacing.sm,
  },
  primaryButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
    backgroundColor: ThemeColors.primary,
    borderRadius: ThemeRadius.xl,
    padding: ThemeSpacing.sm,
  },
  outlineButton: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: ThemeColors.primary,
    borderRadius: ThemeRadius.lg,
    paddingHorizontal: ThemeSpacing.md,
  },
});

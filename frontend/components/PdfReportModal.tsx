import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import { ThemeColors, ThemeRadius, ThemeSpacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import type { RecommendationResult } from '@/services/recommendationService';
import { ReportPeriod, reportService } from '@/services/reportService';
import { sessionService } from '@/services/sessionService';
import type { ReadingSessionRecord } from '@/types';

/** More than a child reads in 30 days. */
const MAX_REPORT_SESSIONS = 300;

interface PdfReportModalProps {
  visible: boolean;
  onClose: () => void;
  childId: string;
  childName: string;
  grade?: number;
  /** Null while it is still loading. */
  recommendation: RecommendationResult | null;
}

export default function PdfReportModal({
  visible,
  onClose,
  childId,
  childName,
  grade,
  recommendation,
}: PdfReportModalProps) {
  const { language } = useLanguage();
  const isSinhala = language === 'si';
  const tr = (si: string, en: string) => (isSinhala ? si : en);
  const [period, setPeriod] = useState<ReportPeriod>('weekly');
  const [sessions, setSessions] = useState<ReadingSessionRecord[] | null>(null);
  const [isIncomplete, setIsIncomplete] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);

  // Loaded before the tap: browsers block a print window that opens later than the tap
  useEffect(() => {
    if (!visible || !childId) return;
    let isCurrent = true;
    setSessions(null);
    setIsIncomplete(false);
    setIsBlocked(false);
    sessionService
      .getChildSessions(childId, MAX_REPORT_SESSIONS, () => {
        if (isCurrent) setIsIncomplete(true);
      })
      .then((list) => {
        if (isCurrent) setSessions(list);
      })
      .catch((err) => {
        console.warn('[PdfReportModal] Could not read sessions:', err);
        if (isCurrent) {
          setIsIncomplete(true);
          setSessions([]);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [visible, childId]);

  const periodSessions = sessions ? reportService.getSessionsInPeriod(sessions, period) : [];
  const isReady = sessions !== null && recommendation !== null;

  const handleDownload = () => {
    const html = reportService.generateReportHtml({
      childName,
      grade,
      period,
      sessions: periodSessions,
      recommendation,
      isIncomplete,
      isSinhala,
    });
    setIsBlocked(!reportService.openPrintWindow(html));
  };

  const periods: { key: ReportPeriod; label: string }[] = [
    { key: 'weekly', label: tr('පසුගිය දින 7', 'Last 7 days') },
    { key: 'monthly', label: tr('පසුගිය දින 30', 'Last 30 days') },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card} accessibilityViewIsModal>
          <View style={styles.header}>
            <AppText size="md" weight="bold" style={styles.title}>
              {tr('PDF වාර්තාව', 'PDF report')} · {childName}
            </AppText>
            <TouchableOpacity
              onPress={onClose}
              style={styles.close}
              accessibilityRole="button"
              accessibilityLabel={tr('වසන්න', 'Close')}
            >
              <MaterialCommunityIcons name="close" size={22} color={ThemeColors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.periods} accessibilityRole="radiogroup">
            {periods.map(({ key, label }) => (
              <TouchableOpacity
                key={key}
                style={[styles.period, period === key && styles.periodActive]}
                onPress={() => setPeriod(key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: period === key }}
              >
                <AppText
                  size="sm"
                  weight="bold"
                  align="center"
                  color={period === key ? ThemeColors.primary : ThemeColors.textSecondary}
                >
                  {label}
                </AppText>
              </TouchableOpacity>
            ))}
          </View>

          {isReady ? (
            <AppText size="sm" color={ThemeColors.textSecondary}>
              {periodSessions.length > 0
                ? tr(`කියවීම් ගණන: ${periodSessions.length}`, `Readings: ${periodSessions.length}`)
                : tr('මෙම කාලයේ දත්ත තවමත් නැත.', 'No data yet for this period.')}
            </AppText>
          ) : (
            <ActivityIndicator color={ThemeColors.primary} />
          )}

          {isIncomplete && (
            <AppText size="sm" color={ThemeColors.textAmber}>
              {tr(
                'අලුත් දත්ත ලබාගත නොහැකි විය. සමහර කියවීම් නොතිබිය හැක.',
                'The latest data could not be loaded. Some readings may be missing.'
              )}
            </AppText>
          )}
          {isBlocked && (
            <AppText size="sm" color={ThemeColors.error}>
              {tr(
                'වාර්තාව විවෘත කළ නොහැකි විය. බ්‍රවුසරයේ pop-up වලට අවසර දී නැවත උත්සාහ කරන්න.',
                'The report could not open. Allow pop-ups in the browser and try again.'
              )}
            </AppText>
          )}

          {reportService.canCreatePdf ? (
            <TouchableOpacity
              style={[styles.download, !isReady && styles.disabled]}
              onPress={handleDownload}
              disabled={!isReady}
              accessibilityRole="button"
            >
              <MaterialCommunityIcons name="file-download-outline" size={22} color="#FFFFFF" />
              <AppText size="sm" weight="bold" color="#FFFFFF">
                {tr('PDF බාගන්න', 'Download PDF')}
              </AppText>
            </TouchableOpacity>
          ) : (
            <AppText size="sm" color={ThemeColors.textAmber}>
              {tr(
                'PDF බාගැනීම දැනට වෙබ් බ්‍රවුසරයෙන් පමණක් කළ හැක.',
                'For now, the PDF can only be downloaded in a web browser.'
              )}
            </AppText>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: ThemeColors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: ThemeSpacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: '#FFFFFF',
    borderRadius: ThemeRadius.xl,
    padding: ThemeSpacing.lg,
    gap: ThemeSpacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  periods: { flexDirection: 'row', gap: ThemeSpacing.sm },
  period: {
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: ThemeColors.border,
    borderRadius: ThemeRadius.lg,
    padding: ThemeSpacing.sm,
  },
  periodActive: { borderColor: ThemeColors.primary, backgroundColor: '#EAF7F0' },
  download: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
    backgroundColor: ThemeColors.primary,
    borderRadius: ThemeRadius.lg,
    padding: ThemeSpacing.sm,
  },
  disabled: { opacity: 0.5 },
});

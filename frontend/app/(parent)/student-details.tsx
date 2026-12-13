import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  ThemeColors,
  ThemeSpacing,
  ThemeRadius,
  ThemeShadow,
} from '@/constants/theme';
import AppText from '@/components/AppText';
import DemoTag from '@/components/DemoTag';
import NenaManLogo from '@/components/NenaManLogo';
import { USE_MOCK_READING_ANALYSIS } from '@/config/flags';
import { getLocalStreak } from '@/utils/profileStats';
import { StudentAvatarPhoto } from '@/components/Illustrations';
import { useChildStoreBase } from '@/store/childStore';
import { sessionService } from '@/services/sessionService';
import { ReadingSessionRecord } from '@/types';
import { EmptyView, ErrorView } from '@/components/shared-states';

export default function TeacherStudentDetailsScreen() {
  const router = useRouter();
  const currentChild = useChildStoreBase((s) => s.currentChild);

  const [sessions, setSessions] = useState<ReadingSessionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [reloadTrigger, setReloadTrigger] = useState(0);

  const loadStudentSessions = useCallback(() => {
    setReloadTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isCancelled = false;
    setSessions([]); // Clear previous student's session data immediately

    if (!currentChild?.id) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setFetchError(null);

    sessionService
      .getChildSessions(currentChild.id, 20)
      .then((list) => {
        if (!isCancelled) {
          setSessions(list || []);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          console.warn('[TeacherStudentDetails] Error fetching sessions:', err);
          setFetchError('ශිෂ්‍ය සැසි දත්ත ලබාගැනීමට නොහැකි විය.');
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [currentChild?.id, reloadTrigger]);

  // ── Calculate Real Metrics from Sessions ───────────────────────────────────
  const validSessions = sessions.filter(
    (s): s is ReadingSessionRecord & { overallAccuracy: number } =>
      typeof s.overallAccuracy === 'number' && s.overallAccuracy >= 0
  );
  const hasSessions = validSessions.length > 0;

  const overallAccuracy = hasSessions
    ? Math.round(
        validSessions.reduce((acc, s) => acc + s.overallAccuracy, 0) / validSessions.length
      )
    : null;

  const totalCompletedActivities = sessions.length;

  const verifiedStreak = getLocalStreak(sessions);

  // Status computation based on real accuracy
  let statusBadgeText = 'දත්ත ප්‍රමාණවත් නැත';
  let statusColor = '#64748B';
  let statusBg = '#F1F5F9';

  if (hasSessions && overallAccuracy !== null) {
    if (overallAccuracy >= 75) {
      statusBadgeText = '• හොඳ ප්‍රගතියක්';
      statusColor = '#16A34A';
      statusBg = '#DCFCE7';
    } else if (overallAccuracy >= 60) {
      statusBadgeText = '• අවධානය';
      statusColor = '#D97706';
      statusBg = '#FEF3C7';
    } else {
      statusBadgeText = '• සහාය අවශ්‍යයි';
      statusColor = '#DC2626';
      statusBg = '#FEE2E2';
    }
  }

  // Behavior & Cool-down calculations
  const cooldownCount = sessions.filter(
    (s) => s.results?.behaviorState?.interventionRequired || s.status === 'partial'
  ).length;

  const timedSessions = sessions.filter((s) => Number.isFinite(s.durationSeconds));
  const avgDurationSeconds =
    timedSessions.length > 0
      ? Math.round(timedSessions.reduce((sum, s) => sum + s.durationSeconds, 0) / timedSessions.length)
      : null;

  // Stroke dash calculation for 100x100 SVG circle (radius 40, circumference ~251.3)
  const strokeDashoffset = hasSessions && overallAccuracy !== null
    ? 251.3 - (overallAccuracy / 100) * 251.3
    : 251.3;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.layoutWrapper}>
        {/* Left Sidebar */}
        <View style={styles.sidebar}>
          <View style={styles.sidebarLogoWrap}>
            <NenaManLogo size="sm" showText={true} />
          </View>

          <View style={styles.sidebarMenu}>
            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/(parent)/teacher')}
              activeOpacity={0.8}
            >
              <AppText size="xs">🎛️</AppText>
              <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginLeft: 8 }}>
                Dashboard
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItem, styles.menuItemActive]}
              activeOpacity={0.8}
            >
              <AppText size="xs">👥</AppText>
              <AppText size="xs" weight="bold" color="#FFFFFF" style={{ marginLeft: 8 }}>
                Students
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuItem}
              onPress={() => router.push('/(parent)/reports')}
              activeOpacity={0.8}
            >
              <AppText size="xs">📊</AppText>
              <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginLeft: 8 }}>
                Reports
              </AppText>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.sidebarSettingsBtn}
            onPress={() => router.push('/(settings)/settings')}
            activeOpacity={0.8}
          >
            <AppText size="xs">⚙️</AppText>
            <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginLeft: 6 }}>
              Settings
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Main Content Area */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.mainScroll}
        >
          {/* Missing student guard */}
          {!currentChild ? (
            <EmptyView
              title="ශිෂ්‍යයෙකු තෝරාගෙන නැත"
              message="විස්තර බැලීම සඳහා කරුණාකර සිසුන් ලැයිස්තුවෙන් ශිෂ්‍යයෙකු තෝරන්න."
              actionLabel="සිසුන් ලැයිස්තුවට යන්න"
              onAction={() => router.push('/(parent)/teacher')}
              compact={false}
            />
          ) : isLoading ? (
            <View style={styles.stateCenterWrap}>
              <ActivityIndicator size="large" color={ThemeColors.primary} />
              <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 8 }}>
                ශිෂ්‍ය වාර්තා සහ සැසි දත්ත පූරණය වෙමින් පවතී...
              </AppText>
            </View>
          ) : fetchError ? (
            <ErrorView
              title="දත්ත ලබාගැනීම අසාර්ථකයි"
              message={fetchError}
              onRetry={loadStudentSessions}
              retryLabel="නැවත උත්සාහ කරන්න"
              compact={false}
            />
          ) : (
            <>
              {/* Top Banner Card for Student */}
              <View style={[styles.studentBannerCard, ThemeShadow.sm]}>
                <View style={styles.studentBannerLeft}>
                  <StudentAvatarPhoto size={60} showEditBadge={false} />
                  <View style={{ marginLeft: 16 }}>
                    <AppText size="lg" weight="extrabold" color={ThemeColors.textPrimary}>
                      {currentChild.name}
                    </AppText>
                    <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 2 }}>
                      {currentChild.grade ? `Grade ${currentChild.grade}` : ''}
                    </AppText>
                    <View style={[styles.statusPillWrap, { backgroundColor: statusBg }]}>
                      <AppText size="xs" weight="bold" color={statusColor}>
                        {statusBadgeText}
                      </AppText>
                    </View>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <TouchableOpacity
                    style={[styles.viewReportBtn, { backgroundColor: ThemeColors.primary }]}
                    onPress={() => router.replace('/(child)/home')}
                    activeOpacity={0.85}
                  >
                    <AppText size="xs" weight="bold" color="#FFFFFF">
                      ඉගෙනුමට 🚀
                    </AppText>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.viewReportBtn, { backgroundColor: '#0284C7' }]}
                    onPress={() => router.push('/(parent)/reports')}
                    activeOpacity={0.85}
                  >
                    <AppText size="xs" weight="bold" color="#FFFFFF">
                      වාර්තාව බලන්න 📊
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>

              {USE_MOCK_READING_ANALYSIS && sessions.length > 0 && <DemoTag />}

              {/* 4 Metric Summary Cards */}
              <View style={styles.metricsGrid}>
                {/* Metric 1: Overall Progress Donut */}
                <View style={[styles.metricCard, ThemeShadow.sm]}>
                  <AppText size="xs" color={ThemeColors.textSecondary} align="center">
                    Overall Progress
                  </AppText>
                  <View style={styles.donutWrap}>
                    <Svg width={60} height={60} viewBox="0 0 100 100">
                      <Circle cx="50" cy="50" r="40" stroke="#E2E8F0" strokeWidth="10" fill="none" />
                      <Circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke={hasSessions ? ThemeColors.accent : '#CBD5E1'}
                        strokeWidth="10"
                        strokeDasharray="251.3, 251.3"
                        strokeDashoffset={strokeDashoffset}
                        strokeLinecap="round"
                        fill="none"
                      />
                    </Svg>
                    <View style={styles.donutText}>
                      <AppText size="sm" weight="extrabold" color={ThemeColors.textPrimary}>
                        {hasSessions ? `${overallAccuracy}%` : '—'}
                      </AppText>
                    </View>
                  </View>
                </View>

                {/* Metric 2: Recent Activities (Max 20) */}
                <View style={[styles.metricCard, ThemeShadow.sm]}>
                  <View style={[styles.metricIconWrap, { backgroundColor: '#DCFCE7' }]}>
                    <AppText size="sm" color="#10B981">
                      ✓
                    </AppText>
                  </View>
                  <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 4 }}>
                    Recent Activities (Max 20)
                  </AppText>
                  <AppText size="lg" weight="extrabold" color={ThemeColors.textPrimary} style={{ marginTop: 2 }}>
                    {totalCompletedActivities}
                  </AppText>
                </View>

                {/* Metric 3: Learning Streak */}
                <View style={[styles.metricCard, ThemeShadow.sm]}>
                  <View style={[styles.metricIconWrap, { backgroundColor: '#FFEDD5' }]}>
                    <AppText size="sm">🔥</AppText>
                  </View>
                  <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 4 }}>
                    Learning Streak
                  </AppText>
                  <AppText size="lg" weight="extrabold" color={ThemeColors.textPrimary} style={{ marginTop: 2 }}>
                    {verifiedStreak > 0 ? (
                      <>
                        {verifiedStreak}{' '}
                        <AppText size="xs" color={ThemeColors.textSecondary}>
                          {verifiedStreak === 1 ? 'day' : 'days'}
                        </AppText>
                      </>
                    ) : (
                      '—'
                    )}
                  </AppText>
                </View>

                {/* Metric 4: Average Score */}
                <View style={[styles.metricCard, ThemeShadow.sm]}>
                  <View style={[styles.metricIconWrap, { backgroundColor: '#E0F2FE' }]}>
                    <AppText size="sm">⭐</AppText>
                  </View>
                  <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 4 }}>
                    Average Score
                  </AppText>
                  <AppText size="lg" weight="extrabold" color={ThemeColors.textPrimary} style={{ marginTop: 2 }}>
                    {hasSessions ? `${overallAccuracy}%` : '—'}
                  </AppText>
                </View>
              </View>

              {/* 2-Column Section */}
              <View style={styles.twoColGrid}>
                {/* Right Column: හැසිරීම් සහ විවේක */}
                <View style={styles.rightCol}>
                  <View style={[styles.card, ThemeShadow.sm]}>
                    <View style={styles.behaviorHeaderRow}>
                      <AppText size="sm">🌿</AppText>
                      <AppText size="sm" weight="extrabold" color={ThemeColors.primary} style={{ marginLeft: 6 }}>
                        හැසිරීම් සහ විවේක
                      </AppText>
                    </View>

                    {/* Stat 1: Cool-down sessions */}
                    <View style={styles.behaviorStatCard}>
                      <View style={[styles.behaviorIconWrap, { backgroundColor: '#E0F2FE' }]}>
                        <AppText size="xs">🧘</AppText>
                      </View>
                      <View style={{ flex: 1, marginLeft: 8 }}>
                        <AppText size="xs" color={ThemeColors.textSecondary}>
                          Cool-down sessions
                        </AppText>
                      </View>
                      <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary}>
                        {cooldownCount}
                      </AppText>
                    </View>

                    {/* Stat 2: Sessions completed */}
                    <View style={styles.behaviorStatCard}>
                      <View style={[styles.behaviorIconWrap, { backgroundColor: '#FEF3C7' }]}>
                        <AppText size="xs">🎮</AppText>
                      </View>
                      <View style={{ flex: 1, marginLeft: 8 }}>
                        <AppText size="xs" color={ThemeColors.textSecondary}>
                          Recent sessions recorded (max 20)
                        </AppText>
                      </View>
                      <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary}>
                        {totalCompletedActivities}
                      </AppText>
                    </View>

                    {/* Stat 3: Avg session duration */}
                    <View style={[styles.behaviorStatCard, { marginBottom: 0 }]}>
                      <View style={[styles.behaviorIconWrap, { backgroundColor: '#EBF5FA' }]}>
                        <AppText size="xs">⏱️</AppText>
                      </View>
                      <View style={{ flex: 1, marginLeft: 8 }}>
                        <AppText size="xs" color={ThemeColors.textSecondary}>
                          Avg session duration
                        </AppText>
                      </View>
                      <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary}>
                        {avgDurationSeconds !== null ? `${avgDurationSeconds}s` : '—'}
                      </AppText>
                    </View>
                  </View>
                </View>
              </View>

              <View style={{ height: ThemeSpacing.xl }} />
            </>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, height: '100vh' as any } : {}),
  },
  layoutWrapper: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 170,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: ThemeColors.borderLight,
    padding: ThemeSpacing.md,
    justifyContent: 'space-between',
    ...(Platform.OS !== 'web' ? { display: 'none' } : {}),
  },
  sidebarLogoWrap: {
    marginBottom: ThemeSpacing.lg,
  },
  sidebarMenu: {
    gap: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: ThemeRadius.md,
  },
  menuItemActive: {
    backgroundColor: ThemeColors.primary,
  },
  sidebarSettingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  mainScroll: {
    flex: 1,
    padding: ThemeSpacing.lg,
    gap: ThemeSpacing.md,
  },
  studentBannerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
    flexWrap: 'wrap',
    gap: 12,
  },
  studentBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusPillWrap: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: ThemeRadius.full,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  viewReportBtn: {
    backgroundColor: ThemeColors.primary,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: ThemeSpacing.sm,
    flexWrap: 'wrap',
  },
  metricCard: {
    flex: 1,
    minWidth: 130,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: ThemeSpacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
  },
  donutWrap: {
    width: 60,
    height: 60,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  donutText: {
    position: 'absolute',
  },
  metricIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  twoColGrid: {
    flexDirection: 'row',
    gap: ThemeSpacing.md,
    flexWrap: 'wrap',
  },
  rightCol: {
    flex: 1,
    minWidth: 220,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
  },
  behaviorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: ThemeSpacing.md,
  },
  behaviorStatCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: ThemeSpacing.sm + 2,
    marginBottom: ThemeSpacing.sm,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  behaviorIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateCenterWrap: {
    paddingVertical: ThemeSpacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

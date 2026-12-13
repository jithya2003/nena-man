/**
 * nena-man · frontend/components/StudentProfileView.tsx
 * Student side of the profile screen. Numbers come from saved reading sessions, and stars
 * from the lesson paths.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Href, useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeColors, ThemeRadius, ThemeShadow, ThemeSpacing } from '@/constants/theme';
import { ACTIVITY_REGISTRY } from '@/constants/activityRegistry';
import { USE_MOCK_READING_ANALYSIS, USE_MOCK_RECOMMENDATION } from '@/config/flags';
import { CHARACTER_AVATAR_SOURCES } from '@/assets/avatars';
import AppText from '@/components/AppText';
import AvatarPickerModal from '@/components/AvatarPickerModal';
import BottomNav from '@/components/BottomNav';
import ConfirmDialog from '@/components/ConfirmDialog';
import EditProfileModal from '@/components/EditProfileModal';
import { StudentAvatarPhoto } from '@/components/Illustrations';
import { ProfileHills, ReadingGirl } from '@/components/ProfileIllustrations';
import ProfileSettingsCard from '@/components/ProfileSettingsCard';
import SkeletonLoader from '@/components/SkeletonLoader';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { connectionService } from '@/services/connectionService';
import { sessionService } from '@/services/sessionService';
import { useChildStoreBase } from '@/store/childStore';
import type { Child, LinkedPerson } from '@/types';
import { getLessonProgress, LessonPathName, LessonPathProgress } from '@/utils/lessonProgress';
import { getProfileStats, getRealName, ProfileStats, SkillKey, SkillScore } from '@/utils/profileStats';

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const AVATAR_SIZE = 124;
/** Skills at or above this score count as strengths. */
const STRENGTH_SCORE = 75;
/** M3 uses M1 results as input, so its suggestion is demo data when either is mocked. */
const IS_NEXT_ACTIVITY_DEMO = USE_MOCK_READING_ANALYSIS || USE_MOCK_RECOMMENDATION;

const SKILL_ICONS: Record<SkillKey, { icon: IconName; color: string; background: string }> = {
  words: { icon: 'book-open-variant', color: '#DC4C4C', background: '#FDECEC' },
  sentences: { icon: 'text-box-outline', color: '#D97706', background: '#FEF3C7' },
  fluency: { icon: 'microphone', color: '#7C3AED', background: '#F1ECFE' },
};

const LESSON_PATHS: Record<LessonPathName, { icon: IconName; color: string; route: Href }> = {
  letter_path: {
    icon: 'alphabetical-variant',
    color: '#2F7DF6',
    route: '/(child)/letter-lesson',
  },
  sound_path: { icon: 'ear-hearing', color: '#F97316', route: '/(child)/sound-lesson' },
  word_path: { icon: 'puzzle', color: '#10A36B', route: '/(child)/word-lesson' },
  sentence_path: {
    icon: 'book-open-variant',
    color: '#8B5CF6',
    route: '/(child)/sentence-lesson',
  },
};

export default function StudentProfileView() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const storedChild = useChildStoreBase((s) => s.currentChild);

  // A student only ever sees their own profile, whatever was left in the store
  const childId = user?.uid || '';
  const currentChild = storedChild?.id === childId ? storedChild : null;

  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [lessons, setLessons] = useState<LessonPathProgress[]>([]);
  const [isCloudUnavailable, setIsCloudUnavailable] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [hasAvatarFailed, setHasAvatarFailed] = useState(false);
  const [guardians, setGuardians] = useState<LinkedPerson[]>([]);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCodeInfoOpen, setIsCodeInfoOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const realName = getRealName(currentChild?.name, user?.displayName, user?.fullName);
  const grade = currentChild?.grade || user?.grade || 2;
  const avatar = currentChild?.avatar || user?.avatar;
  const studentCode = connectionService.getStudentCode(user?.uid || '', user?.studentCode);

  // Other student screens read the child from this store
  useEffect(() => {
    if (!currentChild && user?.uid) {
      useChildStoreBase.getState().setCurrentChild({
        id: user.uid,
        name: user.displayName || 'ශිෂ්‍යයා',
        age: user.age || 7,
        grade: user.grade || 2,
        readingLevel: 'medium',
        streak: 1,
        stars: 10,
        totalSessions: 0,
        avatarColor: '#4F46E5',
        avatar: user.avatar,
      });
    }
  }, [currentChild, user]);

  // Only the newest load may update the screen
  const loadIdRef = useRef(0);
  const load = useCallback(async () => {
    if (!childId) return;
    const loadId = ++loadIdRef.current;
    let isUnavailable = false;
    const [sessions, lessonProgress] = await Promise.all([
      sessionService.getChildSessions(childId, Infinity, () => {
        isUnavailable = true;
      }),
      getLessonProgress(childId),
    ]);
    if (loadId !== loadIdRef.current) return;
    setStats(getProfileStats(sessions));
    setLessons(lessonProgress);
    setIsCloudUnavailable(isUnavailable);
  }, [childId]);

  // Refresh on every visit so a session that was just finished is included
  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        loadIdRef.current += 1;
      };
    }, [load])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await load();
    setIsRefreshing(false);
  };

  useEffect(() => {
    if (!user?.uid) return;
    let isCurrent = true;
    connectionService
      .getLinkedGuardians(user.uid, user.email)
      .then((list) => {
        if (isCurrent) setGuardians(list || []);
      })
      .catch((err) => console.warn('[StudentProfileView] load guardians error:', err));
    return () => {
      isCurrent = false;
    };
  }, [user?.uid, user?.email]);

  // An unknown name is left blank in the form rather than filled with an email address
  const editableChild = useMemo<Child | null>(
    () => (currentChild ? { ...currentChild, name: realName || '' } : null),
    [currentChild, realName]
  );

  const avatarSource =
    avatar?.type === 'character'
      ? CHARACTER_AVATAR_SOURCES[avatar.value]
      : avatar?.type === 'photo' && avatar.value
        ? { uri: avatar.value }
        : undefined;

  // Try again when the child picks another picture
  useEffect(() => setHasAvatarFailed(false), [avatar?.value]);

  const hasSessions = Boolean(stats && stats.sessionCount > 0);
  const skills = stats?.skills || [];
  const strengths = skills.filter((s) => s.score >= STRENGTH_SCORE);
  const toPractise = skills.filter((s) => s.score < STRENGTH_SCORE).reverse();
  const weakestSkill = skills[skills.length - 1];

  const nextActivity = stats?.nextActivity || null;
  const activity = nextActivity?.id ? ACTIVITY_REGISTRY[nextActivity.id] : undefined;
  // Saved titles end with an English name in brackets
  const nextTitle =
    activity?.nameSi ||
    nextActivity?.title.replace(/\s*\([^)]*\)\s*$/, '') ||
    t('profile.next.firstTitle');

  const starCount = lessons.reduce((sum, lesson) => sum + lesson.completed, 0);
  const starTotal = lessons.reduce((sum, lesson) => sum + lesson.total, 0);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(child)/home');
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      setIsLogoutOpen(false);
      router.replace('/(auth)/role-select');
    } catch (err) {
      console.warn('[StudentProfileView] log out error:', err);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(studentCode);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      } else {
        // The system share sheet includes Copy
        await Share.share({ message: studentCode });
      }
    } catch (err) {
      console.warn('[StudentProfileView] copy code error:', err);
    }
  };

  const handleStartActivity = () => {
    if (activity) {
      router.push({
        pathname: activity.route,
        params: { activityId: activity.id, mode: 'single' },
      });
    } else {
      router.push('/(child)/reading');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <HeaderButton icon="arrow-left" label={t('common.back')} onPress={handleBack} />
        <AppText size="lg" weight="extrabold" color={ThemeColors.primary} style={styles.flex} align="center">
          {t('profile.heading')}
        </AppText>
        <HeaderButton
          icon="cog"
          label={t('profile.settings')}
          color={ThemeColors.primary}
          onPress={() => router.push('/(settings)/settings')}
        />
        <HeaderButton
          icon="logout"
          label={t('profile.logout')}
          color="#DC2626"
          background="#FEE2E2"
          onPress={() => setIsLogoutOpen(true)}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[ThemeColors.primary]}
            tintColor={ThemeColors.primary}
          />
        }
      >
        {/* Avatar, name and grade */}
        <View style={[styles.hero, ThemeShadow.sm]}>
          <View style={styles.heroArt}>
            <ProfileHills />
            <TouchableOpacity
              onPress={() => setIsAvatarModalOpen(true)}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={t('profile.avatar.title')}
            >
              {avatarSource && !hasAvatarFailed ? (
                <Image
                  source={avatarSource}
                  style={styles.avatarImage}
                  resizeMode="cover"
                  onError={() => setHasAvatarFailed(true)}
                />
              ) : (
                <StudentAvatarPhoto size={AVATAR_SIZE} />
              )}
              <View style={styles.editBadge}>
                <MaterialCommunityIcons name="pencil" size={18} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          </View>
          <AppText size="xxl" weight="extrabold" align="center">
            {realName || t('profile.friend')}
          </AppText>
          <View style={styles.gradeRow}>
            <MaterialCommunityIcons name="school" size={20} color={ThemeColors.textSecondary} />
            <AppText size="md" color={ThemeColors.textSecondary}>
              {t('profile.gradeOf', { n: String(grade) })}
            </AppText>
            <View style={styles.gradeDivider} />
            <AppText size="md" color={ThemeColors.textSecondary}>
              {t('profile.student')}
            </AppText>
          </View>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setIsEditModalOpen(true)}
            activeOpacity={0.8}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="pencil" size={18} color="#EA7A2E" />
            <AppText size="md" weight="bold">
              {t('profile.editProfile')}
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Student code */}
        <View style={[styles.mintCard, ThemeShadow.sm]}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons name="ticket-confirmation" size={24} color="#F0A92B" />
            <AppText size="md" weight="extrabold" style={styles.flex}>
              {t('profile.code.title')}
            </AppText>
            <TouchableOpacity
              style={styles.infoButton}
              onPress={() => setIsCodeInfoOpen(!isCodeInfoOpen)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isCodeInfoOpen }}
              accessibilityLabel={t('profile.code.infoLabel')}
            >
              <MaterialCommunityIcons
                name="information-outline"
                size={24}
                color={ThemeColors.primary}
              />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.codeBox}
            onPress={handleCopyCode}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${t('profile.code.copy')}: ${studentCode}`}
          >
            <AppText size="xxl" weight="extrabold" color={ThemeColors.primary}>
              {studentCode}
            </AppText>
            <MaterialCommunityIcons
              name={isCopied ? 'check' : 'content-copy'}
              size={22}
              color={ThemeColors.primary}
            />
          </TouchableOpacity>
          <AppText size="sm" color={ThemeColors.textSecondary} align="center">
            {t('profile.code.hint')}
          </AppText>
          {isCodeInfoOpen && (
            <>
              <AppText size="sm" color={ThemeColors.textSecondary} align="center">
                {t('profile.code.info')}
              </AppText>
              <LinkButton
                icon="bell-outline"
                text={t('profile.code.notifications')}
                onPress={() => router.push('/(child)/notifications')}
              />
            </>
          )}
        </View>

        {/* Learning data */}
        <SectionTitle
          icon="chart-bar"
          color={ThemeColors.primary}
          text={t('profile.data.title')}
          isDemo={hasSessions && USE_MOCK_READING_ANALYSIS}
        />
        {isCloudUnavailable && (
          <View style={styles.notice} accessibilityLiveRegion="polite">
            <MaterialCommunityIcons name="cloud-off-outline" size={24} color={ThemeColors.textAmber} />
            <AppText size="sm" weight="semibold" style={styles.flex}>
              {t('profile.load.error')}
            </AppText>
            <HeaderButton
              icon="refresh"
              label={t('profile.load.retry')}
              color={ThemeColors.textAmber}
              background={ThemeColors.card}
              onPress={handleRefresh}
            />
          </View>
        )}
        <View style={styles.statGrid}>
          <StatTile
            icon="bullseye-arrow"
            color="#DC4C4C"
            label={t('profile.data.progress')}
            isLoading={!stats}
            percent={stats?.overallProgress ?? null}
          />
          <StatTile
            icon="star"
            color="#F5B50A"
            label={t('profile.data.accuracy')}
            isLoading={!stats}
            percent={stats?.averageAccuracy ?? null}
          />
          <StatTile
            icon="layers-triple"
            color="#8B5CF6"
            label={t('profile.data.sessions')}
            isLoading={!stats}
            value={String(stats?.sessionCount ?? 0)}
          />
          <StatTile
            icon="fire"
            color="#F97316"
            label={t('profile.data.streak')}
            isLoading={!stats}
            value={t('profile.data.days', { n: String(stats?.streak ?? 0) })}
          />
        </View>

        {/* Stars from the lesson paths */}
        {lessons.length > 0 && (
          <View style={[styles.whiteCard, ThemeShadow.sm]}>
            <View style={styles.titleRow}>
              <MaterialCommunityIcons name="star" size={26} color="#F5B50A" />
              <AppText size="md" weight="extrabold" style={styles.flex}>
                {t('profile.lessons.title')}
              </AppText>
              <AppText size="lg" weight="extrabold" color={ThemeColors.textAmber}>
                {starCount} / {starTotal}
              </AppText>
            </View>
            {lessons.map(({ name, completed, total }) => {
              const { icon, color, route } = LESSON_PATHS[name];
              const label = t(`profile.lessons.${name}`);
              return (
                <TouchableOpacity
                  key={name}
                  style={styles.lessonRow}
                  onPress={() => router.push(route)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${label} ${completed} / ${total}`}
                >
                  <MaterialCommunityIcons name={icon} size={26} color={color} />
                  <View style={styles.skillBody}>
                    <AppText size="sm" weight="bold">
                      {label}
                    </AppText>
                    <ProgressBar percent={(completed / total) * 100} color={color} />
                  </View>
                  <MaterialCommunityIcons
                    name={completed === total ? 'trophy' : 'chevron-right'}
                    size={24}
                    color={completed === total ? '#E7A51B' : ThemeColors.textMuted}
                  />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.mintCard}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons name="bullseye-arrow" size={24} color="#DC4C4C" />
            <AppText size="md" weight="extrabold" color={ThemeColors.primary} style={styles.flex}>
              {t('profile.goal.title')}
            </AppText>
          </View>
          <AppText size="sm">
            {t(weakestSkill ? `profile.goal.${weakestSkill.key}` : 'profile.goal.first')}
          </AppText>
        </View>

        {/* Skills */}
        <SectionTitle
          icon="trophy"
          color="#E7A51B"
          text={t('profile.skills.title')}
          isDemo={hasSessions && USE_MOCK_READING_ANALYSIS}
        />
        {!stats ? (
          <SkeletonLoader height={120} borderRadius={ThemeRadius.lg} />
        ) : !hasSessions ? (
          <View style={styles.mintCard}>
            <AppText size="sm" color={ThemeColors.textSecondary}>
              {t('profile.data.empty')}
            </AppText>
          </View>
        ) : (
          <>
            <View style={styles.mintCard}>
              <View style={styles.titleRow}>
                <MaterialCommunityIcons name="thumb-up" size={22} color="#3FA34D" />
                <AppText size="md" weight="bold" color={ThemeColors.primary} style={styles.flex}>
                  {t('profile.skills.strengths')}
                </AppText>
              </View>
              <SkillList skills={strengths} barColors={['#4CAF50']} />
            </View>
            <View style={styles.mintCard}>
              <View style={styles.titleRow}>
                <MaterialCommunityIcons name="sprout" size={22} color="#3FA34D" />
                <AppText size="md" weight="bold" color={ThemeColors.primary} style={styles.flex}>
                  {t('profile.skills.practise')}
                </AppText>
              </View>
              <SkillList skills={toPractise} barColors={['#F97316', '#2F7DF6', '#2F7DF6']} />
              <LinkButton
                icon="trending-up"
                text={t('profile.skills.view')}
                onPress={() =>
                  router.push({
                    pathname: '/(child)/adaptive',
                    params: activity ? { activityId: activity.id } : {},
                  })
                }
              />
            </View>
          </>
        )}

        {/* Recommended activity */}
        <View style={[styles.mintCard, ThemeShadow.sm]}>
          <View style={styles.titleRow}>
            <MaterialCommunityIcons name="robot-happy" size={24} color="#2F8FD0" />
            <AppText size="md" weight="extrabold" color={ThemeColors.primary} style={styles.flex}>
              {t('profile.next.title')}
            </AppText>
            {nextActivity && IS_NEXT_ACTIVITY_DEMO && <DemoTag />}
          </View>
          <View style={styles.nextRow}>
            <ReadingGirl />
            <View style={styles.nextText}>
              <AppText size="md" weight="extrabold">
                {nextTitle}
              </AppText>
              <AppText size="sm" color={ThemeColors.textSecondary}>
                {t(nextActivity ? 'profile.next.text' : 'profile.next.firstText')}
              </AppText>
              {activity && (
                <View style={styles.levelPill}>
                  <MaterialCommunityIcons name="signal-cellular-3" size={16} color="#D97706" />
                  <AppText size="sm" weight="bold" style={styles.shrink}>
                    {t(
                      activity.difficultyLevel <= 2
                        ? 'profile.next.easy'
                        : activity.difficultyLevel === 3
                          ? 'profile.next.medium'
                          : 'profile.next.hard'
                    )}
                  </AppText>
                </View>
              )}
            </View>
          </View>
          <TouchableOpacity
            style={styles.startButton}
            onPress={handleStartActivity}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <MaterialCommunityIcons name="play" size={22} color="#FFFFFF" />
            <AppText size="sm" weight="bold" color="#FFFFFF" align="center" style={styles.shrink}>
              {t('profile.next.start')}
            </AppText>
            <MaterialCommunityIcons name="arrow-right" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Connected adults, only when there are any */}
        {guardians.length > 0 && (
          <>
            <SectionTitle
              icon="account-group"
              color={ThemeColors.primary}
              text={t('profile.adults.title')}
            />
            <View style={[styles.whiteCard, ThemeShadow.sm]}>
              {guardians.map((guardian) => (
                <View key={guardian.uid} style={styles.guardianRow}>
                  <MaterialCommunityIcons
                    name={guardian.role === 'teacher' ? 'human-male-board' : 'human-male-child'}
                    size={26}
                    color={ThemeColors.primary}
                  />
                  <AppText size="sm" weight="bold" style={styles.flex}>
                    {guardian.name}
                  </AppText>
                </View>
              ))}
              <AppText size="xs" color={ThemeColors.textSecondary}>
                {t('profile.adults.hint')}
              </AppText>
            </View>
          </>
        )}

        <ProfileSettingsCard />

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={() => setIsLogoutOpen(true)}
          activeOpacity={0.85}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons name="logout" size={22} color="#DC2626" />
          <AppText size="md" weight="bold" color="#DC2626" style={styles.shrink}>
            {t('profile.logout')}
          </AppText>
        </TouchableOpacity>
      </ScrollView>

      <BottomNav role="child" activeTab="profile" />

      <ConfirmDialog
        visible={isLogoutOpen}
        icon="logout"
        message={t('profile.logout.question')}
        confirmLabel={t('profile.logout.confirm')}
        cancelLabel={t('profile.logout.cancel')}
        isBusy={isLoggingOut}
        onConfirm={handleLogout}
        onCancel={() => setIsLogoutOpen(false)}
      />
      <AvatarPickerModal
        visible={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
        currentAvatar={avatar}
        childId={childId}
      />
      <EditProfileModal
        visible={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        child={editableChild}
        childId={childId}
      />
    </SafeAreaView>
  );
}

interface HeaderButtonProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  background?: string;
}

function HeaderButton({
  icon,
  label,
  onPress,
  color = ThemeColors.textPrimary,
  background = 'transparent',
}: HeaderButtonProps) {
  return (
    <TouchableOpacity
      style={[styles.headerButton, { backgroundColor: background }]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <MaterialCommunityIcons name={icon} size={24} color={color} />
    </TouchableOpacity>
  );
}

function DemoTag() {
  const { t } = useLanguage();
  return (
    <View style={styles.demoTag}>
      <AppText size="xs" weight="bold" color={ThemeColors.textAmber}>
        {t('profile.data.demo')}
      </AppText>
    </View>
  );
}

interface SectionTitleProps {
  icon: IconName;
  color: string;
  text: string;
  isDemo?: boolean;
}

function SectionTitle({ icon, color, text, isDemo }: SectionTitleProps) {
  return (
    <View style={[styles.titleRow, styles.sectionTitle]}>
      <MaterialCommunityIcons name={icon} size={26} color={color} />
      <AppText size="lg" weight="extrabold" style={styles.shrink}>
        {text}
      </AppText>
      {isDemo && <DemoTag />}
    </View>
  );
}

function LinkButton({ icon, text, onPress }: { icon: IconName; text: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      style={styles.linkButton}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
    >
      <MaterialCommunityIcons name={icon} size={20} color={ThemeColors.primary} />
      <AppText size="sm" weight="bold" color={ThemeColors.primary} style={styles.shrink}>
        {text}
      </AppText>
      <MaterialCommunityIcons name="arrow-right" size={20} color={ThemeColors.primary} />
    </TouchableOpacity>
  );
}

function ProgressBar({ percent, color }: { percent: number; color: string }) {
  return (
    <View style={styles.barTrack}>
      <View style={[styles.barFill, { width: `${percent}%`, backgroundColor: color }]} />
    </View>
  );
}

interface StatTileProps {
  icon: IconName;
  color: string;
  label: string;
  value?: string;
  /** Shows a percentage with a bar. null means there is no data yet. */
  percent?: number | null;
  isLoading: boolean;
}

function StatTile({ icon, color, label, value, percent, isLoading }: StatTileProps) {
  return (
    <View style={[styles.statTile, ThemeShadow.sm]}>
      <View style={styles.statLabelRow}>
        <MaterialCommunityIcons name={icon} size={24} color={color} />
        <AppText size="sm" weight="semibold" style={styles.flex}>
          {label}
        </AppText>
      </View>
      {isLoading ? (
        <SkeletonLoader width="60%" height={28} />
      ) : (
        <AppText size="xl" weight="extrabold">
          {value ?? (percent == null ? '–' : `${percent}%`)}
        </AppText>
      )}
      {percent !== undefined && <ProgressBar percent={percent ?? 0} color="#4CAF50" />}
    </View>
  );
}

function SkillList({ skills, barColors }: { skills: SkillScore[]; barColors: string[] }) {
  const { t } = useLanguage();
  if (skills.length === 0) {
    return (
      <AppText size="sm" color={ThemeColors.textSecondary}>
        {t('profile.skills.none')}
      </AppText>
    );
  }
  return (
    <>
      {skills.map(({ key, score }, index) => {
        const { icon, color, background } = SKILL_ICONS[key];
        const barColor = barColors[Math.min(index, barColors.length - 1)];
        return (
          <View key={key} style={styles.skillRow}>
            <View style={[styles.skillIcon, { backgroundColor: background }]}>
              <MaterialCommunityIcons name={icon} size={24} color={color} />
            </View>
            <View style={styles.skillBody}>
              <View style={styles.skillLabelRow}>
                <AppText size="sm" weight="bold" style={styles.flex}>
                  {t(`profile.skills.${key}`)}
                </AppText>
                <AppText size="md" weight="extrabold" color={barColor}>
                  {score}%
                </AppText>
              </View>
              <ProgressBar percent={score} color={barColor} />
            </View>
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, height: '100vh' as any } : {}),
  },
  flex: {
    flex: 1,
  },
  shrink: {
    flexShrink: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.xs,
    paddingHorizontal: ThemeSpacing.sm,
    paddingVertical: ThemeSpacing.xs,
    backgroundColor: ThemeColors.card,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    padding: ThemeSpacing.md,
    paddingTop: 0,
    paddingBottom: ThemeSpacing.xl,
    gap: ThemeSpacing.md,
  },
  hero: {
    marginHorizontal: -ThemeSpacing.md,
    backgroundColor: ThemeColors.card,
    borderBottomLeftRadius: ThemeRadius.xl,
    borderBottomRightRadius: ThemeRadius.xl,
    alignItems: 'center',
    gap: ThemeSpacing.sm,
    paddingBottom: ThemeSpacing.lg,
    overflow: 'hidden',
  },
  heroArt: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: ThemeSpacing.lg,
  },
  avatarImage: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 3,
    borderColor: ThemeColors.primary,
    backgroundColor: ThemeColors.card,
  },
  editBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: ThemeColors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
    paddingHorizontal: ThemeSpacing.md,
  },
  gradeDivider: {
    width: 1,
    height: 18,
    backgroundColor: ThemeColors.textMuted,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
    minHeight: 46,
    paddingHorizontal: ThemeSpacing.lg,
    borderRadius: ThemeRadius.full,
    backgroundColor: ThemeColors.surfaceIceBlue,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  sectionTitle: {
    marginTop: ThemeSpacing.xs,
    marginBottom: -ThemeSpacing.xs,
  },
  mintCard: {
    backgroundColor: ThemeColors.surfaceMint,
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: '#D3EEDB',
    padding: ThemeSpacing.md,
    gap: ThemeSpacing.sm,
  },
  whiteCard: {
    backgroundColor: ThemeColors.card,
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
    padding: ThemeSpacing.md,
    gap: ThemeSpacing.sm,
  },
  infoButton: {
    width: 44,
    height: 44,
    margin: -ThemeSpacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBox: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.md,
    paddingHorizontal: ThemeSpacing.lg,
    paddingVertical: ThemeSpacing.sm,
    borderRadius: ThemeRadius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: ThemeColors.primary,
    backgroundColor: ThemeColors.card,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
    minHeight: 46,
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.xs,
    borderRadius: ThemeRadius.full,
    borderWidth: 1,
    borderColor: '#D3EEDB',
    backgroundColor: ThemeColors.card,
  },
  demoTag: {
    flexShrink: 1,
    backgroundColor: ThemeColors.surfaceAmber,
    borderWidth: 1,
    borderColor: ThemeColors.accentBorder,
    borderRadius: ThemeRadius.full,
    paddingHorizontal: ThemeSpacing.sm,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ThemeSpacing.sm,
  },
  statTile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: ThemeColors.card,
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
    padding: ThemeSpacing.md,
    gap: ThemeSpacing.xs,
    justifyContent: 'space-between',
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E3E9E5',
    overflow: 'hidden',
  },
  barFill: {
    height: 8,
    borderRadius: 4,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.md,
    backgroundColor: ThemeColors.card,
    borderRadius: ThemeRadius.md,
    padding: ThemeSpacing.sm,
  },
  skillIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skillBody: {
    flex: 1,
    gap: ThemeSpacing.xs,
  },
  skillLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
  },
  nextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.md,
    backgroundColor: ThemeColors.card,
    borderRadius: ThemeRadius.md,
    padding: ThemeSpacing.sm,
  },
  nextText: {
    flex: 1,
    gap: ThemeSpacing.xs,
  },
  levelPill: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.xs,
    backgroundColor: ThemeColors.warningSurface,
    borderRadius: ThemeRadius.full,
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.xs,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
    minHeight: 52,
    paddingHorizontal: ThemeSpacing.md,
    borderRadius: ThemeRadius.md,
    backgroundColor: ThemeColors.primary,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.sm,
    padding: ThemeSpacing.sm,
    borderRadius: ThemeRadius.md,
    borderWidth: 1,
    borderColor: ThemeColors.accentBorder,
    backgroundColor: ThemeColors.surfaceAmber,
  },
  lessonRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.md,
  },
  guardianRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ThemeSpacing.md,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: ThemeSpacing.sm,
    minHeight: 52,
    paddingHorizontal: ThemeSpacing.md,
    borderRadius: ThemeRadius.lg,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    backgroundColor: '#FFF7F7',
  },
});

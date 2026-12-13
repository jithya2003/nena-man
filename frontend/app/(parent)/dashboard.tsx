import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import {
  ThemeColors,
  ThemeSpacing,
  ThemeRadius,
  ThemeShadow,
} from '@/constants/theme';
import AppText from '@/components/AppText';
import NenaManLogo from '@/components/NenaManLogo';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { connectionService } from '@/services/connectionService';
import { doc, getDoc } from 'firebase/firestore';
import { LinkedPerson, Child } from '@/types';
import { useChildStoreBase } from '@/store/childStore';
import ParentChildOverview from '@/components/ParentChildOverview';
import BottomNav from '@/components/BottomNav';
import { EmptyView, ErrorView, LoadingView } from '@/components/shared-states';
import { auth, db } from '@/services/firebase';

export default function ParentDashboardScreen() {
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  // Phones: compact header (icon-only student switch, single-line name)
  const isNarrow = screenWidth < 420;
  const { t, language } = useLanguage();
  const { user, logout } = useAuth();
  const currentChild = useChildStoreBase((s) => s.currentChild);
  const isTeacher = user?.role === 'teacher';
  const isFallback = (auth as any)?.isFallback;

  const [activeTab, setActiveTab] = useState<'overview' | 'students'>('overview');
  const [linkedStudents, setLinkedStudents] = useState<LinkedPerson[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showChildSelectModal, setShowChildSelectModal] = useState(false);

  const effectiveParentName = user?.displayName || (language === 'si' ? 'සුභ උදෑසනක්!' : 'Welcome!');

  // Active student resolution:
  // If currentChild matches one of linkedStudents, use that. Otherwise use the first linked student.
  // If no linkedStudents exist, activeStudent is null (no fake fallback).
  const activeStudent = useMemo(() => {
    if (linkedStudents.length === 0) return null;
    if (currentChild?.id) {
      const match = linkedStudents.find((s) => s.uid === currentChild.id);
      if (match) return match;
    }
    return linkedStudents[0];
  }, [linkedStudents, currentChild?.id]);

  const loadStudents = async () => {
    try {
      setIsLoadingStudents(true);
      setFetchError(null);
      if (user?.uid) {
        const list = await connectionService.getLinkedChildren(user.uid, user.email);
        setLinkedStudents(list || []);
      } else {
        setLinkedStudents([]);
      }
    } catch (err: any) {
      console.warn('[ParentDashboard] loadStudents error:', err);
      setFetchError(
        err?.message ||
          (language === 'si'
            ? 'ශිෂ්‍ය දත්ත ලබාගැනීමට නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න.'
            : 'Failed to load student data. Please try again.')
      );
    } finally {
      setIsLoadingStudents(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, [user?.uid, user?.email]);

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/role-select');
  };

  const handleSwitchToChild = (targetChild?: LinkedPerson) => {
    if (!linkedStudents || linkedStudents.length === 0) {
      const promptTitle = language === 'si' ? 'ශිෂ්‍ය ගිණුමක් නැත' : 'No Student Connected';
      const promptMsg = language === 'si'
        ? 'තවමත් ඔබගේ ගිණුමට කිසිදු ශිෂ්‍යයෙකු සම්බන්ධ කර නැත.\n\nදැන්ම ශිෂ්‍යයෙකු සම්බන්ධ කිරීමේ පිටුවට යන්නද?'
        : 'No student account has been linked to your profile yet.\n\nWould you like to link a student now?';

      if (Platform.OS === 'web') {
        if (window.confirm(promptMsg)) {
          router.push('/(parent)/connect-student');
        }
      } else {
        Alert.alert(promptTitle, promptMsg, [
          { text: language === 'si' ? 'අවලංගු කරන්න' : 'Cancel', style: 'cancel' },
          {
            text: language === 'si' ? 'සම්බන්ධ කරන්න' : 'Connect',
            onPress: () => router.push('/(parent)/connect-student'),
          },
        ]);
      }
      return;
    }

    if (targetChild) {
      applySwitchToChild(targetChild);
      return;
    }

    if (linkedStudents.length === 1) {
      applySwitchToChild(linkedStudents[0]);
      return;
    }

    setShowChildSelectModal(true);
  };

  const applySwitchToChild = (selected: LinkedPerson) => {
    setShowChildSelectModal(false);
    const childStoreState = useChildStoreBase.getState();
    const existingChild = childStoreState.children.find((c) => c.id === selected.uid);
    const existingCurrent = childStoreState.currentChild?.id === selected.uid ? childStoreState.currentChild : null;
    const resolvedAvatar = existingCurrent?.avatar || existingChild?.avatar || (user?.uid === selected.uid ? user?.avatar : undefined);

    useChildStoreBase.getState().setCurrentChild({
      id: selected.uid,
      name: selected.name,
      age: 7,
      grade: selected.grade || 2,
      readingLevel: 'medium',
      streak: 0,
      stars: 0,
      totalSessions: 0,
      avatarColor: '#0B7A44',
      avatar: resolvedAvatar,
    });

    router.replace('/(child)/home');
  };

  const handleRemoveStudent = async (student: LinkedPerson) => {
    const confirmMsg = `${student.name} ශිෂ්‍යයාගේ සම්බන්ධතාවය ඔබගේ ගිණුමෙන් ඉවත් කිරීමට අවශ්‍යද? (Remove this student connection?)`;
    if (Platform.OS === 'web') {
      if (window.confirm(confirmMsg)) {
        await executeRemove(student);
      }
    } else {
      Alert.alert(
        'සම්බන්ධතාවය ඉවත් කිරීම',
        confirmMsg,
        [
          { text: 'අවලංගු කරන්න', style: 'cancel' },
          {
            text: 'ඉවත් කරන්න',
            style: 'destructive',
            onPress: () => executeRemove(student),
          },
        ]
      );
    }
  };

  const executeRemove = async (student: LinkedPerson) => {
    if (!user?.uid) return;
    try {
      const parentUid = user?.uid;
      if (!parentUid) return;
      await connectionService.removeStudentConnection(
        parentUid,
        student.uid,
        student.email
      );
      useChildStoreBase.getState().clearCurrentChild();
      setLinkedStudents((prev) =>
        prev.filter((s) => s.uid !== student.uid && s.email !== student.email)
      );
    } catch (err) {
      console.warn('[ParentDashboard] Remove student error:', err);
    }
  };

  // Synchronize active student with childStore using genuine profile data
  useEffect(() => {
    if (!activeStudent?.uid) {
      return;
    }

    const childStoreState = useChildStoreBase.getState();
    const existingChild = childStoreState.children.find((c) => c.id === activeStudent.uid);
    const currentMatching = childStoreState.currentChild?.id === activeStudent.uid ? childStoreState.currentChild : null;

    const baseChild: Child = {
      id: activeStudent.uid,
      name: activeStudent.name,
      age: existingChild?.age || currentMatching?.age || 0,
      grade: activeStudent.grade || existingChild?.grade || currentMatching?.grade || 2,
      readingLevel: existingChild?.readingLevel || currentMatching?.readingLevel || 'medium',
      streak: existingChild?.streak || currentMatching?.streak || 0,
      stars: existingChild?.stars || currentMatching?.stars || 0,
      totalSessions: existingChild?.totalSessions || currentMatching?.totalSessions || 0,
      avatarColor: existingChild?.avatarColor || currentMatching?.avatarColor || '#0B7A44',
      avatar: existingChild?.avatar || currentMatching?.avatar,
    };

    useChildStoreBase.getState().setCurrentChild(baseChild);

    // Fetch actual user profile document from Firestore to populate verified age/grade/avatar
    if (!isFallback) {
      getDoc(doc(db, 'users', activeStudent.uid))
        .then((snap) => {
          if (snap.exists()) {
            const docData = snap.data();
            useChildStoreBase.getState().setCurrentChild({
              id: activeStudent.uid,
              name: docData.displayName || activeStudent.name,
              age: docData.age || baseChild.age,
              grade: docData.grade || activeStudent.grade || baseChild.grade,
              readingLevel: docData.readingLevel || baseChild.readingLevel,
              streak: typeof docData.streak === 'number' ? docData.streak : baseChild.streak,
              stars: typeof docData.stars === 'number' ? docData.stars : baseChild.stars,
              totalSessions: typeof docData.totalSessions === 'number' ? docData.totalSessions : baseChild.totalSessions,
              avatarColor: docData.avatarColor || baseChild.avatarColor,
              avatar: docData.avatar || baseChild.avatar,
            });
          }
        })
        .catch((err) => {
          console.warn('[ParentDashboard] Could not fetch real child profile doc:', err);
        });
    }
  }, [activeStudent?.uid]);

  return (
    <SafeAreaView style={styles.container}>
      {/* ── TOP HEADER ── */}
      <View style={styles.topHeader}>
        <View style={styles.topHeaderInner}>
          <View style={styles.headerLeft}>
            <TouchableOpacity onPress={() => router.push('/(auth)/role-select')} activeOpacity={0.7}>
              <NenaManLogo size="sm" showText={false} />
            </TouchableOpacity>

            <View style={{ marginLeft: 10, flexShrink: 1, minWidth: 0 }}>
              <AppText size="xs" weight="bold" color={ThemeColors.textSecondary} numberOfLines={isNarrow ? 1 : undefined}>
                {isTeacher ? (language === 'si' ? 'ගුරු පුවරුව' : 'Teacher Portal') : t('dashboard.parentTitle')}
              </AppText>
              <AppText size="md" weight="extrabold" color={ThemeColors.primary} numberOfLines={isNarrow ? 1 : undefined}>
                {effectiveParentName} 👏
              </AppText>
            </View>
          </View>

          <View style={styles.headerRight}>
            {/* 1-Click Switch to Child Account Mode */}
            <TouchableOpacity
              style={[
                styles.childSwitchBtn,
                linkedStudents.length > 1 && { width: 'auto', paddingHorizontal: 12, borderRadius: 16 },
              ]}
              onPress={() => handleSwitchToChild()}
              activeOpacity={0.75}
              accessibilityLabel="Switch to Student Account"
            >
              <AppText size="sm">🌟</AppText>
              {!isNarrow && (
                <AppText size="xs" weight="extrabold" color="#047857" style={{ marginLeft: 4 }}>
                  {language === 'si' ? 'ශිෂ්‍ය මාදිලිය' : 'Student'}
                </AppText>
              )}
            </TouchableOpacity>

            {/* Notification Bell */}
            <TouchableOpacity
              style={styles.bellBtn}
              onPress={() => router.push('/(parent)/reports')}
              activeOpacity={0.7}
            >
              <AppText size="sm">🔔</AppText>
            </TouchableOpacity>

            {/* Log Out Button */}
            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              activeOpacity={0.75}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path
                  d="M 9 21 H 5 C 3.89543 21 3 20.1046 3 19 V 5 C 3 3.89543 3.89543 3 5 3 H 9 M 16 17 L 21 12 M 21 12 L 16 7 M 21 12 H 9"
                  stroke="#DC2626"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Unconfigured Firebase Banner */}
        {isFallback && (
          <View style={styles.unconfiguredBanner}>
            <AppText size="xs" weight="bold" color="#92400E">
              ⚠️ {language === 'si'
                ? 'Firebase සේවාව සකසා නොමැත. සැබෑ සිසුන් සම්බන්ධ කිරීම සඳහා frontend/.env ගොනුවේ Firebase credentials ඇතුළත් කරන්න.'
                : 'Firebase is unconfigured. Real Firebase credentials in frontend/.env are required to link student accounts.'}
            </AppText>
          </View>
        )}

        {/* ── TEACHER CLASSROOM BANNER (IF APPLICABLE) ── */}
        {isTeacher && (
          <TouchableOpacity
            style={[styles.teacherPromoBanner, ThemeShadow.sm]}
            onPress={() => router.push('/(parent)/teacher')}
            activeOpacity={0.85}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppText size="lg">🏫</AppText>
              <View style={{ marginLeft: 10, flex: 1 }}>
                <AppText size="sm" weight="extrabold" color="#1E3A8A">
                  {t('dashboard.teacherBanner.title')}
                </AppText>
                <AppText size="xs" color="#3B82F6" style={{ marginTop: 2 }}>
                  {t('dashboard.teacherBanner.desc')}
                </AppText>
              </View>
              <AppText size="sm" weight="extrabold" color="#1E3A8A">
                →
              </AppText>
            </View>
          </TouchableOpacity>
        )}

        {/* ── TOP CATEGORY PILLS ── */}
        <View style={styles.tabPillsRow}>
          <TouchableOpacity
            style={[styles.tabPill, activeTab === 'overview' && styles.tabPillActive]}
            onPress={() => setActiveTab('overview')}
            activeOpacity={0.8}
          >
            <AppText size="xs">📊</AppText>
            <AppText
              size="xs"
              weight="bold"
              color={activeTab === 'overview' ? '#FFFFFF' : ThemeColors.textSecondary}
              style={{ marginLeft: 6 }}
            >
              {t('dashboard.tabs.overview')}
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabPill, activeTab === 'students' && styles.tabPillActive]}
            onPress={() => setActiveTab('students')}
            activeOpacity={0.8}
          >
            <AppText size="xs">👥</AppText>
            <AppText
              size="xs"
              weight="bold"
              color={activeTab === 'students' ? '#FFFFFF' : ThemeColors.textSecondary}
              style={{ marginLeft: 6 }}
            >
              {t('dashboard.tabs.students')} ({linkedStudents.length})
            </AppText>
          </TouchableOpacity>
        </View>

        {isLoadingStudents ? (
          <LoadingView
            variant="card"
            message={language === 'si' ? 'ශිෂ්‍ය දත්ත පූරණය වෙමින් පවතී...' : 'Loading student data...'}
          />
        ) : fetchError ? (
          <ErrorView
            title={language === 'si' ? 'දෝෂයක් ඇති විය' : 'Failed to Load'}
            message={fetchError}
            onRetry={loadStudents}
          />
        ) : activeTab === 'students' ? (
          /* ── STUDENTS TAB: REAL LINKED STUDENTS LIST ── */
          <View style={styles.studentsTabWrap}>
            <View style={styles.sectionHeaderRow}>
              <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary}>
                {language === 'si' ? 'සම්බන්ධිත සිසුන්' : 'Linked Students'} ({linkedStudents.length})
              </AppText>
              <TouchableOpacity
                style={styles.addStudentBtnSmall}
                onPress={() => router.push('/(parent)/connect-student')}
                activeOpacity={0.8}
              >
                <AppText size="xs" weight="extrabold" color="#FFFFFF">
                  + {language === 'si' ? 'නව ශිෂ්‍යයෙක්' : 'Link Student'}
                </AppText>
              </TouchableOpacity>
            </View>

            {linkedStudents.length === 0 ? (
              <EmptyView
                compact
                title={language === 'si' ? 'සම්බන්ධිත සිසුන් නොමැත' : 'No Linked Students'}
                message={
                  language === 'si'
                    ? 'ඔබගේ ගිණුමට තවමත් කිසිදු ශිෂ්‍යයෙකු සම්බන්ධ කර නැත. දරුවාගේ කියවීමේ ප්‍රගතිය බැලීමට ශිෂ්‍ය කේතය මඟින් සම්බන්ධ වන්න.'
                    : 'No students linked yet. Connect using the student code to monitor reading progress.'
                }
                actionLabel={language === 'si' ? 'ශිෂ්‍යයෙකු සම්බන්ධ කරන්න 🔗' : 'Connect Student 🔗'}
                onAction={() => router.push('/(parent)/connect-student')}
              />
            ) : (
              linkedStudents.map((student) => {
                const isSelected = activeStudent?.uid === student.uid;
                return (
                  <TouchableOpacity
                    key={student.uid}
                    style={[
                      styles.studentCardRow,
                      ThemeShadow.sm,
                      isSelected && styles.studentCardRowActive,
                    ]}
                    onPress={() => {
                      useChildStoreBase.getState().setCurrentChild({
                        id: student.uid,
                        name: student.name,
                        age: 0,
                        grade: student.grade || 2,
                        readingLevel: 'medium',
                        streak: 0,
                        stars: 0,
                        totalSessions: 0,
                        avatarColor: '#0B7A44',
                      });
                      setActiveTab('overview');
                    }}
                    activeOpacity={0.75}
                  >
                    <View style={styles.studentCardAvatar}>
                      <AppText size="md" weight="extrabold" color={ThemeColors.primary}>
                        {student.name.charAt(0)}
                      </AppText>
                    </View>
                    <View style={{ flex: 1, marginLeft: 12, minWidth: 0 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                        <AppText size="sm" weight="extrabold" color={ThemeColors.textPrimary}>
                          {student.name}
                        </AppText>
                        {isSelected && (
                          <View style={styles.activePillBadge}>
                            <AppText size="xs" weight="bold" color="#047857">
                              ✓ {language === 'si' ? 'ප්‍රධාන' : 'Active'}
                            </AppText>
                          </View>
                        )}
                      </View>
                      <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 2 }}>
                        {student.grade || 2} {language === 'si' ? 'ශ්‍රේණිය' : 'Grade'} ·{' '}
                        {student.relationship || (language === 'si' ? 'ශිෂ්‍යයා' : 'Student')}
                      </AppText>
                      {student.email ? (
                        <AppText size="xs" color={ThemeColors.textMuted} style={{ marginTop: 1 }} numberOfLines={1}>
                          ✉️ {student.email}
                        </AppText>
                      ) : null}
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <TouchableOpacity
                        style={styles.switchChildBtnSmall}
                        onPress={() => applySwitchToChild(student)}
                        activeOpacity={0.8}
                      >
                        <AppText size="xs" weight="bold" color="#047857">
                          {language === 'si' ? 'පිවිසෙන්න' : 'Switch'}
                        </AppText>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.removeBtnSmall}
                        onPress={() => handleRemoveStudent(student)}
                        activeOpacity={0.8}
                      >
                        <AppText size="xs" weight="bold" color="#DC2626">
                          ✕
                        </AppText>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        ) : !activeStudent ? (
          /* ── NO STUDENT CONNECTED EMPTY STATE ── */
          <EmptyView
            title={language === 'si' ? 'සම්බන්ධ කළ ශිෂ්‍ය ගිණුමක් නැත' : 'No Student Linked'}
            message={
              language === 'si'
                ? 'දරුවාගේ කියවීමේ ප්‍රගතිය බැලීමට, ශිෂ්‍ය කේතය භාවිතයෙන් ගිණුම සම්බන්ධ කරන්න.'
                : 'Link the child account with the student code to see their reading progress.'
            }
            actionLabel={language === 'si' ? 'ශිෂ්‍යයෙකු සම්බන්ධ කරන්න 🔗' : 'Connect Student 🔗'}
            onAction={() => router.push('/(parent)/connect-student')}
          />
        ) : (
          <ParentChildOverview
            child={activeStudent}
            onOpenChildApp={() => applySwitchToChild(activeStudent)}
          />
        )}

        <View style={{ height: ThemeSpacing.xl }} />
      </ScrollView>

      {/* ── MULTI-CHILD SELECTION MODAL ── */}
      <Modal
        visible={showChildSelectModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowChildSelectModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowChildSelectModal(false)}
        >
          <TouchableOpacity
            style={styles.modalContent}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation?.()}
          >
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <AppText size="lg">👶</AppText>
                <View style={{ marginLeft: 10 }}>
                  <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary}>
                    {language === 'si' ? 'ශිෂ්‍ය ගිණුම තෝරන්න' : 'Select Student'}
                  </AppText>
                  <AppText size="xs" color={ThemeColors.textSecondary}>
                    {language === 'si' ? 'ඉගෙනුමට පිවිසීමට අවශ්‍ය දරුවා තෝරන්න:' : 'Choose which child to switch into:'}
                  </AppText>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setShowChildSelectModal(false)}
                style={styles.modalCloseBtn}
                activeOpacity={0.7}
              >
                <AppText size="sm" weight="bold" color={ThemeColors.textSecondary}>
                  ✕
                </AppText>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              <View style={{ gap: 10, paddingVertical: 6 }}>
                {linkedStudents.map((child) => {
                  const isCurrent = currentChild?.id === child.uid;
                  return (
                    <TouchableOpacity
                      key={child.uid}
                      style={[
                        styles.childSelectCard,
                        isCurrent && styles.childSelectCardActive,
                      ]}
                      onPress={() => applySwitchToChild(child)}
                      activeOpacity={0.75}
                    >
                      <View style={[styles.miniAvatarCircle, { backgroundColor: isCurrent ? '#DCFCE7' : '#E0F2FE' }]}>
                        <AppText size="sm" weight="extrabold" color={isCurrent ? '#047857' : '#0369A1'}>
                          {child.name.charAt(0)}
                        </AppText>
                      </View>

                      <View style={{ marginLeft: 12, flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <AppText size="sm" weight="extrabold" color={ThemeColors.textPrimary}>
                            {child.name}
                          </AppText>
                          {isCurrent && (
                            <View style={styles.activePillBadge}>
                              <AppText size="xs" weight="bold" color="#047857">
                                ✓ {language === 'si' ? 'සක්‍රීයයි' : 'Active'}
                              </AppText>
                            </View>
                          )}
                        </View>
                        <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 2 }}>
                          {child.grade || 2} {language === 'si' ? 'ශ්‍රේණිය' : 'Grade'} · {child.relationship || (language === 'si' ? 'ශිෂ්‍යයා' : 'Student')}
                        </AppText>
                      </View>

                      <View style={[styles.selectActionPill, isCurrent && { backgroundColor: '#059669' }]}>
                        <AppText size="xs" weight="extrabold" color="#FFFFFF">
                          {isCurrent ? (language === 'si' ? 'පිවිසෙන්න 🚀' : 'Switch 🚀') : (language === 'si' ? 'තෝරන්න 🚀' : 'Select 🚀')}
                        </AppText>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setShowChildSelectModal(false)}
              activeOpacity={0.8}
            >
              <AppText size="xs" weight="bold" color={ThemeColors.textSecondary}>
                {language === 'si' ? 'අවලංගු කරන්න (Cancel)' : 'Cancel'}
              </AppText>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Universal Parent Bottom Navigation */}
      <BottomNav role="parent" activeTab="dashboard" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, height: '100vh' as any } : {}),
  },
  topHeader: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: ThemeColors.border,
  },
  topHeaderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.sm,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    minWidth: 0,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  childSwitchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#6EE7B7',
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 40,
    minWidth: 40,
    justifyContent: 'center',
    borderRadius: ThemeRadius.full,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  logoutBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    padding: ThemeSpacing.md,
    gap: ThemeSpacing.md,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  teacherPromoBanner: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
    borderRadius: ThemeRadius.lg,
    padding: ThemeSpacing.md,
  },
  tabPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#E2E8F0',
    padding: 4,
    borderRadius: ThemeRadius.md,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
    gap: 4,
  },
  tabPill: {
    flexGrow: 1,
    flexBasis: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: ThemeRadius.sm,
    minHeight: 44,
  },
  tabPillActive: {
    backgroundColor: ThemeColors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 420,
    borderRadius: ThemeRadius.xl,
    padding: ThemeSpacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: ThemeSpacing.md,
  },
  modalCloseBtn: {
    padding: 4,
  },
  childSelectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  childSelectCardActive: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  miniAvatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePillBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  selectActionPill: {
    backgroundColor: ThemeColors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: ThemeRadius.full,
  },
  modalCancelBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: ThemeSpacing.sm,
  },
  unconfiguredBanner: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: ThemeRadius.md,
    padding: ThemeSpacing.sm,
    marginBottom: ThemeSpacing.xs,
  },
  studentsTabWrap: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  addStudentBtnSmall: {
    backgroundColor: ThemeColors.primary,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: ThemeRadius.md,
  },
  studentCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: ThemeSpacing.md,
    borderRadius: ThemeRadius.lg,
    borderWidth: 1,
    borderColor: ThemeColors.border,
  },
  studentCardRowActive: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  studentCardAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchChildBtnSmall: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: ThemeRadius.md,
  },
  removeBtnSmall: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: ThemeRadius.md,
  },
});

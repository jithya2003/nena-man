import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Platform } from 'react-native';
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
import ProfileSettingsCard from '@/components/ProfileSettingsCard';
import StudentProfileView from '@/components/StudentProfileView';
import { useAuth } from '@/context/AuthContext';
import { connectionService } from '@/services/connectionService';
import { LinkedPerson } from '@/types';
import { useChildStoreBase } from '@/store/childStore';

export default function ProfileScreen() {
  const { user } = useAuth();
  const isParentOrTeacher = user?.role === 'parent' || user?.role === 'teacher';
  return isParentOrTeacher ? <AdultAccountView /> : <StudentProfileView />;
}

/** Account page for a logged-in parent or teacher. */
function AdultAccountView() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [connectedChildren, setConnectedChildren] = useState<LinkedPerson[]>([]);

  useEffect(() => {
    async function loadConnectedChildren() {
      if (!user?.uid) return;
      try {
        const list = await connectionService.getLinkedChildren(user.uid, user.email);
        setConnectedChildren(list || []);
      } catch (err) {
        console.warn('[ProfileScreen] loadConnectedChildren error:', err);
      }
    }
    loadConnectedChildren();
  }, [user?.uid, user?.email]);

  const handleSwitchToChildSession = (child: LinkedPerson) => {
    const childStoreState = useChildStoreBase.getState();
    const existingChild = childStoreState.children.find((c) => c.id === child.uid);
    const existingCurrent = childStoreState.currentChild?.id === child.uid ? childStoreState.currentChild : null;
    const resolvedAvatar = existingCurrent?.avatar || existingChild?.avatar || (user?.uid === child.uid ? user?.avatar : undefined);

    useChildStoreBase.getState().setCurrentChild({
      id: child.uid,
      name: child.name,
      age: 7,
      grade: child.grade || 2,
      readingLevel: 'medium',
      streak: 1,
      stars: 10,
      totalSessions: 0,
      avatarColor: '#4F46E5',
      avatar: resolvedAvatar,
    });
    router.replace('/(child)/home');
  };

  const handleRemoveChild = async (child: LinkedPerson) => {
    if (!user?.uid) return;
    const confirmMsg = `${child.name} ශිෂ්‍යයාගේ සම්බන්ධතාවය ඔබගේ ගිණුමෙන් ඉවත් කිරීමට අවශ්‍යද? (Remove this student connection?)`;
    const doRemove = Platform.OS === 'web' ? window.confirm(confirmMsg) : true;
    if (doRemove) {
      try {
        await connectionService.removeStudentConnection(user.uid, child.uid, child.email);
        useChildStoreBase.getState().clearCurrentChild();
        setConnectedChildren((prev) =>
          prev.filter((c) => c.uid !== child.uid && c.email !== child.email)
        );
      } catch (err) {
        console.warn('[ProfileScreen] remove child error:', err);
      }
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/role-select');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => router.replace('/(parent)/dashboard')}
          style={styles.navIconBtn}
          activeOpacity={0.7}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path
              d="M 20 11 L 7.83 11 L 13.42 5.41 L 12 4 L 4 12 L 12 20 L 13.41 18.59 L 7.83 13 L 20 13 Z"
              fill={ThemeColors.textPrimary}
            />
          </Svg>
        </TouchableOpacity>

        <AppText size="md" weight="extrabold" color={ThemeColors.primary}>
          මගේ ගිණුම (දෙමාපිය / ගුරු)
        </AppText>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <TouchableOpacity
            onPress={() => router.replace('/(parent)/dashboard')}
            style={[styles.navIconBtn, { backgroundColor: '#E0F2FE' }]}
            activeOpacity={0.75}
            accessibilityLabel="Back to Parent Dashboard"
          >
            <AppText size="sm">🎛️</AppText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/(settings)/settings')}
            style={styles.navIconBtn}
            activeOpacity={0.7}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path
                d="M 19.14 12.94 C 19.18 12.63 19.2 12.32 19.2 12 C 19.2 11.68 19.18 11.37 19.14 11.06 L 21.16 9.48 C 21.34 9.34 21.39 9.08 21.28 8.87 L 19.36 5.55 C 19.24 5.34 18.99 5.26 18.77 5.34 L 16.39 6.3 C 15.9 5.92 15.37 5.61 14.8 5.38 L 14.44 2.85 C 14.4 2.61 14.2 2.43 13.96 2.43 L 10.12 2.43 C 9.88 2.43 9.68 2.61 9.64 2.85 L 9.28 5.38 C 8.71 5.61 8.18 5.92 7.69 6.3 L 5.31 5.34 C 5.09 5.25 4.84 5.34 4.72 5.55 L 2.8 8.87 C 2.69 9.08 2.74 9.34 2.92 9.48 L 4.94 11.06 C 4.9 11.37 4.88 11.69 4.88 12 C 4.88 12.31 4.9 12.63 4.94 12.94 L 2.92 14.52 C 2.74 14.66 2.69 14.92 2.8 15.13 L 4.72 18.45 C 4.84 18.66 5.09 18.75 5.31 18.66 L 7.69 17.7 C 8.18 18.08 8.71 18.39 9.28 18.62 L 9.64 21.15 C 9.68 21.39 9.88 21.57 10.12 21.57 L 13.96 21.57 C 14.2 21.57 14.4 21.39 14.44 21.15 L 14.8 18.62 C 15.37 18.39 15.9 18.08 16.39 17.7 L 18.77 18.66 C 18.99 18.75 19.24 18.66 19.36 18.45 L 21.28 15.13 C 21.39 14.92 21.34 14.66 21.16 14.52 L 19.14 12.94 Z M 12 15.5 C 10.07 15.5 8.5 13.93 8.5 12 C 8.5 10.07 10.07 8.5 12 8.5 C 13.93 8.5 15.5 10.07 15.5 12 C 15.5 13.93 13.93 15.5 12 15.5 Z"
                fill={ThemeColors.textSecondary}
              />
            </Svg>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.profileCard, ThemeShadow.sm]}>
          <View style={styles.parentAvatarLargeCircle}>
            <AppText size="xxl">{user?.role === 'teacher' ? '👩‍🏫' : '👨‍👩‍👧'}</AppText>
          </View>
          <AppText size="xl" weight="extrabold" style={styles.studentName}>
            {user?.displayName || (user?.role === 'teacher' ? 'පන්ති භාර ගුරුතුමා' : 'දෙමාපියන්')}
          </AppText>
          <AppText size="xs" color={ThemeColors.textSecondary} style={styles.schoolSubtitle}>
            {`${user?.role === 'teacher' ? 'ගුරු ගිණුම' : 'දෙමාපිය ගිණුම'} • ${user?.email}`}
          </AppText>
          <TouchableOpacity
            style={styles.editProfileBtn}
            onPress={() => router.push('/(settings)/settings')}
            activeOpacity={0.8}
          >
            <AppText size="xs">⚙️</AppText>
            <AppText size="xs" weight="bold" style={{ marginLeft: 4 }}>
              සැකසුම් (Settings)
            </AppText>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionWrap}>
          <View style={styles.sectionHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <AppText size="md">👥</AppText>
              <AppText size="md" weight="extrabold" color={ThemeColors.textPrimary} style={{ marginLeft: 6 }}>
                සම්බන්ධිත දරුවන් සහ සිසුන් ({connectedChildren.length})
              </AppText>
            </View>

            <TouchableOpacity
              onPress={() => router.push('/(parent)/connect-student')}
              activeOpacity={0.7}
            >
              <AppText size="xs" weight="bold" color={ThemeColors.primary}>
                + අලුතින් එක්කරන්න
              </AppText>
            </TouchableOpacity>
          </View>

          {connectedChildren.length === 0 ? (
            <View style={[styles.emptyGuardiansCard, ThemeShadow.sm]}>
              <AppText size="sm">🤝</AppText>
              <View style={{ marginLeft: 8, flex: 1 }}>
                <AppText size="xs" weight="bold" color={ThemeColors.textPrimary}>
                  තවමත් කිසිදු ශිෂ්‍යයෙකු සම්බන්ධ කර නැත
                </AppText>
                <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 2, lineHeight: 18 }}>
                  ඔබගේ දරුවාගේ හෝ ශිෂ්‍යයාගේ ගිණුම සම්බන්ධ කිරීමට පහත බොත්තම ඔබන්න.
                </AppText>
              </View>
              <TouchableOpacity
                style={styles.connectMiniBtn}
                onPress={() => router.push('/(parent)/connect-student')}
                activeOpacity={0.8}
              >
                <AppText size="xs" weight="bold" color="#FFFFFF">
                  + සම්බන්ධ කරන්න
                </AppText>
              </TouchableOpacity>
            </View>
          ) : (
            connectedChildren.map((c) => (
              <View key={c.uid} style={[styles.guardianCard, ThemeShadow.sm]}>
                <View style={styles.guardianInfoRow}>
                  <View style={[styles.guardianAvatar, { backgroundColor: '#DCFCE7' }]}>
                    <AppText size="sm" weight="extrabold" color="#047857">
                      {c.name ? c.name.charAt(0) : '🎓'}
                    </AppText>
                  </View>
                  <View style={styles.guardianTextCol}>
                    <AppText size="sm" weight="bold" color={ThemeColors.textPrimary} numberOfLines={1}>
                      {c.name}
                    </AppText>
                    <AppText size="xs" color={ThemeColors.textSecondary} style={{ marginTop: 2 }}>
                      ශ්‍රේණිය {c.grade || 2} · {c.relationship || 'ශිෂ්‍යයා'}
                    </AppText>
                  </View>
                </View>

                <View style={styles.guardianDivider} />

                <View style={styles.guardianActionsRow}>
                  <TouchableOpacity
                    style={styles.sessionSwitchPill}
                    onPress={() => handleSwitchToChildSession(c)}
                    activeOpacity={0.8}
                  >
                    <AppText size="xs" weight="bold" color="#FFFFFF">
                      ඉගෙනුමට 🚀
                    </AppText>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.detachSmallBtn}
                    onPress={() => handleRemoveChild(c)}
                    activeOpacity={0.7}
                    accessibilityLabel="Remove child connection"
                  >
                    <AppText size="xs" weight="bold" color="#DC2626">
                      ✕ ඉවත් කරන්න
                    </AppText>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>

        <ProfileSettingsCard />

        <TouchableOpacity
          style={[styles.fullLogoutBtn, ThemeShadow.sm]}
          onPress={handleLogout}
          activeOpacity={0.85}
        >
          <AppText size="md">🚪</AppText>
          <AppText size="sm" weight="bold" color="#DC2626" style={{ marginLeft: 8 }}>
            ගිණුමෙන් ඉවත්වන්න (Log Out)
          </AppText>
        </TouchableOpacity>

        <View style={{ height: ThemeSpacing.lg }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: ThemeColors.background,
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, height: '100vh' as any } : {}),
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: ThemeSpacing.md,
    paddingVertical: ThemeSpacing.xs + 2,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: ThemeColors.borderLight,
  },
  navIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    paddingHorizontal: ThemeSpacing.md,
    paddingTop: ThemeSpacing.md,
    paddingBottom: ThemeSpacing.xl,
    gap: ThemeSpacing.md,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: ThemeSpacing.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
  },
  parentAvatarLargeCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: ThemeSpacing.sm,
    borderWidth: 2,
    borderColor: '#BAE6FD',
  },
  connectMiniBtn: {
    backgroundColor: ThemeColors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  sessionSwitchPill: {
    backgroundColor: ThemeColors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  detachSmallBtn: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  studentName: {
    marginBottom: 2,
  },
  schoolSubtitle: {
    marginBottom: ThemeSpacing.md,
  },
  editProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E2ECF4',
    paddingHorizontal: ThemeSpacing.lg,
    paddingVertical: ThemeSpacing.xs + 2,
    borderRadius: ThemeRadius.full,
    borderWidth: 1,
    borderColor: '#D0E0EC',
  },
  sectionWrap: {
    gap: ThemeSpacing.xs + 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  fullLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: ThemeRadius.lg,
    paddingVertical: ThemeSpacing.md,
    borderWidth: 1.5,
    borderColor: '#FCA5A5',
    marginTop: ThemeSpacing.sm,
  },
  emptyGuardiansCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
  },
  guardianCard: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: ThemeSpacing.md,
    borderWidth: 1,
    borderColor: ThemeColors.borderLight,
    marginBottom: 10,
  },
  guardianInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  guardianAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guardianTextCol: {
    marginLeft: 12,
    flex: 1,
  },
  guardianDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
    width: '100%',
  },
  guardianActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
});

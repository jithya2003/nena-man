/**
 * nena-man · frontend/components/ReadingTextSelectModal.tsx
 * Modal dialog allowing the child/parent to select reading text:
 * Option A: Select from available reading items (words / short sentences)
 * Option B: Enter custom Sinhala text with basic validation
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import {
  ThemeSpacing,
  ThemeRadius,
  ThemeShadow,
} from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { M2Colors } from './reading-support/tokens';
import AppText from './AppText';
import {
  buildReadingOptionKey,
  getReadingTextOptions,
  ReadingTextOption,
} from '@/services/readingTextService';
import { useAuth } from '@/context/AuthContext';
import { useChildStoreBase } from '@/store/childStore';

interface ReadingTextSelectModalProps {
  visible: boolean;
  onClose: () => void;
  selectedText: string;
  onSelectText: (
    text: string,
    optionId?: string,
    gradeLevel?: 1 | 2 | 3,
    textType?: 'word' | 'short sentence'
  ) => void;
}

export const countSinhalaWords = (text: string): number => {
  if (!text) return 0;
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 0;
  const tokens = cleaned.split(' ').filter(Boolean);
  const punctRegex = /^[\.,!?:;'"“”‘’`\(\)\[\]\{\}\-—_/\~@#\$%\^&\*\+=<>|\\।॥]+$/;
  return tokens.filter((t) => !punctRegex.test(t)).length;
};

export default function ReadingTextSelectModal({
  visible,
  onClose,
  selectedText,
  onSelectText,
}: ReadingTextSelectModalProps) {
  const { user } = useAuth();
  const currentChild = useChildStoreBase((s) => s.currentChild);

  // Real existing profile field representing the logged-in child's grade
  // Checked in priority: user.grade -> currentChild.grade
  const rawProfileGrade = user?.grade ?? currentChild?.grade;
  const profileGrade: 1 | 2 | 3 | null =
    rawProfileGrade === 1 || rawProfileGrade === 2 || rawProfileGrade === 3
      ? (rawProfileGrade as 1 | 2 | 3)
      : null;

  const [activeTab, setActiveTab] = useState<'list' | 'custom'>('list');
  const [filterType, setFilterType] = useState<'all' | 'word' | 'short_sentence'>('all');
  const [customInput, setCustomInput] = useState('');
  const [customTextType, setCustomTextType] = useState<'word' | 'short sentence'>('word');
  const [hasManuallySelectedType, setHasManuallySelectedType] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const readingOptions = getReadingTextOptions();

  const filteredOptions = readingOptions.filter((opt) => {
    if (filterType === 'all') return true;
    return opt.textType === filterType;
  });

  const handleSelectOption = (opt: ReadingTextOption) => {
    const mappedType: 'word' | 'short sentence' =
      opt.textType === 'word' ? 'word' : 'short sentence';
    onSelectText(opt.text, opt.id, opt.gradeLevel as 1 | 2 | 3, mappedType);
    onClose();
  };

  const handleCustomInputChange = (val: string) => {
    setCustomInput(val);
    if (validationError) setValidationError(null);

    // Auto-infer text type if child hasn't explicitly changed it
    if (!hasManuallySelectedType) {
      const words = val.trim().split(/\s+/).filter(Boolean);
      if (words.length > 1) {
        setCustomTextType('short sentence');
      } else {
        setCustomTextType('word');
      }
    }
  };

  const handleConfirmCustom = () => {
    const trimmed = customInput.trim();
    if (!trimmed) {
      setValidationError('කරුණාකර සිංහල වචනයක් හෝ කෙටි වාක්‍යයක් ඇතුළත් කරන්න.');
      return;
    }

    // Basic Sinhala unicode character check (\u0D80-\u0DFF)
    const hasSinhalaChar = /[\u0D80-\u0DFF]/.test(trimmed);
    if (!hasSinhalaChar) {
      setValidationError('කරුණාකර සිංහල අකුරු පමණක් භාවිතා කර ලියන්න.');
      return;
    }

    if (customTextType === 'short sentence') {
      const wordCount = countSinhalaWords(trimmed);
      if (wordCount > 18) {
        setValidationError('කෙටි වාක්‍යයක් සඳහා උපරිම වචන 18ක් පමණක් ඇතුළත් කළ හැක.');
        return;
      }
    }

    if (!profileGrade) {
      setValidationError('කරුණාකර පළමුව ඔබගේ පැතිකඩෙහි (Profile) ශ්‍රේණිය (Grade 1-3) සකසන්න.');
      return;
    }

    setValidationError(null);

    // Prevent duplicate custom entries matching an existing reading option
    const customKey = buildReadingOptionKey(trimmed, profileGrade, customTextType);
    const existingMatch = readingOptions.find(
      (opt) => buildReadingOptionKey(opt.text, opt.gradeLevel, opt.textType) === customKey
    );
    if (existingMatch) {
      const mappedType: 'word' | 'short sentence' =
        existingMatch.textType === 'word' ? 'word' : 'short sentence';
      onSelectText(
        existingMatch.text,
        existingMatch.id,
        existingMatch.gradeLevel as 1 | 2 | 3,
        mappedType
      );
      setCustomInput('');
      setHasManuallySelectedType(false);
      onClose();
      return;
    }

    /**
     * PROTOTYPE ASSUMPTION:
     * Custom text lacks educational-source grade metadata. For prototype inference,
     * the logged-in child's profile grade is used as the intended reading-grade proxy.
     * (Not an expert-inferred text grade).
     */
    onSelectText(trimmed, `custom_${Date.now()}`, profileGrade, customTextType);
    setCustomInput('');
    setHasManuallySelectedType(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.modalCard, ThemeShadow.lg]}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <AppText size="md" weight="extrabold" color={M2Colors.text}>
                පාඨයක් තෝරන්න
              </AppText>
              <AppText size="xs" color={M2Colors.textSecondary} style={{ marginTop: 2 }}>
                ලැයිස්තුවෙන් තෝරන්න හෝ අලුතින් ලියන්න
              </AppText>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel="වසන්න"
            >
              <Ionicons name="close" size={20} color={M2Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Section Tabs */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'list' && styles.tabBtnActive]}
              onPress={() => {
                setActiveTab('list');
                setValidationError(null);
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name="list-outline"
                size={15}
                color={activeTab === 'list' ? M2Colors.primary : M2Colors.textSecondary}
              />
              <AppText
                size="xs"
                weight="bold"
                color={activeTab === 'list' ? M2Colors.primary : M2Colors.textSecondary}
              >
                ලැයිස්තුව
              </AppText>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'custom' && styles.tabBtnActive]}
              onPress={() => {
                setActiveTab('custom');
                setValidationError(null);
              }}
              activeOpacity={0.8}
            >
              <Ionicons
                name="create-outline"
                size={15}
                color={activeTab === 'custom' ? M2Colors.primary : M2Colors.textSecondary}
              />
              <AppText
                size="xs"
                weight="bold"
                color={activeTab === 'custom' ? M2Colors.primary : M2Colors.textSecondary}
              >
                අලුතින් ලියමු
              </AppText>
            </TouchableOpacity>
          </View>

          {/* Content Area */}
          {activeTab === 'list' ? (
            <View style={styles.listContainer}>
              {/* Filter Pills */}
              <View style={styles.filterRow}>
                <TouchableOpacity
                  style={[styles.filterPill, filterType === 'all' && styles.filterPillActive]}
                  onPress={() => setFilterType('all')}
                  activeOpacity={0.8}
                >
                  <AppText
                    size="xs"
                    weight={filterType === 'all' ? 'bold' : 'medium'}
                    color={filterType === 'all' ? '#FFFFFF' : M2Colors.textSecondary}
                  >
                    සියල්ල
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterPill, filterType === 'word' && styles.filterPillActive]}
                  onPress={() => setFilterType('word')}
                  activeOpacity={0.8}
                >
                  <AppText
                    size="xs"
                    weight={filterType === 'word' ? 'bold' : 'medium'}
                    color={filterType === 'word' ? '#FFFFFF' : M2Colors.textSecondary}
                  >
                    වචන
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.filterPill, filterType === 'short_sentence' && styles.filterPillActive]}
                  onPress={() => setFilterType('short_sentence')}
                  activeOpacity={0.8}
                >
                  <AppText
                    size="xs"
                    weight={filterType === 'short_sentence' ? 'bold' : 'medium'}
                    color={filterType === 'short_sentence' ? '#FFFFFF' : M2Colors.textSecondary}
                  >
                    කෙටි වාක්‍ය
                  </AppText>
                </TouchableOpacity>
              </View>

              {/* Options List */}
              <ScrollView
                style={styles.optionsScroll}
                showsVerticalScrollIndicator={false}
              >
                {filteredOptions.map((opt) => {
                  const isSelected = selectedText === opt.text;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      style={[
                        styles.optionCard,
                        isSelected && styles.optionCardSelected,
                      ]}
                      onPress={() => handleSelectOption(opt)}
                      activeOpacity={0.7}
                    >
                      <View style={{ flex: 1 }}>
                        <View style={styles.badgeRow}>
                          <AppText
                            size="xs"
                            weight="bold"
                            color={opt.textType === 'word' ? M2Colors.medium : M2Colors.challenge}
                          >
                            {opt.textType === 'word' ? 'වචනය' : 'වාක්‍යය'}
                          </AppText>
                          <AppText size="xs" color={M2Colors.textMuted}>
                            · {opt.gradeLevel} ශ්‍රේණිය
                          </AppText>
                        </View>
                        <AppText
                          size="lg"
                          weight="extrabold"
                          color={M2Colors.text}
                          style={{ marginTop: 4, lineHeight: 30 }}
                        >
                          {opt.text}
                        </AppText>
                      </View>

                      <View
                        style={[
                          styles.radioCircle,
                          isSelected && styles.radioCircleSelected,
                        ]}
                      >
                        {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : (
            <ScrollView style={styles.customContainer} showsVerticalScrollIndicator={false}>
              <AppText size="xs" weight="bold" color={M2Colors.textSecondary}>
                සිංහල වචනයක් හෝ කෙටි වාක්‍යයක් ලියන්න:
              </AppText>

              <TextInput
                style={styles.textInput}
                value={customInput}
                onChangeText={handleCustomInputChange}
                placeholder="උදා: කුරුල්ලා හෝ මම පාසල් යමි"
                placeholderTextColor={M2Colors.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />

              {/* Informational Non-editable Child Profile Grade Label */}
              <View style={styles.gradeInfoCard}>
                <AppText size="xs" weight="bold" color={M2Colors.textSecondary}>
                  ශ්‍රේණිය
                </AppText>
                {profileGrade ? (
                  <View style={styles.gradeInfoBadge}>
                    <AppText size="xs" weight="extrabold" color={M2Colors.primary}>
                      {profileGrade} ශ්‍රේණිය
                    </AppText>
                  </View>
                ) : (
                  <View style={styles.missingGradeBadge}>
                    <AppText size="xs" weight="bold" color={M2Colors.errorText}>
                      ශ්‍රේණිය සකසා නැත
                    </AppText>
                  </View>
                )}
              </View>
              {!profileGrade && (
                <AppText size="xs" color={M2Colors.errorText} style={{ marginTop: 4 }}>
                  කරුණාකර පළමුව පැතිකඩෙහි ශ්‍රේණිය (1-3) තෝරන්න.
                </AppText>
              )}

              {/* Text Type Selector */}
              <View style={styles.selectorSection}>
                <AppText size="xs" weight="bold" color={M2Colors.textSecondary}>
                  වර්ගය
                </AppText>
                <View style={styles.selectorPillRow}>
                  {(
                    [
                      { key: 'word', label: 'වචනය' },
                      { key: 'short sentence', label: 'කෙටි වාක්‍යය' },
                    ] as const
                  ).map((t) => {
                    const isSelected = customTextType === t.key;
                    return (
                      <TouchableOpacity
                        key={`type-${t.key}`}
                        style={[
                          styles.selectorPill,
                          isSelected && styles.selectorPillActive,
                        ]}
                        onPress={() => {
                          setCustomTextType(t.key);
                          setHasManuallySelectedType(true);
                        }}
                        activeOpacity={0.8}
                      >
                        <AppText
                          size="xs"
                          weight={isSelected ? 'extrabold' : 'semibold'}
                          color={isSelected ? '#FFFFFF' : M2Colors.textSecondary}
                        >
                          {t.label}
                        </AppText>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {validationError ? (
                <View style={styles.errorBanner}>
                  <AppText size="xs" weight="bold" color={M2Colors.errorText}>
                    {validationError}
                  </AppText>
                </View>
              ) : null}

              <TouchableOpacity
                style={styles.confirmBtn}
                onPress={handleConfirmCustom}
                activeOpacity={0.85}
              >
                <AppText size="sm" weight="extrabold" color="#FFFFFF">
                  මෙම පාඨය තෝරන්න
                </AppText>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 30, 20, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: ThemeSpacing.md,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: ThemeSpacing.lg,
    width: '100%',
    maxWidth: 520,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: ThemeSpacing.md,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: M2Colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: M2Colors.surfaceMuted,
    borderRadius: 14,
    padding: 4,
    marginBottom: ThemeSpacing.md,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    minHeight: 42,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#FFFFFF',
    ...ThemeShadow.sm,
  },
  listContainer: {
    maxHeight: 380,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: ThemeSpacing.sm + 2,
  },
  filterPill: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: ThemeRadius.full,
    backgroundColor: M2Colors.surfaceMuted,
    minHeight: 36,
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: M2Colors.primary,
  },
  optionsScroll: {
    maxHeight: 320,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: M2Colors.surface,
    borderWidth: 1,
    borderColor: M2Colors.borderSubtle,
    borderRadius: 16,
    padding: ThemeSpacing.md,
    marginBottom: ThemeSpacing.sm,
  },
  optionCardSelected: {
    borderColor: M2Colors.primary,
    borderWidth: 1.5,
    backgroundColor: M2Colors.primarySoft,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  radioCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: M2Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  radioCircleSelected: {
    borderColor: M2Colors.primary,
    backgroundColor: M2Colors.primary,
  },
  customContainer: {
    paddingVertical: ThemeSpacing.sm,
  },
  textInput: {
    backgroundColor: M2Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: M2Colors.border,
    borderRadius: 16,
    padding: ThemeSpacing.md,
    fontSize: 18,
    lineHeight: 28,
    color: M2Colors.text,
    minHeight: 100,
    marginTop: ThemeSpacing.sm,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'normal',
  },
  errorBanner: {
    backgroundColor: M2Colors.warningSoft,
    borderWidth: 1,
    borderColor: M2Colors.warningBorder,
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
  },
  confirmBtn: {
    backgroundColor: M2Colors.primary,
    borderRadius: 16,
    paddingVertical: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: ThemeSpacing.md,
    borderBottomWidth: 3,
    borderBottomColor: M2Colors.primaryDark,
  },
  selectorSection: {
    marginTop: ThemeSpacing.sm + 2,
  },
  selectorPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  selectorPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
    borderRadius: ThemeRadius.full,
    borderWidth: 1,
    borderColor: M2Colors.border,
    backgroundColor: M2Colors.surfaceMuted,
  },
  selectorPillActive: {
    backgroundColor: M2Colors.primary,
    borderColor: M2Colors.primary,
  },
  gradeInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: M2Colors.surfaceMuted,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: ThemeSpacing.sm + 2,
  },
  gradeInfoBadge: {
    backgroundColor: M2Colors.primarySoft,
    borderRadius: ThemeRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  missingGradeBadge: {
    backgroundColor: M2Colors.warningSoft,
    borderRadius: ThemeRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});

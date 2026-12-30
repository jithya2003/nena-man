/**
 * nena-man · frontend/app/(child)/cooldown.tsx
 * Module 4: Pip's Play & Relax Zone — 2027 Soft-Clay Bento + Tactile Glass UI
 * Researcher: Pushpakumara A. S. P. L. T. (IT23177246)
 *
 * Dyslexia-First 2027 Mobile Architecture:
 *   - Warm Oat Cream (#FAF6EE) glare-free surface
 *   - Seamless sky-meadow hero where Pip stands naturally without hard borders
 *   - Cohesive MaterialCommunityIcons squircle controls (no raw OS emojis)
 *   - Zero-truncation Sinhala Bento cards (full words, generous touch targets)
 *   - Clear visual separation: 5 Core Interventions vs 3 Optional Enrichment Games
 *   - Preserves all 5 adaptive behavioral states & custom Sinhala audio clips
 */

import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  Modal,
  Animated,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AppText from '@/components/AppText';
import BottomNav from '@/components/BottomNav';
import PipCharacter from '@/components/pip/PipCharacter';
import PipGameIllustration from '@/components/pip/PipGameIllustrations';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import type { BehavioralState } from '@/api/types';
import {
  PIP_GAMES,
  PipGameMeta,
  PipGameId,
  PipEmotion,
  resolveAdaptiveIntervention,
  normalizeBackendBehaviorPayload,
  DEMO_BEHAVIOR_PRESETS,
} from '@/services/pipInterventionEngine';
import {
  playGentleSound,
  preloadSinhalaVoice,
  speakPipInstruction,
  stopPipSpeech,
} from '@/services/pipAudio';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

const GAME_VECTOR_ICONS: Record<
  PipGameId,
  keyof typeof MaterialCommunityIcons.glyphMap
> = {
  breathing: 'weather-windy',
  bubble: 'chart-bubble',
  star: 'star-four-points',
  garden: 'leaf',
  memory: 'cards-outline',
  puzzle: 'puzzle',
  color: 'palette',
};

function BentoGameCard({
  game,
  width,
  wide = false,
  isRecommended = false,
  reduceMotion = false,
  onPress,
}: {
  game: PipGameMeta;
  width: number;
  wide?: boolean;
  isRecommended?: boolean;
  reduceMotion?: boolean;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: 0.965,
      friction: 7,
      tension: 180,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: 1,
      friction: 6,
      tension: 160,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const artHeight = wide ? 96 : 94;

  return (
    <Animated.View style={{ width, transform: [{ scale }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.bentoCard,
          {
            width,
            backgroundColor: game.cardBg,
            borderColor: isRecommended ? game.accentColor : game.borderColor,
            borderBottomColor: isRecommended
              ? game.accentColor
              : game.borderBottomColor,
            borderWidth: isRecommended ? 3 : 2,
          },
          ThemeShadow.sm,
        ]}
        accessibilityRole="button"
        accessibilityLabel={game.title}
      >
        {/* Top Highlight Glaze */}
        <View style={styles.artContainer}>
          <PipGameIllustration
            gameId={game.id}
            width={width - 4}
            height={artHeight}
            wide={wide}
          />
          {isRecommended && (
            <View
              style={[
                styles.recommendedBadge,
                { backgroundColor: game.accentColor },
              ]}
            >
              <MaterialCommunityIcons name="star-four-points" size={12} color="#FFFFFF" />
              <AppText size="xs" weight="extrabold" color="#FFFFFF">
                ඔයාට හොඳම
              </AppText>
            </View>
          )}
        </View>

        {/* Soft-Clay Pill Footer: Crisp Vector Badge + Unclipped Full Sinhala Title */}
        <View style={[styles.cardFooterPill, ThemeShadow.sm]}>
          <View style={[styles.footerIconBadge, { backgroundColor: game.pillBg }]}>
            <MaterialCommunityIcons
              name={GAME_VECTOR_ICONS[game.id]}
              size={17}
              color="#FFFFFF"
            />
          </View>
          <AppText
            size="sm"
            weight="extrabold"
            color="#1E293B"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.76}
            style={styles.cardTitle}
          >
            {game.title}
          </AppText>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function PipsPlayAndRelaxZone() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{
    state?: string;
    confidence?: string;
    intervention?: string;
    mode?: string;
  }>();

  const { soundFeedback, setSoundFeedback, reduceMotion } = useDyslexiaTheme();
  const [soundEnabled, setSoundEnabled] = useState<boolean>(soundFeedback);

  const incomingDecisionInput = useMemo(() => {
    if (!params.state && !params.intervention && !params.mode) return null;
    const mappedLegacyState =
      params.state ||
      (params.mode === 'calm'
        ? 'Frustrated'
        : params.mode === 'focus'
        ? 'Distracted'
        : undefined);
    return normalizeBackendBehaviorPayload({
      behavioralState: mappedLegacyState as BehavioralState,
      predictionConfidence: params.confidence ? Number(params.confidence) : 0.88,
      recommendedIntervention: params.intervention as any,
    });
  }, [params.state, params.confidence, params.intervention, params.mode]);

  const [demoState, setDemoState] = useState<BehavioralState | null>(null);
  const [demoConfidence, setDemoConfidence] = useState<number>(0.88);
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [introGame, setIntroGame] = useState<PipGameMeta | null>(null);
  const [pipReactionKey, setPipReactionKey] = useState<number>(0);

  useEffect(() => {
    setSoundEnabled(soundFeedback);
  }, [soundFeedback]);

  useEffect(() => {
    preloadSinhalaVoice()
      .then(() => {
        if (soundFeedback && !incomingDecisionInput) {
          speakPipInstruction('ආයුබෝවන්! අපි එකට ක්‍රීඩා කරමු!', true, 'si-LK');
        }
      })
      .catch(() => {});
    return () => {
      stopPipSpeech();
    };
  }, []);

  const activeInput = useMemo(() => {
    if (demoState) {
      return { behavioralState: demoState, confidence: demoConfidence };
    }
    return incomingDecisionInput;
  }, [demoState, demoConfidence, incomingDecisionInput]);

  const adaptiveDecision = useMemo(() => {
    if (!activeInput) return null;
    return resolveAdaptiveIntervention(activeInput);
  }, [activeInput]);

  const launchGame = useCallback(
    (game: PipGameMeta) => {
      playGentleSound('chime', soundEnabled);
      setIntroGame(null);
      if (
        game.id === 'garden' &&
        adaptiveDecision?.shouldIntervene &&
        (adaptiveDecision.behavioralState === 'Overwhelmed' ||
          adaptiveDecision.behavioralState === 'Overloaded')
      ) {
        router.push({
          pathname: game.route as any,
          params: { mode: 'calm', state: adaptiveDecision.behavioralState },
        });
        return;
      }
      router.push(game.route as any);
    },
    [router, soundEnabled, adaptiveDecision]
  );

  const openGameIntro = useCallback(
    (game: PipGameMeta) => {
      playGentleSound('chime', soundEnabled);
      setIntroGame(game);
    },
    [soundEnabled]
  );

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    setSoundFeedback(next);
    if (!next) {
      stopPipSpeech();
    } else {
      playGentleSound('chime', true);
    }
  };

  const handleSelectDemoState = (state: BehavioralState, confidence: number) => {
    playGentleSound('pop', soundEnabled);
    setDemoState((prev) => (prev === state ? null : state));
    setDemoConfidence(confidence);
    setPipReactionKey((k) => k + 1);
  };

  // Symmetrical 2027 Bento Sizing
  const containerMaxWidth = 520;
  const horizontalPad = 14;
  const effectiveWidth = Math.min(width - horizontalPad * 2, containerMaxWidth);
  const cardGap = 12;
  const halfCardWidth = Math.floor((effectiveWidth - cardGap) / 2);

  const coreInterventions = useMemo(
    () => PIP_GAMES.filter((g) => g.category === 'intervention'),
    []
  );
  const optionalEnrichments = useMemo(
    () => PIP_GAMES.filter((g) => g.category === 'optional'),
    []
  );

  const heroSpeech = adaptiveDecision
    ? adaptiveDecision.pipMessage
    : 'ආයුබෝවන්!\nඅපි එකට\nක්‍රීඩා කරමු!';

  const heroEmotion: PipEmotion = adaptiveDecision
    ? adaptiveDecision.pipExpression
    : 'happy';

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Seamless Pastel Sky-to-Meadow Hero */}
        <View style={styles.heroBackdrop}>
          {/* Soft Warm Sun Glow & Layered Hills */}
          <View style={styles.sunGlow} />
          <View style={styles.meadowHillLeft} />
          <View style={styles.meadowHillRight} />

          {/* Clean Top Squircle Vector Controls */}
          <View style={[styles.topCircleRow, { maxWidth: containerMaxWidth }]}>
            <TouchableOpacity
              onPress={() => {
                stopPipSpeech();
                router.push('/(child)/profile');
              }}
              onLongPress={() => setShowDemoModal(true)}
              style={[styles.squircleBtn, { backgroundColor: '#FFFBEB' }, ThemeShadow.sm]}
              activeOpacity={0.8}
              accessibilityLabel="පැතිකඩ"
            >
              <MaterialCommunityIcons name="account-circle" size={24} color="#D97706" />
            </TouchableOpacity>

            <View style={styles.topRightPair}>
              <TouchableOpacity
                onPress={handleToggleSound}
                style={[
                  styles.squircleBtn,
                  { backgroundColor: soundEnabled ? '#EDE9FE' : '#F1F5F9' },
                  ThemeShadow.sm,
                ]}
                activeOpacity={0.8}
                accessibilityLabel={soundEnabled ? 'ශබ්දය නිහඬ කරන්න' : 'ශබ්දය දමන්න'}
              >
                <MaterialCommunityIcons
                  name={soundEnabled ? 'volume-high' : 'volume-off'}
                  size={22}
                  color={soundEnabled ? '#7C3AED' : '#64748B'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  stopPipSpeech();
                  router.push('/(child)/home');
                }}
                style={[styles.squircleBtn, { backgroundColor: '#DCFCE7' }, ThemeShadow.sm]}
                activeOpacity={0.8}
                accessibilityLabel="මුල් පිටුව"
              >
                <MaterialCommunityIcons name="home-variant" size={22} color="#16A34A" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Pip Standing Naturally on Meadow (No Hard Circle Border!) + Frosted Speech Cloud */}
          <View style={[styles.heroPipRow, { maxWidth: containerMaxWidth }]}>
            <PipCharacter
              emotion={heroEmotion}
              size={148}
              speechLayout="none"
              soundEnabled={soundEnabled}
              showAura="none"
              reactionKey={pipReactionKey}
              onPress={() => {
                setPipReactionKey((k) => k + 1);
                speakPipInstruction('ආයුබෝවන්! අපි එකට ක්‍රීඩා කරමු!', soundEnabled, 'si-LK');
              }}
            />

            <TouchableOpacity
              onPress={() =>
                speakPipInstruction(heroSpeech.replace(/\n/g, ' '), soundEnabled, 'si-LK')
              }
              activeOpacity={0.9}
              style={[styles.heroSpeechCloud, ThemeShadow.sm]}
            >
              <AppText
                size="md"
                weight="extrabold"
                color="#1E293B"
                align="center"
                style={styles.heroBubbleText}
              >
                {heroSpeech}
              </AppText>
            </TouchableOpacity>
          </View>
        </View>

        {/* Warm Oat Cream Rounded Sheet (Glare-Free for Dyslexia) */}
        <View style={styles.creamSheet}>
          <View style={[styles.sheetInner, { maxWidth: containerMaxWidth }]}>
            {/* Adaptive Behavioral-State Card (Shown when a state is active) */}
            {adaptiveDecision && (
              <View
                style={[
                  styles.adaptiveBanner,
                  {
                    backgroundColor: adaptiveDecision.shouldIntervene
                      ? adaptiveDecision.selectedGame?.cardBg || '#EFF6FF'
                      : '#ECFDF5',
                    borderColor: adaptiveDecision.shouldIntervene
                      ? adaptiveDecision.selectedGame?.borderColor || '#BFDBFE'
                      : '#A7F3D0',
                  },
                  ThemeShadow.sm,
                ]}
              >
                <View style={styles.adaptiveTop}>
                  <View style={styles.stateChip}>
                    <AppText size="xs" weight="extrabold" color="#1E293B">
                      {adaptiveDecision.stateLabelSi}
                    </AppText>
                  </View>
                  <AppText size="md" weight="extrabold" color="#0F172A" style={{ flex: 1 }}>
                    {adaptiveDecision.pipMessage}
                  </AppText>
                </View>

                <View style={styles.adaptiveBtnRow}>
                  {adaptiveDecision.shouldIntervene && adaptiveDecision.selectedGame ? (
                    <>
                      <TouchableOpacity
                        style={[
                          styles.adaptiveGoBtn,
                          {
                            backgroundColor: adaptiveDecision.selectedGame.accentColor,
                            borderBottomColor:
                              adaptiveDecision.selectedGame.borderBottomColor,
                          },
                        ]}
                        onPress={() => openGameIntro(adaptiveDecision.selectedGame!)}
                        activeOpacity={0.86}
                      >
                        <AppText size="sm" weight="extrabold" color="#FFFFFF">
                          {adaptiveDecision.selectedGame.title} ▶
                        </AppText>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.adaptiveSkipBtn}
                        onPress={() => {
                          setDemoState(null);
                          router.push('/(child)/reading');
                        }}
                        activeOpacity={0.8}
                      >
                        <AppText size="xs" weight="bold" color="#475569">
                          පසුව
                        </AppText>
                      </TouchableOpacity>
                    </>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.adaptiveGoBtn,
                        { backgroundColor: '#0B7A44', borderBottomColor: '#065F46' },
                      ]}
                      onPress={() => router.push('/(child)/reading')}
                      activeOpacity={0.86}
                    >
                      <AppText size="sm" weight="extrabold" color="#FFFFFF">
                        දිගටම කියවමු 📚
                      </AppText>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            )}

            {/* Group 1: Calm & Focus Interventions (2 + 2 + 1 Wide Bento) */}
            <View style={styles.sectionHeaderRow}>
              <View style={[styles.sectionPill, { backgroundColor: '#DCFCE7' }]}>
                <MaterialCommunityIcons name="sprout" size={16} color="#15803D" />
                <AppText size="xs" weight="extrabold" color="#166534">
                  සන්සුන් වෙමු
                </AppText>
              </View>
            </View>

            <View style={[styles.grid, { gap: cardGap }]}>
              {coreInterventions.slice(0, 4).map((game) => (
                <BentoGameCard
                  key={game.id}
                  game={game}
                  width={halfCardWidth}
                  isRecommended={adaptiveDecision?.selectedGame?.id === game.id}
                  reduceMotion={reduceMotion}
                  onPress={() => openGameIntro(game)}
                />
              ))}

              {coreInterventions[4] && (
                <BentoGameCard
                  key={coreInterventions[4].id}
                  game={coreInterventions[4]}
                  width={effectiveWidth}
                  wide
                  isRecommended={
                    adaptiveDecision?.selectedGame?.id === coreInterventions[4].id
                  }
                  reduceMotion={reduceMotion}
                  onPress={() => openGameIntro(coreInterventions[4])}
                />
              )}
            </View>

            {/* Group 2: Optional Play & Creative Enrichment (2 + 1 Wide Bento) */}
            <View style={[styles.sectionHeaderRow, { marginTop: 4 }]}>
              <View style={[styles.sectionPill, { backgroundColor: '#FEF3C7' }]}>
                <MaterialCommunityIcons name="star-four-points" size={15} color="#B45309" />
                <AppText size="xs" weight="extrabold" color="#92400E">
                  විනෝද ක්‍රීඩා
                </AppText>
              </View>
            </View>

            <View style={[styles.grid, { gap: cardGap }]}>
              {optionalEnrichments.slice(0, 2).map((game) => (
                <BentoGameCard
                  key={game.id}
                  game={game}
                  width={halfCardWidth}
                  isRecommended={adaptiveDecision?.selectedGame?.id === game.id}
                  reduceMotion={reduceMotion}
                  onPress={() => openGameIntro(game)}
                />
              ))}

              {optionalEnrichments[2] && (
                <BentoGameCard
                  key={optionalEnrichments[2].id}
                  game={optionalEnrichments[2]}
                  width={effectiveWidth}
                  wide
                  isRecommended={
                    adaptiveDecision?.selectedGame?.id === optionalEnrichments[2].id
                  }
                  reduceMotion={reduceMotion}
                  onPress={() => openGameIntro(optionalEnrichments[2])}
                />
              )}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Activity Intro Modal */}
      <Modal
        visible={Boolean(introGame)}
        transparent
        animationType="fade"
        onRequestClose={() => setIntroGame(null)}
      >
        <View style={styles.modalBackdrop}>
          {introGame && (
            <View
              style={[
                styles.introCard,
                { borderColor: introGame.borderColor },
                ThemeShadow.lg,
              ]}
            >
              <View style={styles.introHeaderWrap}>
                <View
                  style={[styles.introIconPill, { backgroundColor: introGame.cardBg }]}
                >
                  <MaterialCommunityIcons
                    name={GAME_VECTOR_ICONS[introGame.id]}
                    size={19}
                    color={introGame.accentColor}
                  />
                  <AppText
                    size="md"
                    weight="extrabold"
                    color={introGame.accentColor}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {introGame.title}
                  </AppText>
                </View>

                <View style={styles.introDurationChip}>
                  <MaterialCommunityIcons name="clock-outline" size={14} color="#64748B" />
                  <AppText size="xs" weight="bold" color="#64748B" numberOfLines={1}>
                    {introGame.durationLabelSi}
                  </AppText>
                </View>
              </View>

              <PipCharacter
                emotion={introGame.pipMood}
                pose={
                  introGame.id === 'breathing'
                    ? 'meditating'
                    : introGame.id === 'star'
                    ? 'searching'
                    : 'standing'
                }
                size={136}
                speech={introGame.pipIntro}
                speechLayout="bottom"
                soundEnabled={soundEnabled}
                showAura="soft"
                reactionKey={introGame.id}
              />

              <View style={styles.introBtns}>
                <TouchableOpacity
                  style={styles.introBackBtn}
                  onPress={() => {
                    stopPipSpeech();
                    setIntroGame(null);
                  }}
                  activeOpacity={0.8}
                >
                  <AppText size="sm" weight="bold" color="#475569">
                    පසුව
                  </AppText>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.introPlayBtn,
                    {
                      backgroundColor: introGame.accentColor,
                      borderBottomColor: introGame.borderBottomColor,
                    },
                  ]}
                  onPress={() => launchGame(introGame)}
                  activeOpacity={0.86}
                >
                  <AppText size="md" weight="extrabold" color="#FFFFFF">
                    අරඹමු ▶
                  </AppText>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </Modal>

      {/* Hidden Research/Viva Demo Simulator Modal (Kept off child's main grid) */}
      <Modal
        visible={showDemoModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDemoModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.demoModalCard, ThemeShadow.lg]}>
            <View style={styles.demoModalHeader}>
              <AppText size="md" weight="extrabold" color="#1E293B">
                මනෝභාව පරීක්ෂාව (Demo)
              </AppText>
              <TouchableOpacity
                onPress={() => setShowDemoModal(false)}
                style={styles.closeDemoBtn}
              >
                <MaterialCommunityIcons name="close" size={20} color="#475569" />
              </TouchableOpacity>
            </View>

            <View style={styles.demoPanel}>
              {DEMO_BEHAVIOR_PRESETS.map((preset) => {
                const active = demoState === preset.state;
                return (
                  <TouchableOpacity
                    key={preset.state}
                    style={[
                      styles.demoChip,
                      active && {
                        backgroundColor: preset.pillColor,
                        borderColor: preset.pillColor,
                      },
                    ]}
                    onPress={() => {
                      handleSelectDemoState(preset.state, preset.confidence);
                      setShowDemoModal(false);
                    }}
                    activeOpacity={0.82}
                  >
                    <AppText
                      size="sm"
                      weight="bold"
                      color={active ? '#FFFFFF' : '#334155'}
                    >
                      {preset.emoji} {preset.labelSi} ({preset.state})
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>

            {demoState && (
              <TouchableOpacity
                style={styles.clearDemoBtn}
                onPress={() => {
                  setDemoState(null);
                  setShowDemoModal(false);
                }}
              >
                <AppText size="xs" weight="extrabold" color="#DC2626">
                  Demo ඉවත් කරන්න
                </AppText>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      <BottomNav role="child" activeTab="games" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF6EE',
    ...(Platform.OS === 'web' ? { minHeight: '100vh' as any, height: '100vh' as any } : {}),
  },
  scroll: {
    paddingBottom: 96,
  },
  heroBackdrop: {
    backgroundColor: '#DFF0FF',
    paddingTop: 10,
    paddingBottom: 28,
    paddingHorizontal: 14,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  sunGlow: {
    position: 'absolute',
    top: -28,
    left: '25%',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#FEF9C3',
    opacity: 0.48,
  },
  meadowHillLeft: {
    position: 'absolute',
    bottom: -38,
    left: -40,
    width: 260,
    height: 98,
    borderRadius: 130,
    backgroundColor: '#C9F5D8',
  },
  meadowHillRight: {
    position: 'absolute',
    bottom: -44,
    right: -40,
    width: 260,
    height: 98,
    borderRadius: 130,
    backgroundColor: '#A7EDC0',
  },
  topCircleRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    zIndex: 4,
  },
  topLeftPair: {
    flexDirection: 'row',
    gap: 8,
  },
  topRightPair: {
    flexDirection: 'row',
    gap: 8,
  },
  squircleBtn: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPipRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 3,
  },
  heroSpeechCloud: {
    flex: 1,
    maxWidth: 206,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#E0F2FE',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  heroBubbleText: {
    lineHeight: 24,
  },
  creamSheet: {
    marginTop: -18,
    backgroundColor: '#FAF6EE',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  sheetInner: {
    width: '100%',
    gap: 12,
  },
  adaptiveBanner: {
    borderRadius: 24,
    borderWidth: 2,
    padding: 14,
    gap: 10,
  },
  adaptiveTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stateChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  adaptiveBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  adaptiveGoBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderBottomWidth: 3,
  },
  adaptiveSkipBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  bentoCard: {
    borderRadius: 26,
    borderBottomWidth: 5,
    overflow: 'hidden',
    paddingBottom: 7,
  },
  artContainer: {
    width: '100%',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  recommendedBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  cardFooterPill: {
    marginTop: -12,
    marginHorizontal: 7,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 8,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  footerIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  cardTitle: {
    flex: 1,
    fontSize: 13.5,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  introCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FAF6EE',
    borderRadius: 30,
    borderWidth: 2.5,
    padding: 20,
    alignItems: 'center',
    gap: 14,
  },
  introHeaderWrap: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  introIconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  introDurationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F1F5F9',
  },
  introBtns: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  introBackBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 18,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  introPlayBtn: {
    flex: 1.6,
    paddingVertical: 13,
    borderRadius: 18,
    borderBottomWidth: 4,
    alignItems: 'center',
  },
  demoModalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FAF6EE',
    borderRadius: 26,
    padding: 18,
    gap: 14,
  },
  demoModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeDemoBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  demoPanel: {
    gap: 8,
  },
  demoChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  clearDemoBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
});

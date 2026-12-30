/**
 * nena-man · frontend/app/(child)/game-memory.tsx
 * Module 4 · Game 6: මතක තරගය (Memory Match)
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import AppText from '@/components/AppText';
import PipGameShell from '@/components/pip/PipGameShell';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { PIP_GAMES_BY_ID, type PipEmotion } from '@/services/pipInterventionEngine';
import { playGentleSound } from '@/services/pipAudio';

interface MemoryCard {
  id: number;
  pairId: number;
  emoji: string;
  label: string;
  bg: string;
  isFlipped: boolean;
  isMatched: boolean;
}

const MEMORY_SYMBOLS = [
  { emoji: '🍎', label: 'ඇපල්', bg: '#FEE2E2' },
  { emoji: '🐘', label: 'අලියා', bg: '#DBEAFE' },
  { emoji: '🌸', label: 'මල', bg: '#FCE7F3' },
  { emoji: '⭐', label: 'තරුව', bg: '#FEF3C7' },
  { emoji: '🦋', label: 'සමනලයා', bg: '#E0E7FF' },
  { emoji: '🍌', label: 'කෙසෙල්', bg: '#FEF9C3' },
];

type DifficultyLevel = 2 | 3 | 4;

const DIFFICULTY_OPTIONS: Array<{ pairs: DifficultyLevel; label: string }> = [
  { pairs: 2, label: 'පහසු (2)' },
  { pairs: 3, label: 'මධ්‍යම (3)' },
  { pairs: 4, label: 'අභියෝග (4)' },
];

function createDeck(pairCount: DifficultyLevel): MemoryCard[] {
  const chosen = MEMORY_SYMBOLS.slice(0, pairCount);
  const deck: MemoryCard[] = [];
  let id = 1;

  chosen.forEach((item, pairId) => {
    deck.push({
      id: id++,
      pairId,
      emoji: item.emoji,
      label: item.label,
      bg: item.bg,
      isFlipped: false,
      isMatched: false,
    });
    deck.push({
      id: id++,
      pairId,
      emoji: item.emoji,
      label: item.label,
      bg: item.bg,
      isFlipped: false,
      isMatched: false,
    });
  });

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export default function MemoryMatchScreen() {
  const { soundFeedback } = useDyslexiaTheme();
  const [soundEnabled, setSoundEnabled] = useState(soundFeedback);
  const [pairCount, setPairCount] = useState<DifficultyLevel>(3);
  const [cards, setCards] = useState<MemoryCard[]>(() => createDeck(3));
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [pipMood, setPipMood] = useState<PipEmotion>('happy');
  const [pipSpeech, setPipSpeech] = useState('ගැළපෙන යුගල සොයමු!');
  const [reactionKey, setReactionKey] = useState(0);

  const isCompleted = matchedPairs === pairCount;

  const resetWithPairs = useCallback(
    (newPairs: DifficultyLevel) => {
      playGentleSound('chime', soundEnabled);
      setPairCount(newPairs);
      setCards(createDeck(newPairs));
      setFlippedIndices([]);
      setMatchedPairs(0);
      setIsChecking(false);
      setPipMood('happy');
      setPipSpeech('ගැළපෙන යුගල සොයමු!');
      setReactionKey((k) => k + 1);
    },
    [soundEnabled]
  );

  const handleCardPress = (index: number) => {
    if (isChecking || isCompleted) return;
    const target = cards[index];
    if (target.isFlipped || target.isMatched) return;

    playGentleSound('pop', soundEnabled);
    const updated = cards.map((c, idx) =>
      idx === index ? { ...c, isFlipped: true } : c
    );
    setCards(updated);

    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setIsChecking(true);
      const [firstIdx, secondIdx] = nextFlipped;
      const firstCard = updated[firstIdx];
      const secondCard = updated[secondIdx];

      if (firstCard.pairId === secondCard.pairId) {
        setTimeout(() => {
          const nextMatches = matchedPairs + 1;
          setCards((prev) =>
            prev.map((c, idx) =>
              idx === firstIdx || idx === secondIdx ? { ...c, isMatched: true } : c
            )
          );
          setMatchedPairs(nextMatches);
          setFlippedIndices([]);
          setIsChecking(false);
          setReactionKey((k) => k + 1);

          if (nextMatches >= pairCount) {
            playGentleSound('success', soundEnabled);
            setPipMood('celebrating');
            setPipSpeech('විශිෂ්ටයි! ඔක්කොම හරි!');
          } else {
            playGentleSound('star', soundEnabled);
            setPipMood('excited');
            const msg = `නියමයි! ${firstCard.label} යුගල!`;
            setPipSpeech(msg);
          }
        }, 380);
      } else {
        playGentleSound('chime', soundEnabled);
        setPipMood('encouraging');
        setPipSpeech('කමක් නෑ! එකට බලමු.');
        setReactionKey((k) => k + 1);

        setTimeout(() => {
          setCards((prev) =>
            prev.map((c, idx) =>
              idx === firstIdx || idx === secondIdx ? { ...c, isFlipped: false } : c
            )
          );
          setFlippedIndices([]);
          setIsChecking(false);
        }, 900);
      }
    }
  };

  const columns = pairCount === 2 ? 2 : pairCount === 3 ? 3 : 4;

  return (
    <PipGameShell
      title="මතක තරගය"
      accentColor="#D97706"
      borderBottomColor="#B45309"
      backgroundColor="#FFFBEB"
      pipExpression={pipMood}
      pipMessage={pipSpeech}
      pipReactionKey={reactionKey}
      progressLabel={`🃏 ${matchedPairs} / ${pairCount}`}
      soundEnabled={soundEnabled}
      sessionDurationSec={PIP_GAMES_BY_ID.memory.recommendedDurationSec}
      durationLabelSi={PIP_GAMES_BY_ID.memory.durationLabelSi}
      onToggleSound={() => setSoundEnabled((s) => !s)}
      onReset={() => resetWithPairs(pairCount)}
      readyButtonLabel="මම සූදානම් ✨"
    >
      <View style={styles.diffRow}>
        {DIFFICULTY_OPTIONS.map((opt) => {
          const active = opt.pairs === pairCount;
          return (
            <TouchableOpacity
              key={opt.pairs}
              style={[styles.diffPill, active && styles.diffPillActive]}
              onPress={() => resetWithPairs(opt.pairs)}
              activeOpacity={0.8}
            >
              <AppText
                size="xs"
                weight="extrabold"
                color={active ? '#FFFFFF' : '#92400E'}
              >
                {opt.label}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.boardCard, ThemeShadow.sm]}>
        <View style={styles.grid}>
          {cards.map((card, idx) => {
            const revealed = card.isFlipped || card.isMatched;
            const widthPercent = columns === 2 ? '46%' : columns === 3 ? '30.5%' : '22.5%';

            return (
              <TouchableOpacity
                key={card.id}
                onPress={() => handleCardPress(idx)}
                disabled={revealed || isChecking}
                activeOpacity={0.85}
                style={[
                  styles.memoryCard,
                  { width: widthPercent as any },
                  revealed
                    ? {
                        backgroundColor: card.bg,
                        borderColor: card.isMatched ? '#10B981' : '#F59E0B',
                      }
                    : styles.cardBack,
                  ThemeShadow.sm,
                ]}
                accessibilityRole="button"
                accessibilityLabel={revealed ? card.label : 'කාඩ්පත'}
              >
                {revealed ? (
                  <>
                    <AppText size="display" style={{ fontSize: 36 }}>
                      {card.emoji}
                    </AppText>
                    <AppText size="xs" weight="extrabold" color="#334155">
                      {card.label}
                    </AppText>
                  </>
                ) : (
                  <View style={styles.cardStarBadge}>
                    <AppText size="xl">⭐</AppText>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {isCompleted && (
          <View style={styles.completeBox}>
            <AppText size="md" weight="extrabold" color="#047857" align="center">
              🎉 විශිෂ්ටයි!
            </AppText>
            <View style={styles.completeActions}>
              <TouchableOpacity
                style={styles.playAgainBtn}
                onPress={() => resetWithPairs(pairCount)}
                activeOpacity={0.85}
              >
                <AppText size="xs" weight="extrabold" color="#FFFFFF">
                  🔄 නැවතත්
                </AppText>
              </TouchableOpacity>
              {pairCount < 4 && (
                <TouchableOpacity
                  style={styles.nextLevelBtn}
                  onPress={() => resetWithPairs((pairCount + 1) as DifficultyLevel)}
                  activeOpacity={0.85}
                >
                  <AppText size="xs" weight="extrabold" color="#92400E">
                    ✨ ඊළඟ මට්ටම
                  </AppText>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}
      </View>
    </PipGameShell>
  );
}

const styles = StyleSheet.create({
  diffRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  diffPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  diffPillActive: {
    backgroundColor: '#D97706',
    borderColor: '#B45309',
  },
  boardCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#FDE68A',
    padding: 16,
    gap: 16,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  memoryCard: {
    aspectRatio: 0.9,
    minHeight: 96,
    borderRadius: 20,
    borderWidth: 2.5,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: 6,
  },
  cardBack: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  cardStarBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeBox: {
    backgroundColor: '#ECFDF5',
    borderRadius: 20,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    gap: 10,
  },
  completeActions: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  playAgainBtn: {
    backgroundColor: '#D97706',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
  },
  nextLevelBtn: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#F59E0B',
  },
});

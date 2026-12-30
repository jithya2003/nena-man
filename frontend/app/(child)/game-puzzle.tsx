/**
 * nena-man · frontend/app/(child)/game-puzzle.tsx
 * Module 4 · Game 7: පින්තූර සකසමු (Pip's Picture Puzzle)
 */

import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  PanResponder,
  Animated,
  LayoutChangeEvent,
  useWindowDimensions,
} from 'react-native';
import AppText from '@/components/AppText';
import PipGameShell from '@/components/pip/PipGameShell';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { PIP_GAMES_BY_ID, type PipEmotion } from '@/services/pipInterventionEngine';
import { playGentleSound } from '@/services/pipAudio';

interface PuzzlePieceDef {
  id: string;
  slotIndex: number;
  emoji: string;
  label: string;
  bg: string;
}

interface PuzzleTheme {
  id: string;
  title: string;
  cols: 2 | 3;
  pieces: PuzzlePieceDef[];
}

const PUZZLE_THEMES: PuzzleTheme[] = [
  {
    id: 'bunny-meadow',
    title: 'සාවා 🐰',
    cols: 2,
    pieces: [
      { id: 'bm-0', slotIndex: 0, emoji: '☀️', label: 'හිරු', bg: '#FEF9C3' },
      { id: 'bm-1', slotIndex: 1, emoji: '☁️', label: 'වලාකුළ', bg: '#E0F2FE' },
      { id: 'bm-2', slotIndex: 2, emoji: '🐰', label: 'සාවා', bg: '#FCE7F3' },
      { id: 'bm-3', slotIndex: 3, emoji: '🌷', label: 'මල', bg: '#DCFCE7' },
    ],
  },
  {
    id: 'ocean-friends',
    title: 'මුහුද 🐳',
    cols: 2,
    pieces: [
      { id: 'of-0', slotIndex: 0, emoji: '⛵', label: 'බෝට්ටුව', bg: '#E0F2FE' },
      { id: 'of-1', slotIndex: 1, emoji: '🌈', label: 'දේදුන්න', bg: '#FEF3C7' },
      { id: 'of-2', slotIndex: 2, emoji: '🐳', label: 'තල්මසා', bg: '#DBEAFE' },
      { id: 'of-3', slotIndex: 3, emoji: '🐠', label: 'මාළුවා', bg: '#CCFBF1' },
    ],
  },
  {
    id: 'forest-picnic',
    title: 'වනය 🦊',
    cols: 3,
    pieces: [
      { id: 'fp-0', slotIndex: 0, emoji: '🌲', label: 'ගස', bg: '#DCFCE7' },
      { id: 'fp-1', slotIndex: 1, emoji: '🦋', label: 'සමනලයා', bg: '#FCE7F3' },
      { id: 'fp-2', slotIndex: 2, emoji: '🌞', label: 'ඉර', bg: '#FEF9C3' },
      { id: 'fp-3', slotIndex: 3, emoji: '🦊', label: 'පිප්', bg: '#FFEDD5' },
      { id: 'fp-4', slotIndex: 4, emoji: '🧺', label: 'කූඩය', bg: '#FEF3C7' },
      { id: 'fp-5', slotIndex: 5, emoji: '🍓', label: 'පලතුරු', bg: '#FFE4E6' },
    ],
  },
];

function DraggableTrayPiece({
  piece,
  isSelected,
  isHinted,
  compact,
  onTapSelect,
  onDropAttempt,
}: {
  piece: PuzzlePieceDef;
  isSelected: boolean;
  isHinted: boolean;
  compact: boolean;
  onTapSelect: () => void;
  onDropAttempt: (pageX: number, pageY: number) => void;
}) {
  const pan = useRef(new Animated.ValueXY()).current;
  const [isDragging, setIsDragging] = useState(false);

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 6 || Math.abs(gs.dy) > 6,
        onPanResponderGrant: () => {
          setIsDragging(true);
        },
        onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
          useNativeDriver: false,
        }),
        onPanResponderRelease: (evt) => {
          setIsDragging(false);
          onDropAttempt(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
        },
        onPanResponderTerminate: () => {
          setIsDragging(false);
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: false,
          }).start();
        },
      }),
    [onDropAttempt, pan]
  );

  return (
    <Animated.View
      {...responder.panHandlers}
      style={[
        styles.trayPieceWrap,
        isDragging && styles.trayPieceDragging,
        { transform: [{ translateX: pan.x }, { translateY: pan.y }] },
      ]}
    >
      <TouchableOpacity
        onPress={onTapSelect}
        activeOpacity={0.85}
        style={[
          styles.trayPiece,
          compact && styles.trayPieceCompact,
          { backgroundColor: piece.bg },
          isSelected && styles.trayPieceSelected,
          isHinted && styles.trayPieceHinted,
          ThemeShadow.sm,
        ]}
      >
        <AppText size="xxl">{piece.emoji}</AppText>
        <AppText size="xs" weight="extrabold" color="#334155" numberOfLines={1}>
          {piece.label}
        </AppText>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function PipsPuzzleScreen() {
  const { width } = useWindowDimensions();
  const isCompactPhone = width < 420;
  const { soundFeedback } = useDyslexiaTheme();
  const [soundEnabled, setSoundEnabled] = useState(soundFeedback);
  const [themeIndex, setThemeIndex] = useState(0);
  const [placedSlots, setPlacedSlots] = useState<number[]>([]);
  const [selectedPieceSlot, setSelectedPieceSlot] = useState<number | null>(null);
  const [hintSlot, setHintSlot] = useState<number | null>(null);
  const [pipMood, setPipMood] = useState<PipEmotion>('encouraging');
  const [pipSpeech, setPipSpeech] = useState('ගැළපෙන රූපය තෝරන්න!');
  const [reactionKey, setReactionKey] = useState(0);

  const slotRefs = useRef<Record<number, { x: number; y: number; w: number; h: number }>>({});
  const boardRef = useRef<View | null>(null);

  const currentTheme = PUZZLE_THEMES[themeIndex];
  const shuffledTray = useMemo(() => {
    return [...currentTheme.pieces].sort((a, b) => a.id.localeCompare(b.id) * -1);
  }, [currentTheme]);

  const remainingPieces = shuffledTray.filter(
    (p) => !placedSlots.includes(p.slotIndex)
  );
  const isCompleted = placedSlots.length === currentTheme.pieces.length;

  const selectTheme = (idx: number) => {
    playGentleSound('chime', soundEnabled);
    setThemeIndex(idx);
    setPlacedSlots([]);
    setSelectedPieceSlot(null);
    setHintSlot(null);
    setPipMood('encouraging');
    setPipSpeech('ගැළපෙන රූපය තෝරන්න!');
    setReactionKey((k) => k + 1);
  };

  const placePiece = (pieceSlot: number, targetSlot: number) => {
    if (pieceSlot === targetSlot) {
      const nextPlaced = [...placedSlots, targetSlot];
      setPlacedSlots(nextPlaced);
      setSelectedPieceSlot(null);
      setHintSlot(null);
      setReactionKey((k) => k + 1);

      if (nextPlaced.length >= currentTheme.pieces.length) {
        playGentleSound('success', soundEnabled);
        setPipMood('celebrating');
        setPipSpeech('විශිෂ්ටයි! හරිම ලස්සනයි!');
      } else {
        playGentleSound('star', soundEnabled);
        setPipMood('happy');
        setPipSpeech('නියමයි! හරියටම ගැළපුණා!');
      }
    } else {
      playGentleSound('chime', soundEnabled);
      setPipMood('encouraging');
      setPipSpeech('කමක් නෑ! එකට බලමු.');
      setReactionKey((k) => k + 1);
    }
  };

  const handleDropFromDrag = (pieceSlot: number, pageX: number, pageY: number) => {
    if (boardRef.current && boardRef.current.measureInWindow) {
      boardRef.current.measureInWindow((bx, by) => {
        const relX = pageX - bx;
        const relY = pageY - by;

        for (const [slotStr, rect] of Object.entries(slotRefs.current)) {
          const sIdx = Number(slotStr);
          if (
            relX >= rect.x - 12 &&
            relX <= rect.x + rect.w + 12 &&
            relY >= rect.y - 12 &&
            relY <= rect.y + rect.h + 12
          ) {
            placePiece(pieceSlot, sIdx);
            return;
          }
        }
      });
    }
  };

  const handleHint = () => {
    const nextMissing = currentTheme.pieces.find(
      (p) => !placedSlots.includes(p.slotIndex)
    );
    if (!nextMissing) return;
    playGentleSound('chime', soundEnabled);
    setHintSlot(nextMissing.slotIndex);
    setSelectedPieceSlot(nextMissing.slotIndex);
    setPipMood('thinking');
    const hintText = `${nextMissing.label} කොටුව බලන්න!`;
    setPipSpeech(`${nextMissing.emoji} ${hintText}`);
    setReactionKey((k) => k + 1);
  };

  const measureSlot = (slotIdx: number, e: LayoutChangeEvent) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    slotRefs.current[slotIdx] = { x, y, w: width, h: height };
  };

  return (
    <PipGameShell
      title="පින්තූර සකසමු"
      accentColor="#2563EB"
      borderBottomColor="#1D4ED8"
      backgroundColor="#EFF6FF"
      pipExpression={pipMood}
      pipMessage={pipSpeech}
      pipReactionKey={reactionKey}
      progressLabel={`🧩 ${placedSlots.length} / ${currentTheme.pieces.length}`}
      soundEnabled={soundEnabled}
      sessionDurationSec={PIP_GAMES_BY_ID.puzzle.recommendedDurationSec}
      durationLabelSi={PIP_GAMES_BY_ID.puzzle.durationLabelSi}
      onToggleSound={() => setSoundEnabled((s) => !s)}
      onReset={() => selectTheme(themeIndex)}
      readyButtonLabel="මම සූදානම් ✨"
    >
      <View style={styles.controlsRow}>
        <View style={styles.themePills}>
          {PUZZLE_THEMES.map((th, idx) => {
            const active = idx === themeIndex;
            return (
              <TouchableOpacity
                key={th.id}
                onPress={() => selectTheme(idx)}
                style={[styles.themePill, active && styles.themePillActive]}
                activeOpacity={0.8}
              >
                <AppText
                  size="xs"
                  weight="extrabold"
                  color={active ? '#FFFFFF' : '#1E40AF'}
                >
                  {th.title}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.hintBtn} onPress={handleHint} activeOpacity={0.8}>
          <AppText size="xs" weight="extrabold" color="#1D4ED8">
            💡 ඉඟිය
          </AppText>
        </TouchableOpacity>
      </View>

      <View ref={boardRef} style={[styles.boardCard, ThemeShadow.sm]}>
        <View style={styles.boardGrid}>
          {currentTheme.pieces.map((piece) => {
            const isPlaced = placedSlots.includes(piece.slotIndex);
            const isHinted = hintSlot === piece.slotIndex;
            const slotWidth = currentTheme.cols === 2 ? '47%' : '30.5%';

            return (
              <TouchableOpacity
                key={piece.id}
                onLayout={(e) => measureSlot(piece.slotIndex, e)}
                onPress={() => {
                  if (isPlaced) return;
                  if (selectedPieceSlot !== null) {
                    placePiece(selectedPieceSlot, piece.slotIndex);
                  } else {
                    setPipMood('thinking');
                    setPipSpeech(`${piece.emoji} ${piece.label} තෝරන්න!`);
                  }
                }}
                activeOpacity={0.85}
                style={[
                  styles.puzzleSlot,
                  isCompactPhone && styles.puzzleSlotCompact,
                  { width: slotWidth as any },
                  isPlaced
                    ? { backgroundColor: piece.bg, borderColor: '#10B981', borderStyle: 'solid' }
                    : isHinted
                    ? styles.slotHinted
                    : styles.slotEmpty,
                ]}
              >
                {isPlaced ? (
                  <>
                    <AppText size="display" style={{ fontSize: 38 }}>
                      {piece.emoji}
                    </AppText>
                    <AppText size="xs" weight="extrabold" color="#065F46">
                      {piece.label} ✓
                    </AppText>
                  </>
                ) : (
                  <>
                    <AppText size="xxl" style={{ opacity: 0.28 }}>
                      {piece.emoji}
                    </AppText>
                    <AppText size="xs" color="#64748B" align="center">
                      {piece.label}
                    </AppText>
                  </>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {!isCompleted ? (
        <View style={[styles.trayCard, ThemeShadow.sm]}>
          <View style={styles.trayGrid}>
            {remainingPieces.map((piece) => (
              <DraggableTrayPiece
                key={piece.id}
                piece={piece}
                isSelected={selectedPieceSlot === piece.slotIndex}
                isHinted={hintSlot === piece.slotIndex}
                compact={isCompactPhone}
                onTapSelect={() => {
                  playGentleSound('pop', soundEnabled);
                  setSelectedPieceSlot(piece.slotIndex);
                  setPipMood('happy');
                  setPipSpeech(`${piece.emoji} ගැළපෙන කොටුව තෝරන්න!`);
                }}
                onDropAttempt={(px, py) => handleDropFromDrag(piece.slotIndex, px, py)}
              />
            ))}
          </View>
        </View>
      ) : (
        <View style={[styles.completeBanner, ThemeShadow.sm]}>
          <AppText size="md" weight="extrabold" color="#047857" align="center">
            🎉 හරිම ලස්සනයි!
          </AppText>
          <View style={styles.completeBtns}>
            <TouchableOpacity
              style={styles.replayBtn}
              onPress={() => selectTheme(themeIndex)}
              activeOpacity={0.85}
            >
              <AppText size="xs" weight="extrabold" color="#FFFFFF">
                🔄 නැවතත්
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.nextBtn}
              onPress={() => selectTheme((themeIndex + 1) % PUZZLE_THEMES.length)}
              activeOpacity={0.85}
            >
              <AppText size="xs" weight="extrabold" color="#1E40AF">
                ✨ ඊළඟ
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </PipGameShell>
  );
}

const styles = StyleSheet.create({
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
    marginBottom: 12,
  },
  themePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    flex: 1,
  },
  themePill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
  },
  themePillActive: {
    backgroundColor: '#2563EB',
    borderColor: '#1D4ED8',
  },
  hintBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#DBEAFE',
    borderWidth: 1.5,
    borderColor: '#93C5FD',
  },
  boardCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#BFDBFE',
    padding: 12,
    marginBottom: 10,
  },
  boardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  puzzleSlot: {
    minHeight: 100,
    borderRadius: 20,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 4,
  },
  puzzleSlotCompact: {
    minHeight: 86,
    borderRadius: 16,
  },
  slotEmpty: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
  },
  slotHinted: {
    backgroundColor: '#FEF9C3',
    borderColor: '#F59E0B',
    borderStyle: 'dashed',
  },
  trayCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#DBEAFE',
    padding: 14,
  },
  trayGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  trayPieceWrap: {
    zIndex: 1,
  },
  trayPieceDragging: {
    zIndex: 20,
  },
  trayPiece: {
    width: 94,
    height: 80,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#93C5FD',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 4,
  },
  trayPieceCompact: {
    width: 82,
    height: 74,
    borderRadius: 16,
    padding: 4,
  },
  trayPieceSelected: {
    borderColor: '#1D4ED8',
    borderWidth: 3,
  },
  trayPieceHinted: {
    borderColor: '#F59E0B',
    borderWidth: 3,
  },
  completeBanner: {
    backgroundColor: '#ECFDF5',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#A7F3D0',
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  completeBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  replayBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  nextBtn: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#93C5FD',
  },
});

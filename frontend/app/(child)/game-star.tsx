/**
 * nena-man · frontend/app/(child)/game-star.tsx
 * Module 4 · Game 3: තරු සොයමු (Star Hunt)
 */

import React, { useState } from 'react';
import PipGameShell from '@/components/pip/PipGameShell';
import StarGame from '@/components/StarGame';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { PIP_GAMES_BY_ID, type PipEmotion } from '@/services/pipInterventionEngine';

export default function GameStarScreen() {
  const { soundFeedback } = useDyslexiaTheme();
  const [soundEnabled, setSoundEnabled] = useState(soundFeedback);
  const [pipMood, setPipMood] = useState<PipEmotion>('thinking');
  const [pipMessage, setPipMessage] = useState('දිලිසෙන තරුව සොයමු!');
  const [starsFound, setStarsFound] = useState(0);
  const [resetKey, setResetKey] = useState(0);

  return (
    <PipGameShell
      title="තරු සොයමු"
      accentColor="#4F46E5"
      borderBottomColor="#3730A3"
      backgroundColor="#EEF2FF"
      pipExpression={pipMood}
      pipPose="searching"
      pipMessage={pipMessage}
      pipReactionKey={`${starsFound}-${pipMood}`}
      progressLabel={`⭐ ${starsFound}`}
      soundEnabled={soundEnabled}
      sessionDurationSec={PIP_GAMES_BY_ID.star.recommendedDurationSec}
      durationLabelSi={PIP_GAMES_BY_ID.star.durationLabelSi}
      onToggleSound={() => setSoundEnabled((s) => !s)}
      onReset={() => {
        setStarsFound(0);
        setPipMood('thinking');
        setPipMessage('දිලිසෙන තරුව සොයමු!');
        setResetKey((k) => k + 1);
      }}
      readyButtonLabel="මම සූදානම් ✨"
    >
      <StarGame
        key={resetKey}
        soundEnabled={soundEnabled}
        onPipReaction={({ mood, message, starsFound: count }) => {
          setPipMood(mood);
          setPipMessage(message);
          setStarsFound(count);
        }}
      />
    </PipGameShell>
  );
}

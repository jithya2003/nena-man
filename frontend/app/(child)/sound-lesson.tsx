/**
 * nena-man · frontend/app/(child)/sound-lesson.tsx
 * Sound recognition as a path of short picture lessons. Opened from the
 * "ශබ්දය හඳුනාගැනීම" card on the activities screen.
 */

import React from 'react';
import { buildSoundSteps, SOUND_STOPS, SoundStep, spell } from '@/constants/soundLessons';
import PictureLessonScreen, { StepPrompt } from '@/components/PictureLessonScreen';
import { BuildWord, ClapParts, MatchSound, ReadWord } from '@/components/SoundExercises';

function getPrompt(step: SoundStep): StepPrompt {
  const word = spell(step.word);
  const praise = { praise: `${step.word.picture} ${word}`, praiseSound: word };
  switch (step.type) {
    case 'clap':
      return {
        instruction: 'අත්පුඩි ගහමු',
        sound: word,
        autoPlay: true,
        ...praise,
        // The last clap reads its own part, then the whole word
        praiseSound: `${step.word.parts[step.word.parts.length - 1]}, ${word}`,
      };
    case 'matchSound': {
      const answer = spell(step.answer);
      return {
        instruction: step.position === 'first' ? 'එකම මුල් ශබ්දය' : 'එකම අග ශබ්දය',
        sound: word,
        praise: `${word} – ${answer}`,
        praiseSound: `${word}, ${answer}`,
        autoPlay: true,
      };
    }
    case 'build':
      return { instruction: 'වචනය හදමු', sound: word, autoPlay: true, ...praise };
    case 'read':
      // No sound button: hearing the word would give the answer away
      return { instruction: 'කියවමු', ...praise };
  }
}

export default function SoundLessonScreen() {
  return (
    <PictureLessonScreen<SoundStep>
      title="ශබ්ද"
      storageName="sound_path"
      stops={SOUND_STOPS}
      buildSteps={buildSoundSteps}
      getPrompt={getPrompt}
      renderStep={(step, handlers) => {
        switch (step.type) {
          case 'clap':
            return <ClapParts step={step} {...handlers} />;
          case 'matchSound':
            return <MatchSound step={step} {...handlers} />;
          case 'build':
            return <BuildWord step={step} {...handlers} />;
          case 'read':
            return <ReadWord step={step} {...handlers} />;
        }
      }}
    />
  );
}

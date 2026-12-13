/**
 * nena-man · frontend/app/(child)/word-lesson.tsx
 * Word matching as a path of short picture lessons. Opened from the "වචන ගළපමු" card on
 * the activities screen.
 */

import React from 'react';
import { buildWordSteps, spellWord, WORD_STOPS, WordStep } from '@/constants/wordLessons';
import PictureLessonScreen, { StepPrompt } from '@/components/PictureLessonScreen';
import {
  FillPart,
  MatchWords,
  MeetWords,
  PickWord,
  ReadWholeWord,
} from '@/components/WordExercises';

function getPrompt(step: WordStep): StepPrompt {
  if (step.type === 'meet') return { instruction: 'අලුත් වචන!', isInfo: true };
  if (step.type === 'match') return { instruction: 'ගළපන්න' };

  const word = spellWord(step.word);
  const praise = { praise: `${step.word.picture} ${word}`, praiseSound: word };
  switch (step.type) {
    case 'pickWord':
      return { instruction: 'වචනය තෝරන්න', sound: word, autoPlay: true, ...praise };
    case 'fillPart':
      return { instruction: 'අකුර තෝරන්න', sound: word, autoPlay: true, ...praise };
    case 'read':
      // No sound button: hearing the word would give the answer away
      return { instruction: 'කියවමු', ...praise };
  }
}

export default function WordLessonScreen() {
  return (
    <PictureLessonScreen<WordStep>
      title="වචන"
      storageName="word_path"
      stops={WORD_STOPS}
      buildSteps={buildWordSteps}
      getPrompt={getPrompt}
      renderStep={(step, handlers) => {
        switch (step.type) {
          case 'meet':
            return <MeetWords step={step} {...handlers} />;
          case 'pickWord':
            return <PickWord step={step} {...handlers} />;
          case 'fillPart':
            return <FillPart step={step} {...handlers} />;
          case 'match':
            return <MatchWords step={step} {...handlers} />;
          case 'read':
            return <ReadWholeWord step={step} {...handlers} />;
        }
      }}
    />
  );
}

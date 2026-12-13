/**
 * nena-man · frontend/app/(child)/letter-lesson.tsx
 * Letter recognition as a path of short picture lessons. Opened from the
 * "අකුරු හඳුනාගැනීම" card on the activities screen.
 */

import React from 'react';
import { buildLessonSteps, LessonStep, LETTER_STOPS } from '@/constants/letterLessons';
import {
  FindLetter,
  MatchPairs,
  MeetLetter,
  PickLetter,
  PickPicture,
} from '@/components/LetterExercises';
import PictureLessonScreen, { StepPrompt } from '@/components/PictureLessonScreen';

function getPrompt(step: LessonStep): StepPrompt {
  switch (step.type) {
    case 'meet':
      return { instruction: 'අලුත් අකුරක්!', sound: step.letter, isInfo: true };
    case 'pickPicture':
      return {
        instruction: 'රූපය තෝරන්න',
        sound: step.letter,
        praise: `${step.answer.picture} ${step.answer.word}`,
        praiseSound: step.answer.word,
      };
    case 'findLetter':
      return { instruction: 'අකුර සොයන්න', sound: step.letter };
    case 'pickLetter':
      return {
        instruction: 'අකුර තෝරන්න',
        sound: step.answer.word,
        praise: `${step.answer.picture} ${step.answer.word}`,
        praiseSound: step.answer.word,
      };
    case 'match':
      return { instruction: 'ගළපන්න' };
  }
}

export default function LetterLessonScreen() {
  return (
    <PictureLessonScreen<LessonStep>
      title="අකුරු"
      storageName="letter_path"
      stops={LETTER_STOPS}
      buildSteps={buildLessonSteps}
      getPrompt={getPrompt}
      renderStep={(step, handlers) => {
        switch (step.type) {
          case 'meet':
            return <MeetLetter step={step} {...handlers} />;
          case 'pickPicture':
            return <PickPicture step={step} {...handlers} />;
          case 'findLetter':
            return <FindLetter step={step} {...handlers} />;
          case 'pickLetter':
            return <PickLetter step={step} {...handlers} />;
          case 'match':
            return <MatchPairs step={step} {...handlers} />;
        }
      }}
    />
  );
}

/**
 * nena-man · frontend/app/(child)/sentence-lesson.tsx
 * Sentence reading as a path of short lessons, with reading aloud. Opened from the
 * "සරල වාක්‍ය කියවීම" card on the activities screen.
 */

import React from 'react';
import {
  buildSentenceSteps,
  scene,
  SENTENCE_STOPS,
  SentenceStep,
} from '@/constants/sentenceLessons';
import PictureLessonScreen, { StepPrompt } from '@/components/PictureLessonScreen';
import { OrderWords, SpeakAloud, UnderstandSentence } from '@/components/SentenceExercises';

function getPrompt(step: SentenceStep): StepPrompt {
  switch (step.type) {
    case 'speak':
      // No sound button: the child reads it first, and can hear it after a wrong try
      return { instruction: 'කියවමු', praise: step.picture };
    case 'order': {
      const text = step.sentence.words.join(' ');
      return {
        instruction: 'වාක්‍යය හදමු',
        sound: text,
        autoPlay: true,
        praise: scene(step.sentence),
        praiseSound: text,
      };
    }
    case 'understand':
      return { instruction: 'රූපය තෝරන්න', praise: step.answer };
  }
}

export default function SentenceLessonScreen() {
  return (
    <PictureLessonScreen<SentenceStep>
      title="වාක්‍ය"
      storageName="sentence_path"
      stops={SENTENCE_STOPS}
      buildSteps={buildSentenceSteps}
      getPrompt={getPrompt}
      renderStep={(step, handlers) => {
        switch (step.type) {
          case 'speak':
            return <SpeakAloud step={step} {...handlers} />;
          case 'order':
            return <OrderWords step={step} {...handlers} />;
          case 'understand':
            return <UnderstandSentence step={step} {...handlers} />;
        }
      }}
    />
  );
}

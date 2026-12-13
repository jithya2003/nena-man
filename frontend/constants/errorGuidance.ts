import type { ErrorType } from '@/types';

interface Guidance {
  label: string;
  description: string;
  tip: string;
}

/** General advice for each kind of reading error. Not a finding about a particular child. */
export const ERROR_GUIDANCE: Record<ErrorType, { icon: string; si: Guidance; en: Guidance }> = {
  substitution: {
    icon: '🔄',
    si: {
      label: 'වචන මාරු කර කියවීම',
      description: 'වචනයක් වෙනුවට වෙනත් වචනයක් හෝ ශබ්දයක් කියවීම.',
      tip: 'වචනය කොටස්වලට කඩා, කොටසින් කොටස සෙමින් කියවන්න.',
    },
    en: {
      label: 'Substitution',
      description: 'Reading a different word or sound in place of the written one.',
      tip: 'Split the word into syllables and read it slowly, part by part.',
    },
  },
  omission: {
    icon: '❌',
    si: {
      label: 'අකුරු හෝ වචන මඟහැරීම',
      description: 'කියවන විට අකුරු, පිල්ලම් හෝ වචන මඟහැරීම.',
      tip: 'ඇඟිල්ල තබා, අකුරෙන් අකුර පෙන්වමින් කියවන්න.',
    },
    en: {
      label: 'Omission',
      description: 'Skipping letters, vowel signs or words while reading.',
      tip: 'Point to each letter with a finger while reading.',
    },
  },
  reversal: {
    icon: '↩️',
    si: {
      label: 'අකුරු පිළිවෙළ මාරු වීම',
      description: 'අකුරු හෝ කොම්බුව වැනි පිල්ලම් පිළිවෙළ මාරු කර කියවීම.',
      tip: 'අකුරේ හැඩය ඇඟිල්ලෙන් වාතයේ ඇඳ පෙන්වා, එකට කියවන්න.',
    },
    en: {
      label: 'Reversal',
      description: 'Mixing up the order of letters or vowel signs such as the kombuwa.',
      tip: 'Trace the letter in the air with a finger, then read it together.',
    },
  },
  hesitation: {
    icon: '⏸️',
    si: {
      label: 'කියවීමේදී නැවතීම්',
      description: 'වචනයකට පෙර හෝ වචනයක් අතරතුර දිගු වේලාවක් නැවතීම.',
      tip: 'ඉක්මන් කරන්න එපා. පින්තූරයකින් ඉඟියක් දී, උත්සාහය අගය කරන්න.',
    },
    en: {
      label: 'Hesitation',
      description: 'Long pauses before or during a word.',
      tip: "Don't rush. Give a picture clue and praise the effort.",
    },
  },
};

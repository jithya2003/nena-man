/**
 * nena-man · frontend/components/pip/PipMascot.tsx
 * Wrapper re-exporting PipCharacter so existing imports continue working seamlessly.
 */

import React from 'react';
import PipCharacter, { PipCharacterProps } from './PipCharacter';
import type { PipEmotion } from '@/services/pipInterventionEngine';

export interface PipMascotProps extends Omit<PipCharacterProps, 'emotion'> {
  expression?: PipEmotion;
  emotion?: PipEmotion;
}

export default function PipMascot({
  expression,
  emotion,
  ...rest
}: PipMascotProps) {
  return <PipCharacter emotion={emotion ?? expression ?? 'happy'} {...rest} />;
}

export { PipCharacter };

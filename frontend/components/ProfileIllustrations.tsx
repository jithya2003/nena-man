/**
 * nena-man · frontend/components/ProfileIllustrations.tsx
 * Vector art for the student profile.
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

/** Soft green hills behind the avatar. Fills its parent. */
export function ProfileHills() {
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      width="100%"
      height="100%"
      viewBox="0 0 400 190"
      preserveAspectRatio="none"
    >
      <Rect width="400" height="190" fill="#E9F7EC" />
      <Ellipse cx="70" cy="50" rx="46" ry="12" fill="#FFFFFF" opacity="0.8" />
      <Ellipse cx="335" cy="38" rx="52" ry="13" fill="#FFFFFF" opacity="0.8" />
      <Path d="M 0 105 Q 70 60 150 105 T 300 95 T 400 85 V 190 H 0 Z" fill="#CDEBD2" />
      <Path d="M 0 135 Q 90 95 200 135 T 400 120 V 190 H 0 Z" fill="#B5E0BC" />
      <Path d="M 0 172 Q 200 128 400 172 V 190 H 0 Z" fill="#FFFFFF" />
    </Svg>
  );
}

/** A girl reading an open book. */
export function ReadingGirl({ size = 104 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 104 104">
      <Rect width="104" height="104" rx="16" fill="#FDE9A9" />
      <Circle cx="84" cy="20" r="11" fill="#FBD15B" />
      <Path d="M 0 84 Q 26 64 52 80 T 104 72 V 88 A 16 16 0 0 1 88 104 H 16 A 16 16 0 0 1 0 88 Z" fill="#A8D8A0" />
      {/* Hair behind */}
      <Path d="M 30 42 Q 28 16 52 16 Q 76 16 74 42 Q 74 60 80 70 H 24 Q 30 60 30 42 Z" fill="#33241D" />
      {/* Body */}
      <Path d="M 27 100 Q 27 66 52 66 Q 77 66 77 100 Z" fill="#2E9E5B" />
      <Rect x="46" y="56" width="12" height="13" rx="5" fill="#E9AE82" />
      {/* Face and fringe */}
      <Ellipse cx="52" cy="43" rx="17" ry="18" fill="#F5C49B" />
      <Path d="M 34 42 Q 34 21 53 22 Q 71 22 70 42 Q 64 37 60 29 Q 50 39 34 42 Z" fill="#33241D" />
      {/* Eyes looking down at the book */}
      <Path d="M 41 45 Q 44 48 47 45" stroke="#33241D" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <Path d="M 57 45 Q 60 48 63 45" stroke="#33241D" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      <Circle cx="41" cy="51" r="2.6" fill="#F08A7A" opacity="0.55" />
      <Circle cx="63" cy="51" r="2.6" fill="#F08A7A" opacity="0.55" />
      <Path d="M 48 53 Q 52 57 56 53" stroke="#A4492F" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {/* Book */}
      <Path d="M 52 78 Q 37 70 20 75 V 97 Q 37 92 52 99 Q 67 92 84 97 V 75 Q 67 70 52 78 Z" fill="#F59E0B" />
      <Path d="M 52 78 Q 38 72 24 76 V 93 Q 38 89 52 95 Q 66 89 80 93 V 76 Q 66 72 52 78 Z" fill="#FFFDF5" />
      <Path d="M 52 78 V 95 M 30 80 Q 38 78 46 81 M 30 85 Q 38 83 46 86 M 58 81 Q 66 78 74 80 M 58 86 Q 66 83 74 85" stroke="#D6C9A8" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <Circle cx="22" cy="87" r="5" fill="#F5C49B" />
      <Circle cx="82" cy="87" r="5" fill="#F5C49B" />
    </Svg>
  );
}

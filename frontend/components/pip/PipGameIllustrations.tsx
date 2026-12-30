/**
 * nena-man · frontend/components/pip/PipGameIllustrations.tsx
 * Module 4: 2027 Soft-Clay Bento Illustrations for Pip's 8 Activities
 *
 * Designed with generous ear headroom, gentle multi-stop pastel gradients,
 * soft clouds/sparkles, and crisp wide-banner support.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Rect,
  Polygon,
  Line,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';
import type { PipGameId } from '@/services/pipInterventionEngine';

function MiniPipHead({
  cx = 60,
  cy = 62,
  closedEyes = false,
  sleeping = false,
  happySquint = false,
}: {
  cx?: number;
  cy?: number;
  closedEyes?: boolean;
  sleeping?: boolean;
  happySquint?: boolean;
}) {
  return (
    <>
      {/* Ears with generous headroom */}
      <Polygon
        points={`${cx - 21},${cy - 8} ${cx - 25},${cy - 29} ${cx - 6},${cy - 17}`}
        fill="#7B2E0D"
      />
      <Polygon
        points={`${cx - 19},${cy - 10} ${cx - 22},${cy - 24} ${cx - 10},${cy - 15}`}
        fill="#FDEBD3"
      />
      <Polygon
        points={`${cx + 21},${cy - 8} ${cx + 25},${cy - 29} ${cx + 6},${cy - 17}`}
        fill="#7B2E0D"
      />
      <Polygon
        points={`${cx + 19},${cy - 10} ${cx + 22},${cy - 24} ${cx + 10},${cy - 15}`}
        fill="#FDEBD3"
      />

      {/* Teal hoodie */}
      <Path
        d={`M ${cx - 20} ${cy + 19} Q ${cx} ${cy + 13} ${cx + 20} ${cy + 19} L ${cx + 24} ${cy + 40} L ${cx - 24} ${cy + 40} Z`}
        fill="#168B8C"
      />
      {/* Yellow star */}
      <Polygon
        points={`${cx},${cy + 21} ${cx + 2.5},${cy + 26} ${cx + 7.8},${cy + 26.6} ${cx + 3.6},${cy + 30.2} ${cx + 4.8},${cy + 35.2} ${cx},${cy + 32.2} ${cx - 4.8},${cy + 35.2} ${cx - 3.6},${cy + 30.2} ${cx - 7.8},${cy + 26.6} ${cx - 2.5},${cy + 26}`}
        fill="#FACC15"
      />

      {/* Head */}
      <Ellipse cx={cx} cy={cy} rx={23} ry={19} fill="#F26D16" />
      <Path
        d={`M ${cx - 5} ${cy - 18} Q ${cx} ${cy - 26} ${cx + 5} ${cy - 18} Z`}
        fill="#F97316"
      />

      {/* Cream cheeks */}
      <Path
        d={`M ${cx - 21} ${cy + 2} Q ${cx} ${cy + 21} ${cx + 21} ${cy + 2} Q ${cx + 13} ${cy + 17} ${cx} ${cy + 17} Q ${cx - 13} ${cy + 17} ${cx - 21} ${cy + 2} Z`}
        fill="#FDEBD3"
      />
      <Ellipse cx={cx - 11.5} cy={cy + 6} rx={8.5} ry={6.5} fill="#FDEBD3" />
      <Ellipse cx={cx + 11.5} cy={cy + 6} rx={8.5} ry={6.5} fill="#FDEBD3" />

      {/* Eyes */}
      {closedEyes || sleeping ? (
        <>
          <Path
            d={`M ${cx - 13.5} ${cy} Q ${cx - 8.8} ${cy + 3.8} ${cx - 4} ${cy}`}
            stroke="#431407"
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M ${cx + 4} ${cy} Q ${cx + 8.8} ${cy + 3.8} ${cx + 13.5} ${cy}`}
            stroke="#431407"
            strokeWidth={2.2}
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : happySquint ? (
        <>
          <Path
            d={`M ${cx - 13.5} ${cy + 1} Q ${cx - 8.8} ${cy - 4.8} ${cx - 4} ${cy + 1}`}
            stroke="#431407"
            strokeWidth={2.4}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d={`M ${cx + 4} ${cy + 1} Q ${cx + 8.8} ${cy - 4.8} ${cx + 13.5} ${cy + 1}`}
            stroke="#431407"
            strokeWidth={2.4}
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : (
        <>
          <Circle cx={cx - 8.8} cy={cy - 2} r={4.1} fill="#431407" />
          <Circle cx={cx - 10.2} cy={cy - 3.4} r={1.4} fill="#FFFFFF" />
          <Circle cx={cx + 8.8} cy={cy - 2} r={4.1} fill="#431407" />
          <Circle cx={cx + 7.4} cy={cy - 3.4} r={1.4} fill="#FFFFFF" />
        </>
      )}

      {/* Blue round glasses */}
      <Circle cx={cx - 8.8} cy={cy - 2} r={8.2} stroke="#1D5CD6" strokeWidth={2.4} fill="none" />
      <Circle cx={cx + 8.8} cy={cy - 2} r={8.2} stroke="#1D5CD6" strokeWidth={2.4} fill="none" />
      <Line x1={cx - 0.5} y1={cy - 2} x2={cx + 0.5} y2={cy - 2} stroke="#1D5CD6" strokeWidth={2.3} />

      {/* Nose & smile */}
      <Ellipse cx={cx} cy={cy + 3.8} rx={2.9} ry={2.1} fill="#431407" />
      <Path
        d={
          sleeping
            ? `M ${cx - 3} ${cy + 8.8} Q ${cx} ${cy + 10.8} ${cx + 3} ${cy + 8.8}`
            : `M ${cx - 5} ${cy + 7.8} Q ${cx} ${cy + 13.5} ${cx + 5} ${cy + 7.8}`
        }
        stroke="#7C2D12"
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}

export default function PipGameIllustration({
  gameId,
  width = 168,
  height = 104,
  wide = false,
}: {
  gameId: PipGameId;
  width?: number;
  height?: number;
  wide?: boolean;
}) {
  const vbWidth = wide ? 320 : 172;
  const vbHeight = 104;

  return (
    <View style={[styles.wrap, { width, height }]}>
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        preserveAspectRatio="xMidYMid slice"
      >
        {gameId === 'breathing' && (
          <>
            <Defs>
              <LinearGradient id="breathBg" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#BAE6FD" />
                <Stop offset="1" stopColor="#99F6E4" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={vbWidth} height={vbHeight} fill="url(#breathBg)" />
            <Circle cx="30" cy="20" r="14" fill="#FFFFFF" opacity="0.35" />
            <Circle cx="145" cy="24" r="10" fill="#FFFFFF" opacity="0.3" />
            <Circle cx="86" cy="54" r="40" fill="#FFFFFF" opacity="0.45" />
            <Circle cx="86" cy="54" r="32" stroke="#FFFFFF" strokeWidth="3" fill="#ECFEFF" opacity="0.88" />
            <MiniPipHead cx={86} cy={58} closedEyes />
          </>
        )}

        {gameId === 'bubble' && (
          <>
            <Defs>
              <LinearGradient id="bubbleBg" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#FBCFE8" />
                <Stop offset="1" stopColor="#FDE68A" stopOpacity="0.45" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={vbWidth} height={vbHeight} fill="#FCE7F3" />
            <Rect x="0" y="0" width={vbWidth} height={vbHeight} fill="url(#bubbleBg)" />
            <Circle cx="128" cy="30" r="18" fill="#E0F2FE" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.92" />
            <Circle cx="122" cy="23" r="5" fill="#FFFFFF" opacity="0.9" />
            <Circle cx="148" cy="60" r="12" fill="#DDD6FE" stroke="#FFFFFF" strokeWidth="2" opacity="0.92" />
            <Circle cx="110" cy="68" r="10" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="2" opacity="0.92" />
            <MiniPipHead cx={58} cy={60} happySquint />
          </>
        )}

        {gameId === 'star' && (
          <>
            <Defs>
              <LinearGradient id="starBg" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#312E81" />
                <Stop offset="1" stopColor="#4F46E5" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={vbWidth} height={vbHeight} fill="url(#starBg)" />
            <Circle cx="24" cy="20" r="3" fill="#FDE68A" />
            <Circle cx="86" cy="18" r="2.5" fill="#FEF3C7" />
            <Circle cx="152" cy="76" r="2.5" fill="#FDE68A" />
            <Circle cx="128" cy="38" r="24" fill="#FACC15" opacity="0.24" />
            <Polygon
              points="128,17 133,29 146,30 136,39 139,52 128,45 117,52 120,39 110,30 123,29"
              fill="#FACC15"
              stroke="#FEF08A"
              strokeWidth="1.5"
            />
            <Circle cx="125" cy="35" r="1.4" fill="#431407" />
            <Circle cx="131" cy="35" r="1.4" fill="#431407" />
            <MiniPipHead cx={56} cy={61} />
            {/* Cute magnifying glass held by Pip */}
            <Line x1="83" y1="68" x2="94" y2="54" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
            <Circle cx="101" cy="45" r="11" fill="rgba(186, 230, 253, 0.45)" stroke="#60A5FA" strokeWidth="2.8" />
            <Path d="M 96 41 Q 99 37 104 38" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          </>
        )}

        {gameId === 'garden' && (
          <>
            <Defs>
              <LinearGradient id="gardenBg" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#BAE6FD" />
                <Stop offset="0.65" stopColor="#DCFCE7" />
                <Stop offset="1" stopColor="#86EFAC" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={vbWidth} height={vbHeight} fill="url(#gardenBg)" />
            <Circle cx="26" cy="22" r="10" fill="#FFFFFF" opacity="0.7" />
            <Circle cx="36" cy="22" r="12" fill="#FFFFFF" opacity="0.7" />
            <Rect x="124" y="46" width="18" height="50" fill="#92400E" rx="4" />
            <Circle cx="132" cy="32" r="25" fill="#22C55E" />
            <Circle cx="114" cy="38" r="17" fill="#4ADE80" />
            <Ellipse cx="30" cy="40" rx="7" ry="5" fill="#A78BFA" />
            <Ellipse cx="38" cy="40" rx="7" ry="5" fill="#A78BFA" />
            <Circle cx="26" cy="84" r="5" fill="#F472B6" />
            <Circle cx="26" cy="84" r="2" fill="#FACC15" />
            <MiniPipHead cx={82} cy={61} closedEyes />
          </>
        )}

        {gameId === 'memory' && (
          <>
            <Defs>
              <LinearGradient id="memBg" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#FEF08A" />
                <Stop offset="1" stopColor="#FCD34D" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={vbWidth} height={vbHeight} fill="url(#memBg)" />
            <Rect x="86" y="20" width="34" height="48" rx="9" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.2" />
            <Circle cx="103" cy="44" r="9.5" fill="#FB7185" />
            <Rect x="126" y="20" width="34" height="48" rx="9" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.2" />
            <Circle cx="143" cy="44" r="9.5" fill="#FB7185" />
            <MiniPipHead cx={48} cy={60} />
          </>
        )}

        {gameId === 'puzzle' && (
          <>
            <Defs>
              <LinearGradient id="puzBg" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#BAE6FD" />
                <Stop offset="1" stopColor="#93C5FD" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={vbWidth} height={vbHeight} fill="url(#puzBg)" />
            <Rect x="84" y="18" width="74" height="64" rx="14" fill="#FFFFFF" stroke="#3B82F6" strokeWidth="2.2" />
            <Rect x="91" y="25" width="28" height="23" rx="6" fill="#60A5FA" />
            <Rect x="123" y="25" width="28" height="23" rx="6" fill="#4ADE80" />
            <Rect x="91" y="52" width="28" height="23" rx="6" fill="#FACC15" />
            <Rect x="123" y="52" width="28" height="23" rx="6" fill="#EFF6FF" stroke="#3B82F6" strokeDasharray="3 3" strokeWidth="1.6" />
            <MiniPipHead cx={46} cy={60} />
          </>
        )}

        {gameId === 'color' && (
          <>
            <Defs>
              <LinearGradient id="colBg" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#F5D0FE" />
                <Stop offset="1" stopColor="#FBCFE8" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width={vbWidth} height={vbHeight} fill="url(#colBg)" />
            <Rect
              x={wide ? 156 : 90}
              y="16"
              width={wide ? 112 : 66}
              height="68"
              rx="12"
              fill="#FFFFFF"
              stroke="#D946EF"
              strokeWidth="2.2"
            />
            {wide ? (
              <>
                <Path d="M 176 66 A 36 36 0 0 1 248 66" stroke="#FB7185" strokeWidth="7" fill="none" strokeLinecap="round" />
                <Path d="M 186 66 A 26 26 0 0 1 238 66" stroke="#FACC15" strokeWidth="7" fill="none" strokeLinecap="round" />
                <Path d="M 196 66 A 16 16 0 0 1 228 66" stroke="#38BDF8" strokeWidth="7" fill="none" strokeLinecap="round" />
                <Circle cx="288" cy="34" r="9" fill="#FACC15" opacity="0.7" />
                <Circle cx="294" cy="64" r="7" fill="#34D399" opacity="0.7" />
              </>
            ) : (
              <>
                <Path d="M 102 62 A 21 21 0 0 1 144 62" stroke="#FB7185" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                <Path d="M 108 62 A 15 15 0 0 1 138 62" stroke="#FACC15" strokeWidth="5.5" fill="none" strokeLinecap="round" />
                <Path d="M 114 62 A 9 9 0 0 1 132 62" stroke="#38BDF8" strokeWidth="5.5" fill="none" strokeLinecap="round" />
              </>
            )}
            <MiniPipHead cx={wide ? 86 : 48} cy={60} />
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
  },
});

/**
 * nena-man · frontend/app/(child)/game-color.tsx
 * Module 4 · Game 8: පාට කරමු (Color with Pip)
 */

import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import AppText from '@/components/AppText';
import PipGameShell from '@/components/pip/PipGameShell';
import { ThemeShadow } from '@/constants/theme';
import { useDyslexiaTheme } from '@/context/ThemeContext';
import { PIP_GAMES_BY_ID, type PipEmotion } from '@/services/pipInterventionEngine';
import { playGentleSound } from '@/services/pipAudio';

const PALETTE = [
  { id: 'coral', label: 'රෝස', hex: '#FB7185' },
  { id: 'orange', label: 'තැඹිලි', hex: '#FB923C' },
  { id: 'yellow', label: 'කහ', hex: '#FACC15' },
  { id: 'mint', label: 'කොළ', hex: '#34D399' },
  { id: 'sky', label: 'නිල්', hex: '#38BDF8' },
  { id: 'violet', label: 'දම්', hex: '#A78BFA' },
  { id: 'pink', label: 'රෝස', hex: '#F472B6' },
  { id: 'teal', label: 'නිල් කොළ', hex: '#2DD4BF' },
];

type PictureId = 'flower' | 'butterfly' | 'starry' | 'fox';

const PICTURES: Array<{ id: PictureId; title: string; icon: string }> = [
  { id: 'flower', title: 'මල', icon: '🌸' },
  { id: 'butterfly', title: 'සමනලයා', icon: '🦋' },
  { id: 'starry', title: 'තරුව', icon: '⭐' },
  { id: 'fox', title: 'පිප්', icon: '🦊' },
];

const DEFAULT_COLOR = '#FFFFFF';

export default function ColorWithPipScreen() {
  const { width } = useWindowDimensions();
  const canvasWidth = Math.min(250, Math.max(200, width - 76));
  const canvasHeight = Math.round(canvasWidth * 0.88);
  const { soundFeedback } = useDyslexiaTheme();
  const [soundEnabled, setSoundEnabled] = useState(soundFeedback);
  const [activePicture, setActivePicture] = useState<PictureId>('flower');
  const [selectedColor, setSelectedColor] = useState<string>(PALETTE[0].hex);
  const [isErasing, setIsErasing] = useState<boolean>(false);
  const [fills, setFills] = useState<Record<string, string>>({});
  const [pipMood, setPipMood] = useState<PipEmotion>('happy');
  const [pipSpeech, setPipSpeech] = useState('කැමති පාටක් තෝරන්න!');
  const [reactionKey, setReactionKey] = useState(0);

  const getFill = (regionKey: string) => fills[`${activePicture}:${regionKey}`] || DEFAULT_COLOR;

  const paintRegion = (regionKey: string) => {
    const key = `${activePicture}:${regionKey}`;
    const nextColor = isErasing ? DEFAULT_COLOR : selectedColor;

    playGentleSound('pop', soundEnabled);
    setFills((prev) => ({ ...prev, [key]: nextColor }));
    setReactionKey((k) => k + 1);

    if (isErasing) {
      setPipMood('calm');
      setPipSpeech('මකා දැමුවා!');
    } else {
      setPipMood('excited');
      setPipSpeech('ලස්සන පාටක්!');
    }
  };

  const handleResetCurrent = () => {
    playGentleSound('chime', soundEnabled);
    setFills((prev) => {
      const next: Record<string, string> = {};
      Object.entries(prev).forEach(([k, v]) => {
        if (!k.startsWith(`${activePicture}:`)) next[k] = v;
      });
      return next;
    });
    setPipMood('happy');
    setPipSpeech('අලුතින් පාට කරමු!');
    setReactionKey((k) => k + 1);
  };

  return (
    <PipGameShell
      title="පාට කරමු"
      accentColor="#C026D3"
      borderBottomColor="#A21CAF"
      backgroundColor="#FDF4FF"
      pipExpression={pipMood}
      pipMessage={pipSpeech}
      pipReactionKey={reactionKey}
      soundEnabled={soundEnabled}
      sessionDurationSec={PIP_GAMES_BY_ID.color.recommendedDurationSec}
      durationLabelSi={PIP_GAMES_BY_ID.color.durationLabelSi}
      onToggleSound={() => setSoundEnabled((s) => !s)}
      onReset={handleResetCurrent}
      readyButtonLabel="මම සූදානම් ✨"
    >
      <View style={styles.picTabs}>
        {PICTURES.map((pic) => {
          const active = pic.id === activePicture;
          return (
            <TouchableOpacity
              key={pic.id}
              onPress={() => {
                playGentleSound('chime', soundEnabled);
                setActivePicture(pic.id);
                setPipMood('happy');
                setPipSpeech(`${pic.icon} පාට කරමු!`);
              }}
              style={[styles.picTab, active && styles.picTabActive]}
              activeOpacity={0.8}
            >
              <AppText size="xs" weight="extrabold" color={active ? '#FFFFFF' : '#86198F'}>
                {pic.icon} {pic.title}
              </AppText>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.canvasCard, ThemeShadow.sm]}>
        <View style={styles.svgFrame}>
          <Svg width={canvasWidth} height={canvasHeight} viewBox="0 0 250 220">
            {activePicture === 'flower' && (
              <>
                <Rect
                  x="8"
                  y="8"
                  width="234"
                  height="204"
                  rx="20"
                  fill={getFill('sky')}
                  stroke="#CBD5E1"
                  strokeWidth="2.5"
                  onPress={() => paintRegion('sky')}
                />
                <Rect
                  x="118"
                  y="125"
                  width="14"
                  height="78"
                  rx="7"
                  fill={getFill('stem')}
                  stroke="#334155"
                  strokeWidth="3"
                  onPress={() => paintRegion('stem')}
                />
                <Ellipse
                  cx="92"
                  cy="168"
                  rx="24"
                  ry="12"
                  fill={getFill('leafL')}
                  stroke="#334155"
                  strokeWidth="3"
                  onPress={() => paintRegion('leafL')}
                />
                <Ellipse
                  cx="158"
                  cy="168"
                  rx="24"
                  ry="12"
                  fill={getFill('leafR')}
                  stroke="#334155"
                  strokeWidth="3"
                  onPress={() => paintRegion('leafR')}
                />
                <Circle cx="125" cy="54" r="24" fill={getFill('petal1')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('petal1')} />
                <Circle cx="162" cy="84" r="24" fill={getFill('petal2')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('petal2')} />
                <Circle cx="148" cy="124" r="24" fill={getFill('petal3')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('petal3')} />
                <Circle cx="102" cy="124" r="24" fill={getFill('petal4')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('petal4')} />
                <Circle cx="88" cy="84" r="24" fill={getFill('petal5')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('petal5')} />
                <Circle cx="125" cy="94" r="25" fill={getFill('center')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('center')} />
              </>
            )}

            {activePicture === 'butterfly' && (
              <>
                <Rect x="8" y="8" width="234" height="204" rx="20" fill={getFill('bg')} stroke="#CBD5E1" strokeWidth="2.5" onPress={() => paintRegion('bg')} />
                <Ellipse cx="76" cy="80" rx="44" ry="34" fill={getFill('topL')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('topL')} />
                <Ellipse cx="174" cy="80" rx="44" ry="34" fill={getFill('topR')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('topR')} />
                <Ellipse cx="86" cy="144" rx="34" ry="28" fill={getFill('botL')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('botL')} />
                <Ellipse cx="164" cy="144" rx="34" ry="28" fill={getFill('botR')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('botR')} />
                <Ellipse cx="125" cy="115" rx="14" ry="52" fill={getFill('body')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('body')} />
                <Circle cx="125" cy="54" r="16" fill={getFill('head')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('head')} />
              </>
            )}

            {activePicture === 'starry' && (
              <>
                <Rect x="8" y="8" width="234" height="204" rx="20" fill={getFill('sky')} stroke="#CBD5E1" strokeWidth="2.5" onPress={() => paintRegion('sky')} />
                <Polygon
                  points="125,30 144,78 196,82 156,116 168,166 125,138 82,166 94,116 54,82 106,78"
                  fill={getFill('bigStar')}
                  stroke="#334155"
                  strokeWidth="3.5"
                  onPress={() => paintRegion('bigStar')}
                />
                <Circle cx="46" cy="48" r="18" fill={getFill('moon')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('moon')} />
                <Circle cx="204" cy="168" r="18" fill={getFill('planet')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('planet')} />
              </>
            )}

            {activePicture === 'fox' && (
              <>
                <Rect x="8" y="8" width="234" height="204" rx="20" fill={getFill('bg')} stroke="#CBD5E1" strokeWidth="2.5" onPress={() => paintRegion('bg')} />
                <Polygon points="66,74 58,24 104,54" fill={getFill('earL')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('earL')} />
                <Polygon points="184,74 192,24 146,54" fill={getFill('earR')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('earR')} />
                <Path d="M 76 154 Q 125 138 174 154 L 184 202 L 66 202 Z" fill={getFill('hoodie')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('hoodie')} />
                <Ellipse cx="125" cy="102" rx="56" ry="46" fill={getFill('face')} stroke="#334155" strokeWidth="3" onPress={() => paintRegion('face')} />
                <Circle cx="102" cy="98" r="18" fill="rgba(255,255,255,0.45)" stroke="#2563EB" strokeWidth="4" />
                <Circle cx="148" cy="98" r="18" fill="rgba(255,255,255,0.45)" stroke="#2563EB" strokeWidth="4" />
                <Polygon points="125,160 130,171 142,172 133,180 135,191 125,185 115,191 117,180 108,172 120,171" fill={getFill('star')} stroke="#334155" strokeWidth="2.5" onPress={() => paintRegion('star')} />
              </>
            )}
          </Svg>
        </View>

        <View style={styles.paletteWrap}>
          {PALETTE.map((swatch) => {
            const active = !isErasing && selectedColor === swatch.hex;
            return (
              <TouchableOpacity
                key={swatch.id}
                onPress={() => {
                  playGentleSound('pop', soundEnabled);
                  setIsErasing(false);
                  setSelectedColor(swatch.hex);
                }}
                style={[
                  styles.colorDot,
                  { backgroundColor: swatch.hex },
                  active && styles.colorDotActive,
                ]}
                activeOpacity={0.85}
                accessibilityLabel={swatch.label}
              />
            );
          })}
        </View>

        <View style={styles.toolRow}>
          <TouchableOpacity
            onPress={() => {
              playGentleSound('pop', soundEnabled);
              setIsErasing((e) => !e);
            }}
            style={[styles.toolBtn, isErasing && styles.toolBtnActive]}
            activeOpacity={0.8}
          >
            <AppText size="xs" weight="extrabold" color={isErasing ? '#FFFFFF' : '#475569'}>
              🧽 මකනය
            </AppText>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleResetCurrent}
            style={styles.toolBtn}
            activeOpacity={0.8}
          >
            <AppText size="xs" weight="extrabold" color="#86198F">
              🔄 අලුතින්
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </PipGameShell>
  );
}

const styles = StyleSheet.create({
  picTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  picTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#FAE8FF',
    borderWidth: 1.5,
    borderColor: '#F5D0FE',
  },
  picTabActive: {
    backgroundColor: '#C026D3',
    borderColor: '#A21CAF',
  },
  canvasCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#F5D0FE',
    padding: 16,
    alignItems: 'center',
    gap: 14,
  },
  svgFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFDF7',
    borderRadius: 22,
    padding: 6,
  },
  paletteWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  colorDot: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  colorDotActive: {
    borderColor: '#0F172A',
    transform: [{ scale: 1.12 }],
  },
  toolRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  toolBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  toolBtnActive: {
    backgroundColor: '#475569',
    borderColor: '#334155',
  },
});

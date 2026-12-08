import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Path } from 'react-native-svg';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { getPainLevelInfo, getVasStepColor } from '@/utils/vasScale';

interface VasScaleSliderProps {
  value: number;
  onChange: (value: number) => void;
  hapticEnabled?: boolean;
  label?: string;
}

const FACE_PRESETS = [
  { score: 0, title: 'Không đau' },
  { score: 2, title: 'Nhẹ' },
  { score: 4, title: 'Vừa' },
  { score: 6, title: 'Khá nặng' },
  { score: 8, title: 'Rất đau' },
  { score: 10, title: 'Dữ dội' },
];

function MiniVasFace({ score, active }: { score: number; active: boolean }) {
  const color = getVasStepColor(score);
  const mouthPath =
    score === 0
      ? 'M 10 19 Q 16 25 22 19'
      : score <= 2
      ? 'M 10 20 Q 16 23 22 20'
      : score <= 4
      ? 'M 10 21 L 22 21'
      : score <= 6
      ? 'M 10 23 Q 16 19 22 23'
      : 'M 9 24 Q 16 17 23 24';

  const browTilt = score >= 6;

  return (
    <Svg width={32} height={32} viewBox="0 0 32 32">
      <Circle
        cx={16}
        cy={16}
        r={14}
        fill={active ? color : '#F1F5F9'}
        stroke={color}
        strokeWidth={active ? 2 : 1.5}
      />
      {browTilt ? (
        <>
          <Path
            d="M 9 11 L 14 13"
            stroke={active ? '#FFF' : color}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          <Path
            d="M 23 11 L 18 13"
            stroke={active ? '#FFF' : color}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        </>
      ) : null}
      <Circle cx={11.5} cy={14} r={1.5} fill={active ? '#FFF' : color} />
      <Circle cx={20.5} cy={14} r={1.5} fill={active ? '#FFF' : color} />
      <Path
        d={mouthPath}
        stroke={active ? '#FFF' : color}
        strokeWidth={1.8}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

export function VasScaleSlider({
  value,
  onChange,
  hapticEnabled = true,
  label = 'Thước đo VAS (Visual Analog Scale 0 – 10)',
}: VasScaleSliderProps) {
  const levelInfo = getPainLevelInfo(value);

  const handleSelect = (score: number) => {
    if (hapticEnabled && Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    onChange(score);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>{label}</Text>
        <View
          style={[
            styles.scorePill,
            { backgroundColor: levelInfo.bgColor, borderColor: levelInfo.borderColor },
          ]}
        >
          <Text style={[styles.scorePillText, { color: levelInfo.color }]}>
            {value}/10 • {levelInfo.label}
          </Text>
        </View>
      </View>

      {/* Hàng biểu tượng khuôn mặt Wong-Baker VAS */}
      <View style={styles.facesRow}>
        {FACE_PRESETS.map((preset) => {
          const isClosest =
            Math.abs(value - preset.score) <= 1 &&
            (value === preset.score ||
              (value % 2 === 1 && preset.score === value - 1));
          return (
            <Pressable
              key={preset.score}
              onPress={() => handleSelect(preset.score)}
              style={styles.faceItem}
            >
              <MiniVasFace score={preset.score} active={isClosest} />
              <Text style={styles.faceCaption}>{preset.title}</Text>
            </Pressable>
          );
        })}
      </View>

      {/* Thanh chọn số 0 -> 10 */}
      <View style={styles.scaleRow}>
        {Array.from({ length: 11 }, (_, score) => {
          const active = value === score;
          const stepColor = getVasStepColor(score);
          return (
            <Pressable
              key={score}
              onPress={() => handleSelect(score)}
              style={[
                styles.stepBtn,
                active
                  ? { backgroundColor: stepColor, borderColor: stepColor }
                  : { backgroundColor: Colors.surfaceMuted, borderColor: Colors.border },
              ]}
            >
              <Text
                style={[
                  styles.stepText,
                  active ? styles.stepTextActive : { color: Colors.textSecondary },
                ]}
              >
                {score}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.md,
    flexWrap: 'wrap',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  scorePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  scorePillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  facesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  faceItem: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  faceCaption: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
  },
  stepBtn: {
    flex: 1,
    height: 36,
    borderRadius: Radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontSize: 13,
    fontWeight: '700',
  },
  stepTextActive: {
    color: '#FFFFFF',
  },
});

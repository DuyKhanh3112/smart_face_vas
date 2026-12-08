import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { FaceDetectionBox } from '@/types/vas';
import { getPainLevelInfo } from '@/utils/vasScale';

interface FaceScannerOverlayProps {
  faceBox?: FaceDetectionBox;
  vasScore?: number;
  patientName?: string;
  confidence?: number;
  isScanning?: boolean;
}

const LANDMARK_CONNECTIONS: [string, string][] = [
  ['L_BROW_OUT', 'L_BROW_IN'],
  ['R_BROW_IN', 'R_BROW_OUT'],
  ['L_BROW_IN', 'R_BROW_IN'],
  ['L_EYE', 'NOSE_TIP'],
  ['R_EYE', 'NOSE_TIP'],
  ['L_NOSE', 'NOSE_TIP'],
  ['R_NOSE', 'NOSE_TIP'],
  ['L_MOUTH', 'UPPER_LIP'],
  ['UPPER_LIP', 'R_MOUTH'],
  ['L_MOUTH', 'LOWER_LIP'],
  ['LOWER_LIP', 'R_MOUTH'],
];

export function FaceScannerOverlay({
  faceBox,
  vasScore,
  patientName,
  confidence,
  isScanning = false,
}: FaceScannerOverlayProps) {
  const accentColor =
    vasScore !== undefined ? getPainLevelInfo(vasScore).color : '#14B8A6';

  if (!faceBox) {
    return (
      <View style={styles.overlay} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          {/* Khung hướng dẫn đặt khuôn mặt */}
          <Rect
            x={22}
            y={15}
            width={56}
            height={66}
            rx={28}
            stroke={isScanning ? '#38BDF8' : '#FFFFFFAA'}
            strokeWidth={0.8}
            strokeDasharray="3 2"
            fill="transparent"
          />
        </Svg>
        <View style={styles.guidePill}>
          <Text style={styles.guideText}>
            {isScanning
              ? 'Đang phân tích biểu cảm & nhận diện...'
              : 'Đưa khuôn mặt vào khung oval'}
          </Text>
        </View>
      </View>
    );
  }

  const bx = faceBox.x * 100;
  const by = faceBox.y * 100;
  const bw = faceBox.width * 100;
  const bh = faceBox.height * 100;
  const corner = 6;

  const findPt = (label: string) =>
    faceBox.landmarks.find((pt) => pt.label === label);

  return (
    <View style={styles.overlay} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        {/* Bounding box mờ */}
        <Rect
          x={bx}
          y={by}
          width={bw}
          height={bh}
          rx={3}
          stroke={accentColor}
          strokeOpacity={0.45}
          strokeWidth={0.6}
          fill="transparent"
        />

        {/* 4 góc khung nhận diện */}
        <Line x1={bx} y1={by} x2={bx + corner} y2={by} stroke={accentColor} strokeWidth={1.4} />
        <Line x1={bx} y1={by} x2={bx} y2={by + corner} stroke={accentColor} strokeWidth={1.4} />

        <Line x1={bx + bw} y1={by} x2={bx + bw - corner} y2={by} stroke={accentColor} strokeWidth={1.4} />
        <Line x1={bx + bw} y1={by} x2={bx + bw} y2={by + corner} stroke={accentColor} strokeWidth={1.4} />

        <Line x1={bx} y1={by + bh} x2={bx + corner} y2={by + bh} stroke={accentColor} strokeWidth={1.4} />
        <Line x1={bx} y1={by + bh} x2={bx} y2={by + bh - corner} stroke={accentColor} strokeWidth={1.4} />

        <Line x1={bx + bw} y1={by + bh} x2={bx + bw - corner} y2={by + bh} stroke={accentColor} strokeWidth={1.4} />
        <Line x1={bx + bw} y1={by + bh} x2={bx + bw} y2={by + bh - corner} stroke={accentColor} strokeWidth={1.4} />

        {/* Đường nối landmark FACS */}
        {LANDMARK_CONNECTIONS.map(([a, b]) => {
          const p1 = findPt(a);
          const p2 = findPt(b);
          if (!p1 || !p2) return null;
          return (
            <Line
              key={`${a}-${b}`}
              x1={p1.x * 100}
              y1={p1.y * 100}
              x2={p2.x * 100}
              y2={p2.y * 100}
              stroke="#38BDF8"
              strokeOpacity={0.75}
              strokeWidth={0.45}
            />
          );
        })}

        {/* Các điểm mốc khuôn mặt */}
        {faceBox.landmarks.map((pt) => (
          <Circle
            key={pt.label}
            cx={pt.x * 100}
            cy={pt.y * 100}
            r={0.95}
            fill="#FFFFFF"
            stroke={accentColor}
            strokeWidth={0.45}
          />
        ))}
      </Svg>

      {patientName ? (
        <View style={[styles.badge, { backgroundColor: accentColor }]}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {patientName}
            {confidence !== undefined ? ` • ${confidence.toFixed(1)}%` : ''}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  guidePill: {
    marginBottom: 14,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  guideText: {
    color: '#F8FAFC',
    fontSize: 12,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: 12,
    left: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    maxWidth: '85%',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});

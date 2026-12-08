import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { PainAssessment } from '@/types/vas';
import { formatShortTimeVi, getVasStepColor } from '@/utils/vasScale';

interface PainTrendChartProps {
  assessments: PainAssessment[];
}

export function PainTrendChart({ assessments }: PainTrendChartProps) {
  const recent = [...assessments]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(-8);

  if (recent.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyText}>Chưa có dữ liệu biểu đồ VAS.</Text>
      </View>
    );
  }

  const width = 320;
  const height = 160;
  const padLeft = 28;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const toX = (idx: number) => {
    if (recent.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (recent.length - 1)) * plotW;
  };
  const toY = (vas: number) => padTop + ((10 - vas) / 10) * plotH;

  const points = recent.map((item, idx) => ({
    x: toX(idx),
    y: toY(item.finalVasScore),
    score: item.finalVasScore,
    time: formatShortTimeVi(item.createdAt),
    id: item.id,
  }));

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Biểu đồ diễn tiến mức độ đau (VAS)</Text>
        <Text style={styles.subtitle}>{recent.length} lần đo gần nhất</Text>
      </View>

      <Svg width="100%" height={175} viewBox={`0 0 ${width} ${height}`}>
        {/* Vùng nền mức độ đau: Nặng (7-10), Vừa (4-6), Nhẹ (0-3) */}
        <Rect
          x={padLeft}
          y={toY(10)}
          width={plotW}
          height={toY(7) - toY(10)}
          fill="#FEE2E2"
          opacity={0.45}
        />
        <Rect
          x={padLeft}
          y={toY(7)}
          width={plotW}
          height={toY(4) - toY(7)}
          fill="#FFEDD5"
          opacity={0.45}
        />
        <Rect
          x={padLeft}
          y={toY(4)}
          width={plotW}
          height={toY(0) - toY(4)}
          fill="#DCFCE7"
          opacity={0.45}
        />

        {[0, 3, 6, 10].map((tick) => {
          const y = toY(tick);
          return (
            <React.Fragment key={tick}>
              <Line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#CBD5E1"
                strokeDasharray="3 3"
                strokeWidth={0.8}
              />
              <SvgText
                x={padLeft - 6}
                y={y + 3}
                fontSize={9}
                fill="#64748B"
                textAnchor="end"
              >
                {tick}
              </SvgText>
            </React.Fragment>
          );
        })}

        {points.length > 1 ? (
          <Path
            d={linePath}
            stroke={Colors.primary}
            strokeWidth={2.4}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {points.map((pt) => (
          <React.Fragment key={pt.id}>
            <Circle
              cx={pt.x}
              cy={pt.y}
              r={4.2}
              fill={getVasStepColor(pt.score)}
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
            <SvgText
              x={pt.x}
              y={height - 8}
              fontSize={8.5}
              fill="#64748B"
              textAnchor="middle"
            >
              {pt.time}
            </SvgText>
          </React.Fragment>
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
});

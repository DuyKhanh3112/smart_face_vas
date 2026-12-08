import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { ActionUnits } from '@/types/vas';

interface ActionUnitsCardProps {
  actionUnits: ActionUnits;
  pspiScore: number;
}

interface AuBarItemProps {
  code: string;
  name: string;
  value: number;
  max: number;
  color: string;
}

function AuBarItem({ code, name, value, max, color }: AuBarItemProps) {
  const ratio = Math.max(0, Math.min(1, value / max));
  return (
    <View style={styles.auRow}>
      <View style={styles.auLabelRow}>
        <Text style={styles.auCode}>{code}</Text>
        <Text style={styles.auName}>{name}</Text>
        <Text style={[styles.auValue, { color }]}>
          {value}/{max}
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${Math.round(ratio * 100)}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
}

export function ActionUnitsCard({
  actionUnits,
  pspiScore,
}: ActionUnitsCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Phân tích FACS Action Units</Text>
          <Text style={styles.subtitle}>
            Chỉ số đau khuôn mặt PSPI = {pspiScore} / 16
          </Text>
        </View>
        <View style={styles.pspiBadge}>
          <Text style={styles.pspiText}>PSPI {pspiScore}</Text>
        </View>
      </View>

      <AuBarItem
        code="AU4"
        name="Hạ & nhíu lông mày"
        value={actionUnits.au4BrowLowerer}
        max={5}
        color="#0284C7"
      />
      <AuBarItem
        code="AU6/7"
        name="Nâng má & siết mí mắt"
        value={actionUnits.au6_7OrbitTightener}
        max={5}
        color="#0D9488"
      />
      <AuBarItem
        code="AU9/10"
        name="Nhăn mũi & nâng môi trên"
        value={actionUnits.au9_10LevatorUpperLip}
        max={5}
        color="#EA580C"
      />
      <AuBarItem
        code="AU43"
        name="Nhắm mắt chịu đau"
        value={actionUnits.au43EyesClosed}
        max={1}
        color="#DC2626"
      />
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
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  pspiBadge: {
    backgroundColor: Colors.accentLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  pspiText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  auRow: {
    gap: 6,
  },
  auLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  auCode: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.text,
    width: 54,
  },
  auName: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  auValue: {
    fontSize: 12,
    fontWeight: '700',
  },
  track: {
    height: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
});

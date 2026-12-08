import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { PainTrendChart } from '@/components/PainTrendChart';
import { PatientSelectorBar } from '@/components/PatientSelectorBar';
import { formatDateTimeVi, getPainLevelInfo } from '@/utils/vasScale';

export default function HistoryScreen() {
  const router = useRouter();
  const { patients, assessments } = useApp();
  const [filterPatientId, setFilterPatientId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!filterPatientId) return assessments;
    return assessments.filter((a) => a.patientId === filterPatientId);
  }, [assessments, filterPatientId]);

  const stats = useMemo(() => {
    if (filtered.length === 0) {
      return { total: 0, avgVas: '0.0', maxVas: 0, severeCount: 0 };
    }
    const sum = filtered.reduce((acc, item) => acc + item.finalVasScore, 0);
    const maxVas = Math.max(...filtered.map((item) => item.finalVasScore));
    const severeCount = filtered.filter(
      (item) => item.finalVasScore >= 7
    ).length;
    return {
      total: filtered.length,
      avgVas: (sum / filtered.length).toFixed(1),
      maxVas,
      severeCount,
    };
  }, [filtered]);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.sectionLabel}>Lọc theo bệnh nhân</Text>
      <PatientSelectorBar
        patients={patients}
        selectedPatientId={filterPatientId}
        onSelect={setFilterPatientId}
        showAllOption
        onSelectAll={() => setFilterPatientId(null)}
      />

      {/* Thẻ KPI tổng hợp */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Tổng lần đo</Text>
          <Text style={styles.kpiValue}>{stats.total}</Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>VAS trung bình</Text>
          <Text style={[styles.kpiValue, { color: Colors.primary }]}>
            {stats.avgVas}
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Đỉnh đau cao nhất</Text>
          <Text style={[styles.kpiValue, { color: Colors.warning }]}>
            {stats.maxVas}/10
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Cảnh báo đau nặng</Text>
          <Text style={[styles.kpiValue, { color: Colors.danger }]}>
            {stats.severeCount}
          </Text>
        </View>
      </View>

      {/* Biểu đồ SVG diễn tiến VAS */}
      <PainTrendChart assessments={filtered} />

      {/* Danh sách chi tiết */}
      <Text style={styles.listHeader}>
        Nhật ký đánh giá ({filtered.length})
      </Text>

      {filtered.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="document-text-outline" size={34} color={Colors.textMuted} />
          <Text style={styles.emptyTitle}>Chưa có bản ghi đánh giá nào</Text>
          <Text style={styles.emptyDesc}>
            Hãy chuyển sang tab Quét VAS để thực hiện nhận diện khuôn mặt và
            lưu mức độ đau đầu tiên.
          </Text>
        </View>
      ) : (
        filtered.map((item) => {
          const level = getPainLevelInfo(item.finalVasScore);
          return (
            <Pressable
              key={item.id}
              style={styles.recordCard}
              onPress={() => router.push(`/assessment/${item.id}`)}
            >
              {item.imageUri ? (
                <Image
                  source={{ uri: item.imageUri }}
                  style={styles.thumb}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={[
                    styles.thumbPlaceholder,
                    { backgroundColor: level.bgColor },
                  ]}
                >
                  <Text style={[styles.thumbScore, { color: level.color }]}>
                    {item.finalVasScore}
                  </Text>
                </View>
              )}

              <View style={styles.recordBody}>
                <View style={styles.recordTop}>
                  <Text style={styles.patientName} numberOfLines={1}>
                    {item.patientName}
                  </Text>
                  <View
                    style={[
                      styles.severityPill,
                      { backgroundColor: level.bgColor },
                    ]}
                  >
                    <Text style={[styles.severityText, { color: level.color }]}>
                      VAS {item.finalVasScore}/10 • {level.shortLabel}
                    </Text>
                  </View>
                </View>

                <Text style={styles.recordMeta}>
                  AI VAS: {item.aiVasScore}/10 • PSPI: {item.pspiScore} • Khớp{' '}
                  {item.recognitionConfidence}%
                </Text>

                {item.clinicalNote ? (
                  <Text style={styles.notePreview} numberOfLines={2}>
                    {item.clinicalNote}
                  </Text>
                ) : null}

                <Text style={styles.timestamp}>
                  {formatDateTimeVi(item.createdAt)}
                </Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.textMuted}
              />
            </Pressable>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    gap: 12,
    paddingBottom: 36,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  listHeader: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
    marginTop: 4,
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xxl,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  emptyDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  thumb: {
    width: 56,
    height: 68,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  thumbPlaceholder: {
    width: 56,
    height: 68,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbScore: {
    fontSize: 22,
    fontWeight: '900',
  },
  recordBody: {
    flex: 1,
    gap: 3,
  },
  recordTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  patientName: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '800',
    color: Colors.text,
  },
  severityPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  severityText: {
    fontSize: 11,
    fontWeight: '700',
  },
  recordMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  notePreview: {
    fontSize: 12,
    color: Colors.text,
  },
  timestamp: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
});

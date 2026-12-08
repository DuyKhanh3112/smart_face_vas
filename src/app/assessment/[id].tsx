import React from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { formatDateTimeVi, getPainLevelInfo } from '@/utils/vasScale';
import { FaceScannerOverlay } from '@/components/FaceScannerOverlay';
import { ActionUnitsCard } from '@/components/ActionUnitsCard';

export default function AssessmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { assessments, deleteAssessment } = useApp();

  const item = assessments.find((a) => a.id === id);

  if (!item) {
    return (
      <View style={styles.notFound}>
        <Text style={styles.notFoundTitle}>Không tìm thấy bản ghi đánh giá</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  const level = getPainLevelInfo(item.finalVasScore);

  const handleDelete = () => {
    Alert.alert('Xóa bản ghi', 'Bạn có chắc muốn xóa lần đánh giá VAS này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: async () => {
          await deleteAssessment(item.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {item.imageUri ? (
        <View style={styles.photoCard}>
          <Image
            source={{ uri: item.imageUri }}
            style={styles.photo}
            resizeMode="cover"
          />
          <FaceScannerOverlay
            faceBox={item.faceBox}
            vasScore={item.finalVasScore}
            patientName={item.patientName}
            confidence={item.recognitionConfidence}
          />
        </View>
      ) : null}

      <View
        style={[
          styles.heroCard,
          { backgroundColor: level.bgColor, borderColor: level.borderColor },
        ]}
      >
        <View style={styles.heroTop}>
          <View style={styles.heroLeft}>
            <Text style={styles.patientName}>{item.patientName}</Text>
            <Text style={styles.patientMeta}>
              {item.patientCode} • {formatDateTimeVi(item.createdAt)}
            </Text>
            <Text style={styles.patientMeta}>
              Khớp khuôn mặt: {item.recognitionConfidence}% • Nguồn:{' '}
              {item.inferenceMode === 'remote_api'
                ? 'AI Server'
                : 'FACS Offline'}
            </Text>
          </View>
          <View style={[styles.scoreBox, { backgroundColor: level.color }]}>
            <Text style={styles.scoreNum}>{item.finalVasScore}</Text>
            <Text style={styles.scoreLabel}>VAS / 10</Text>
          </View>
        </View>

        <View style={styles.compareRow}>
          <View style={styles.compareChip}>
            <Text style={styles.compareLabel}>AI dự đoán</Text>
            <Text style={styles.compareVal}>{item.aiVasScore}/10</Text>
          </View>
          <View style={styles.compareChip}>
            <Text style={styles.compareLabel}>Xác nhận lâm sàng</Text>
            <Text style={styles.compareVal}>{item.selfReportedVasScore}/10</Text>
          </View>
          <View style={styles.compareChip}>
            <Text style={styles.compareLabel}>Mức độ</Text>
            <Text style={[styles.compareVal, { color: level.color }]}>
              {level.shortLabel}
            </Text>
          </View>
        </View>
      </View>

      <ActionUnitsCard
        actionUnits={item.actionUnits}
        pspiScore={item.pspiScore}
      />

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Ghi chú & Khuyến nghị xử trí</Text>
        <Text style={styles.noteText}>
          {item.clinicalNote || 'Không có ghi chú bổ sung.'}
        </Text>
        <View style={styles.recBox}>
          <Ionicons name="medkit-outline" size={18} color={level.color} />
          <Text style={styles.recText}>{level.recommendation}</Text>
        </View>
      </View>

      <Pressable style={styles.deleteBtn} onPress={handleDelete}>
        <Ionicons name="trash-outline" size={18} color={Colors.danger} />
        <Text style={styles.deleteBtnText}>Xóa bản ghi đánh giá này</Text>
      </Pressable>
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
    gap: 14,
    paddingBottom: 36,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 24,
  },
  notFoundTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  backBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  backBtnText: {
    color: '#FFF',
    fontWeight: '700',
  },
  photoCard: {
    height: 300,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    position: 'relative',
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  heroCard: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    gap: 12,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  heroLeft: {
    flex: 1,
    gap: 3,
  },
  patientName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  patientMeta: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  scoreBox: {
    width: 72,
    height: 72,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNum: {
    color: '#FFF',
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 30,
  },
  scoreLabel: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '700',
  },
  compareRow: {
    flexDirection: 'row',
    gap: 8,
  },
  compareChip: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: Radius.md,
    padding: 10,
    gap: 2,
  },
  compareLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  compareVal: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  noteText: {
    fontSize: 13.5,
    color: Colors.text,
    lineHeight: 20,
  },
  recBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: Colors.surfaceMuted,
    padding: 12,
    borderRadius: Radius.md,
    alignItems: 'flex-start',
  },
  recText: {
    flex: 1,
    fontSize: 12.5,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    height: 46,
    borderRadius: Radius.md,
  },
  deleteBtnText: {
    color: Colors.danger,
    fontWeight: '700',
    fontSize: 14,
  },
});

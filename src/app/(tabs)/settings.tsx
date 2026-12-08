import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { testBackendHealth } from '@/services/painAnalysisService';

export default function SettingsScreen() {
  const { settings, updateSettings, resetDemoData } = useApp();
  const [apiInput, setApiInput] = useState(settings.apiBaseUrl);
  const [testing, setTesting] = useState(false);

  const handleSaveApiUrl = async () => {
    const cleaned = apiInput.trim();
    if (!cleaned) {
      Alert.alert('Lỗi', 'Vui lòng nhập địa chỉ URL của AI Server.');
      return;
    }
    await updateSettings({ apiBaseUrl: cleaned });
    Alert.alert('Đã lưu', 'Đã cập nhật địa chỉ AI Server.');
  };

  const handleTestServer = async () => {
    setTesting(true);
    try {
      const res = await testBackendHealth(apiInput.trim());
      Alert.alert(res.ok ? 'Thành công' : 'Thất bại', res.message);
    } finally {
      setTesting(false);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Khôi phục dữ liệu mẫu',
      'Thao tác này sẽ đưa danh sách bệnh nhân và lịch sử VAS về dữ liệu mẫu ban đầu.',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Khôi phục',
          style: 'destructive',
          onPress: () => resetDemoData(),
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Chế độ suy luận AI */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Chế độ nhận diện & phân tích đau</Text>
        <Text style={styles.cardDesc}>
          Chọn chạy mô phỏng FACS offline ngay trên điện thoại hoặc kết nối tới
          AI Server (FastAPI / MediaPipe / PyTorch / DeepFace) để suy luận mô
          hình thực tế.
        </Text>

        <View style={styles.modeRow}>
          <Pressable
            style={[
              styles.modeOption,
              settings.inferenceMode === 'local_demo' && styles.modeOptionActive,
            ]}
            onPress={() => updateSettings({ inferenceMode: 'local_demo' })}
          >
            <Ionicons
              name="phone-portrait-outline"
              size={20}
              color={
                settings.inferenceMode === 'local_demo'
                  ? Colors.primary
                  : Colors.textSecondary
              }
            />
            <Text
              style={[
                styles.modeOptionTitle,
                settings.inferenceMode === 'local_demo' && {
                  color: Colors.primary,
                },
              ]}
            >
              Offline Demo (FACS)
            </Text>
            <Text style={styles.modeOptionSub}>
              Chạy độc lập, không cần server
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.modeOption,
              settings.inferenceMode === 'remote_api' && styles.modeOptionActive,
            ]}
            onPress={() => updateSettings({ inferenceMode: 'remote_api' })}
          >
            <Ionicons
              name="cloud-outline"
              size={20}
              color={
                settings.inferenceMode === 'remote_api'
                  ? Colors.primary
                  : Colors.textSecondary
              }
            />
            <Text
              style={[
                styles.modeOptionTitle,
                settings.inferenceMode === 'remote_api' && {
                  color: Colors.primary,
                },
              ]}
            >
              Remote AI Server
            </Text>
            <Text style={styles.modeOptionSub}>
              Gửi ảnh tới REST API (/analyze)
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Cấu hình API Server */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Kết nối AI Backend (REST API)</Text>
        <Text style={styles.cardDesc}>
          Nhập URL máy chủ Python/FastAPI xử lý nhận diện khuôn mặt & dự đoán
          FACS Action Units + VAS.
        </Text>

        <TextInput
          style={styles.input}
          value={apiInput}
          onChangeText={setApiInput}
          placeholder="http://192.168.1.100:8000"
          autoCapitalize="none"
          autoCorrect={false}
        />

        <View style={styles.btnRow}>
          <Pressable
            style={[styles.secondaryBtn, styles.flex1]}
            onPress={handleTestServer}
            disabled={testing}
          >
            <Text style={styles.secondaryBtnText}>
              {testing ? 'Đang kiểm tra...' : 'Kiểm tra /health'}
            </Text>
          </Pressable>
          <Pressable
            style={[styles.primaryBtn, styles.flex1]}
            onPress={handleSaveApiUrl}
          >
            <Text style={styles.primaryBtnText}>Lưu URL</Text>
          </Pressable>
        </View>

        <View style={styles.apiSpecBox}>
          <Text style={styles.apiSpecTitle}>Chuẩn JSON POST /analyze:</Text>
          <Text style={styles.apiSpecCode}>
            {`Request: { imageBase64, patientHintId }\nResponse: {\n  faceDetected, matchedPatientId,\n  recognitionConfidence, aiVasScore,\n  pspiScore, actionUnits: {\n    au4BrowLowerer, au6_7OrbitTightener,\n    au9_10LevatorUpperLip, au43EyesClosed\n  }\n}`}
          </Text>
        </View>
      </View>

      {/* Tùy chọn trải nghiệm */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Tùy chọn thiết bị</Text>
        <View style={styles.switchRow}>
          <View style={styles.switchLabelCol}>
            <Text style={styles.switchTitle}>Phản hồi rung (Haptics)</Text>
            <Text style={styles.switchSub}>
              Rung nhẹ khi chọn mức VAS hoặc hoàn tất quét khuôn mặt
            </Text>
          </View>
          <Switch
            value={settings.hapticFeedback}
            onValueChange={(val) => updateSettings({ hapticFeedback: val })}
            trackColor={{ true: Colors.primary, false: '#CBD5E1' }}
          />
        </View>
      </View>

      {/* Dữ liệu & Khôi phục */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quản lý dữ liệu</Text>
        <Pressable style={styles.dangerBtn} onPress={handleReset}>
          <Ionicons name="refresh-circle-outline" size={20} color={Colors.danger} />
          <Text style={styles.dangerBtnText}>
            Khôi phục dữ liệu bệnh nhân & lịch sử mẫu
          </Text>
        </Pressable>
      </View>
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
  cardDesc: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modeOption: {
    flex: 1,
    padding: 12,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceMuted,
    gap: 4,
  },
  modeOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  modeOptionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.text,
  },
  modeOptionSub: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  input: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 13.5,
    color: Colors.text,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
  },
  secondaryBtn: {
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: Colors.text,
    fontWeight: '700',
    fontSize: 13,
  },
  apiSpecBox: {
    backgroundColor: '#0F172A',
    borderRadius: Radius.md,
    padding: 12,
    gap: 6,
    marginTop: 4,
  },
  apiSpecTitle: {
    color: '#38BDF8',
    fontSize: 11.5,
    fontWeight: '700',
  },
  apiSpecCode: {
    color: '#E2E8F0',
    fontSize: 11,
    fontFamily: 'monospace',
    lineHeight: 16,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchLabelCol: {
    flex: 1,
    gap: 2,
  },
  switchTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  switchSub: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    height: 44,
    borderRadius: Radius.md,
  },
  dangerBtnText: {
    color: Colors.danger,
    fontSize: 13.5,
    fontWeight: '700',
  },
});

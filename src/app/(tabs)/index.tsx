import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { Colors, Radius, Spacing } from '@/constants/theme';
import {
  analyzeFacePain,
  DemoPainPreset,
} from '@/services/painAnalysisService';
import { AnalysisResult } from '@/types/vas';
import { getPainLevelInfo, getSeverityFromVas } from '@/utils/vasScale';
import { FaceScannerOverlay } from '@/components/FaceScannerOverlay';
import { VasScaleSlider } from '@/components/VasScaleSlider';
import { ActionUnitsCard } from '@/components/ActionUnitsCard';
import { PatientSelectorBar } from '@/components/PatientSelectorBar';

const DEMO_PRESETS: { key: DemoPainPreset; label: string }[] = [
  { key: 'auto', label: 'Tự động' },
  { key: 'none', label: 'Không đau' },
  { key: 'mild', label: 'Nhẹ' },
  { key: 'moderate', label: 'Vừa' },
  { key: 'severe', label: 'Nặng' },
];

export default function ScanVasScreen() {
  const {
    patients,
    selectedPatientId,
    setSelectedPatientId,
    settings,
    addAssessment,
  } = useApp();

  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<'front' | 'back'>('front');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [demoPreset, setDemoPreset] = useState<DemoPainPreset>('auto');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [selfVas, setSelfVas] = useState<number>(0);
  const [clinicalNote, setClinicalNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const selectedPatient = patients.find((p) => p.id === selectedPatientId);

  const runAnalysis = async (imageUri?: string, imageBase64?: string) => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeFacePain({
        imageUri,
        imageBase64,
        patients,
        selectedPatientId,
        inferenceMode: settings.inferenceMode,
        apiBaseUrl: settings.apiBaseUrl,
        demoPreset,
      });
      setAnalysis(result);
      setSelfVas(result.aiVasScore);
      if (result.matchedPatientId) {
        setSelectedPatientId(result.matchedPatientId);
      }
      if (settings.hapticFeedback && Platform.OS !== 'web') {
        Haptics.notificationAsync(
          result.aiVasScore >= 7
            ? Haptics.NotificationFeedbackType.Warning
            : Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Không thể phân tích hình ảnh.';
      Alert.alert('Lỗi phân tích AI', msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCaptureCamera = async () => {
    if (!cameraRef.current) {
      await runAnalysis();
      return;
    }
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        base64: settings.inferenceMode === 'remote_api',
      });
      if (photo?.uri) {
        setCapturedUri(photo.uri);
        await runAnalysis(photo.uri, photo.base64);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi chụp ảnh camera';
      Alert.alert('Không thể chụp ảnh', msg);
    }
  };

  const handlePickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(
        'Thiếu quyền truy cập',
        'Vui lòng cấp quyền thư viện ảnh để chọn ảnh khuôn mặt.'
      );
      return;
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.75,
      base64: settings.inferenceMode === 'remote_api',
    });

    if (!picked.canceled && picked.assets[0]) {
      const asset = picked.assets[0];
      setCapturedUri(asset.uri);
      await runAnalysis(asset.uri, asset.base64 ?? undefined);
    }
  };

  const handleResetScan = () => {
    setCapturedUri(null);
    setAnalysis(null);
    setClinicalNote('');
  };

  const handleSaveAssessment = async () => {
    if (!analysis) return;
    const patient =
      patients.find((p) => p.id === (analysis.matchedPatientId ?? selectedPatientId)) ??
      selectedPatient;

    if (!patient) {
      Alert.alert(
        'Chưa có bệnh nhân',
        'Vui lòng thêm bệnh nhân ở tab Bệnh nhân trước khi lưu.'
      );
      return;
    }

    setIsSaving(true);
    try {
      await addAssessment({
        patientId: patient.id,
        patientName: patient.fullName,
        patientCode: patient.code,
        recognitionConfidence: analysis.recognitionConfidence,
        imageUri: capturedUri ?? undefined,
        aiVasScore: analysis.aiVasScore,
        selfReportedVasScore: selfVas,
        finalVasScore: selfVas,
        pspiScore: analysis.pspiScore,
        severity: getSeverityFromVas(selfVas),
        actionUnits: analysis.actionUnits,
        faceBox: analysis.faceBox,
        inferenceMode: analysis.inferenceMode,
        clinicalNote:
          clinicalNote.trim() ||
          `AI đề xuất VAS ${analysis.aiVasScore}/10 (PSPI ${analysis.pspiScore}).`,
      });

      if (settings.hapticFeedback && Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
          () => {}
        );
      }
      Alert.alert(
        'Đã lưu kết quả VAS',
        `Đã ghi nhận mức đau ${selfVas}/10 cho bệnh nhân ${patient.fullName}.`
      );
      handleResetScan();
    } finally {
      setIsSaving(false);
    }
  };

  const levelInfo = analysis ? getPainLevelInfo(selfVas) : null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Thanh trạng thái chế độ AI */}
      <View style={styles.modeBanner}>
        <View style={styles.modeLeft}>
          <View
            style={[
              styles.dot,
              {
                backgroundColor:
                  settings.inferenceMode === 'remote_api'
                    ? '#0284C7'
                    : '#0D9488',
              },
            ]}
          />
          <Text style={styles.modeText}>
            {settings.inferenceMode === 'remote_api'
              ? `AI Server: ${settings.apiBaseUrl}`
              : 'Chế độ Mô phỏng FACS & VAS Offline'}
          </Text>
        </View>
        <Text style={styles.modeBadge}>PSPI → VAS</Text>
      </View>

      {/* Chọn nhanh bệnh nhân */}
      <Text style={styles.sectionLabel}>Đối tượng đánh giá</Text>
      <PatientSelectorBar
        patients={patients}
        selectedPatientId={selectedPatientId}
        onSelect={setSelectedPatientId}
      />

      {/* Khung Camera / Ảnh đã chụp */}
      <View style={styles.cameraCard}>
        <View style={styles.cameraViewport}>
          {capturedUri ? (
            <>
              <Image
                source={{ uri: capturedUri }}
                style={styles.previewImage}
                resizeMode="cover"
              />
              <FaceScannerOverlay
                faceBox={analysis?.faceBox}
                vasScore={analysis?.aiVasScore}
                patientName={analysis?.matchedPatientName}
                confidence={analysis?.recognitionConfidence}
                isScanning={isAnalyzing}
              />
            </>
          ) : permission?.granted ? (
            <>
              <CameraView
                ref={cameraRef}
                style={styles.camera}
                facing={facing}
              />
              <FaceScannerOverlay
                faceBox={analysis?.faceBox}
                vasScore={analysis?.aiVasScore}
                patientName={analysis?.matchedPatientName}
                confidence={analysis?.recognitionConfidence}
                isScanning={isAnalyzing}
              />
              <Pressable
                style={styles.flipBtn}
                onPress={() =>
                  setFacing((prev) => (prev === 'front' ? 'back' : 'front'))
                }
              >
                <Ionicons name="camera-reverse-outline" size={22} color="#FFF" />
              </Pressable>
            </>
          ) : (
            <View style={styles.permissionBox}>
              <Ionicons
                name="videocam-off-outline"
                size={42}
                color={Colors.primary}
              />
              <Text style={styles.permissionTitle}>
                Cần quyền Camera để quét khuôn mặt
              </Text>
              <Text style={styles.permissionDesc}>
                Bạn có thể cấp quyền camera hoặc chọn ảnh khuôn mặt từ thư viện
                / chạy phân tích mẫu thử.
              </Text>
              <Pressable style={styles.primaryBtn} onPress={requestPermission}>
                <Text style={styles.primaryBtnText}>Cấp quyền Camera</Text>
              </Pressable>
            </View>
          )}

          {isAnalyzing ? (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#FFFFFF" />
              <Text style={styles.loadingText}>
                Đang nhận diện khuôn mặt & trích xuất FACS...
              </Text>
            </View>
          ) : null}
        </View>

        {/* Tùy chọn mẫu thử khi chạy Offline Demo */}
        {settings.inferenceMode === 'local_demo' ? (
          <View style={styles.presetSection}>
            <Text style={styles.presetLabel}>
              Kịch bản mô phỏng biểu cảm đau (Demo):
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetRow}
            >
              {DEMO_PRESETS.map((item) => {
                const active = demoPreset === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setDemoPreset(item.key)}
                    style={[
                      styles.presetChip,
                      active && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        active && styles.presetTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* Nút điều khiển chụp / chọn ảnh / quét lại */}
        <View style={styles.actionBar}>
          <Pressable
            style={[styles.secondaryBtn, styles.flex1]}
            onPress={handlePickImage}
            disabled={isAnalyzing}
          >
            <Ionicons name="images-outline" size={18} color={Colors.primary} />
            <Text style={styles.secondaryBtnText}>Chọn ảnh</Text>
          </Pressable>

          {capturedUri || analysis ? (
            <Pressable
              style={[styles.secondaryBtn, styles.flex1]}
              onPress={handleResetScan}
              disabled={isAnalyzing}
            >
              <Ionicons name="refresh-outline" size={18} color={Colors.text} />
              <Text style={[styles.secondaryBtnText, { color: Colors.text }]}>
                Quét mới
              </Text>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.captureBtn, styles.flex2]}
              onPress={
                permission?.granted ? handleCaptureCamera : () => runAnalysis()
              }
              disabled={isAnalyzing}
            >
              <Ionicons name="scan" size={18} color="#FFFFFF" />
              <Text style={styles.captureBtnText}>
                {permission?.granted ? 'Chụp & Đo VAS' : 'Phân tích mẫu'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Kết quả phân tích AI & Thước đo VAS xác nhận */}
      {analysis && levelInfo ? (
        <View style={styles.resultStack}>
          {/* Thẻ kết quả tổng hợp */}
          <View
            style={[
              styles.summaryCard,
              {
                backgroundColor: levelInfo.bgColor,
                borderColor: levelInfo.borderColor,
              },
            ]}
          >
            <View style={styles.summaryTop}>
              <View style={styles.summaryTitleCol}>
                <Text style={styles.summaryEyebrow}>
                  NHẬN DIỆN KHUÔN MẶT & MỨC ĐỘ ĐAU
                </Text>
                <Text style={styles.summaryPatient}>
                  {analysis.matchedPatientName}
                </Text>
                <Text style={styles.summaryConfidence}>
                  Độ khớp khuôn mặt: {analysis.recognitionConfidence}% • Thời
                  gian xử lý: {analysis.processingMs} ms
                </Text>
              </View>
              <View
                style={[
                  styles.vasBigBox,
                  { backgroundColor: levelInfo.color },
                ]}
              >
                <Text style={styles.vasBigNumber}>{analysis.aiVasScore}</Text>
                <Text style={styles.vasBigUnit}>AI VAS</Text>
              </View>
            </View>

            <View style={styles.recommendationBox}>
              <Ionicons
                name="medical-outline"
                size={18}
                color={levelInfo.color}
              />
              <Text style={[styles.recommendationText, { color: Colors.text }]}>
                {levelInfo.recommendation}
              </Text>
            </View>
          </View>

          {/* Phân tích 4 nhóm cơ mặt FACS */}
          <ActionUnitsCard
            actionUnits={analysis.actionUnits}
            pspiScore={analysis.pspiScore}
          />

          {/* Thước đo VAS hiệu chỉnh lâm sàng */}
          <VasScaleSlider
            value={selfVas}
            onChange={setSelfVas}
            hapticEnabled={settings.hapticFeedback}
            label="Xác nhận VAS lâm sàng / Tự đánh giá"
          />

          {/* Ghi chú lâm sàng & Lưu */}
          <View style={styles.noteCard}>
            <Text style={styles.noteTitle}>Ghi chú lâm sàng</Text>
            <TextInput
              style={styles.noteInput}
              placeholder="Ví dụ: Đau tăng khi xoay trở, đã dùng thuốc giảm đau..."
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={3}
              value={clinicalNote}
              onChangeText={setClinicalNote}
            />
            <Pressable
              style={[styles.saveBtn, isSaving && { opacity: 0.65 }]}
              onPress={handleSaveAssessment}
              disabled={isSaving}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" />
              <Text style={styles.saveBtnText}>
                {isSaving ? 'Đang lưu...' : 'Lưu vào hồ sơ theo dõi VAS'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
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
    paddingBottom: 40,
    gap: 12,
  },
  modeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  modeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  modeBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 2,
  },
  cameraCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cameraViewport: {
    height: 330,
    backgroundColor: '#0F172A',
    position: 'relative',
  },
  camera: {
    flex: 1,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  flipBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    backgroundColor: '#F1F5F9',
    gap: 10,
  },
  permissionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
    textAlign: 'center',
  },
  permissionDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  primaryBtn: {
    marginTop: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 20,
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  presetSection: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    gap: 8,
  },
  presetLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  presetRow: {
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.accent,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  presetTextActive: {
    color: Colors.accent,
    fontWeight: '700',
  },
  actionBar: {
    flexDirection: 'row',
    gap: 10,
    padding: Spacing.md,
  },
  flex1: {
    flex: 1,
  },
  flex2: {
    flex: 1.5,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceMuted,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  captureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.primary,
  },
  captureBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  resultStack: {
    gap: 12,
  },
  summaryCard: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    gap: 12,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryTitleCol: {
    flex: 1,
    gap: 3,
  },
  summaryEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: Colors.textSecondary,
  },
  summaryPatient: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
  },
  summaryConfidence: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  vasBigBox: {
    width: 68,
    height: 68,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vasBigNumber: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '900',
    lineHeight: 28,
  },
  vasBigUnit: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  recommendationBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    padding: 10,
    borderRadius: Radius.md,
    alignItems: 'flex-start',
  },
  recommendationText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '500',
  },
  noteCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  noteTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  noteInput: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 12,
    minHeight: 76,
    textAlignVertical: 'top',
    fontSize: 13.5,
    color: Colors.text,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    height: 48,
    borderRadius: Radius.md,
    marginTop: 4,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

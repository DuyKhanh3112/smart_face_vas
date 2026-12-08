import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { getPainLevelInfo } from '@/utils/vasScale';

export default function PatientsScreen() {
  const {
    patients,
    assessments,
    selectedPatientId,
    setSelectedPatientId,
    addPatient,
    deletePatient,
  } = useApp();

  const [modalVisible, setModalVisible] = useState(false);
  const [fullName, setFullName] = useState('');
  const [code, setCode] = useState('');
  const [age, setAge] = useState('35');
  const [gender, setGender] = useState<'Nam' | 'Nữ' | 'Khác'>('Nam');
  const [department, setDepartment] = useState('Ngoại tổng quát');
  const [diagnosis, setDiagnosis] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | undefined>(undefined);

  const pickFacePhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Thiếu quyền', 'Cần quyền truy cập thư viện ảnh.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      setAvatarUri(res.assets[0].uri);
    }
  };

  const handleCreatePatient = async () => {
    if (!fullName.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập họ tên bệnh nhân.');
      return;
    }
    const parsedAge = Number.parseInt(age, 10);
    await addPatient({
      fullName: fullName.trim(),
      code:
        code.trim() ||
        `BN-2026-${String(patients.length + 1).padStart(3, '0')}`,
      age: Number.isNaN(parsedAge) ? 35 : parsedAge,
      gender,
      department: department.trim() || 'Đa khoa',
      diagnosis: diagnosis.trim() || 'Theo dõi mức độ đau VAS',
      avatarUri,
    });
    setModalVisible(false);
    setFullName('');
    setCode('');
    setDiagnosis('');
    setAvatarUri(undefined);
  };

  const handleDelete = (id: string, name: string) => {
    Alert.alert(
      'Xóa hồ sơ bệnh nhân',
      `Bạn có chắc muốn xóa hồ sơ của ${name}?`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => deletePatient(id),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerBanner}>
          <View style={styles.headerTextCol}>
            <Text style={styles.bannerTitle}>Cơ sở dữ liệu khuôn mặt</Text>
            <Text style={styles.bannerSub}>
              {patients.length} hồ sơ đang hoạt động • Chạm để chọn làm đối
              tượng quét VAS
            </Text>
          </View>
          <Pressable
            style={styles.addBtn}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="person-add-outline" size={18} color="#FFF" />
            <Text style={styles.addBtnText}>Thêm mới</Text>
          </Pressable>
        </View>

        {patients.map((patient) => {
          const isSelected = patient.id === selectedPatientId;
          const patientAssessments = assessments.filter(
            (a) => a.patientId === patient.id
          );
          const latest = patientAssessments[0];
          const latestInfo = latest
            ? getPainLevelInfo(latest.finalVasScore)
            : null;

          return (
            <Pressable
              key={patient.id}
              onPress={() => setSelectedPatientId(patient.id)}
              style={[
                styles.card,
                isSelected && {
                  borderColor: Colors.primary,
                  borderWidth: 1.8,
                },
              ]}
            >
              <View style={styles.cardTop}>
                {patient.avatarUri ? (
                  <Image
                    source={{ uri: patient.avatarUri }}
                    style={styles.avatar}
                  />
                ) : (
                  <View style={styles.avatarPlaceholder}>
                    <Ionicons
                      name="person"
                      size={24}
                      color={Colors.primary}
                    />
                  </View>
                )}

                <View style={styles.infoCol}>
                  <View style={styles.nameRow}>
                    <Text style={styles.name}>{patient.fullName}</Text>
                    {isSelected ? (
                      <View style={styles.activeTag}>
                        <Text style={styles.activeTagText}>Đang chọn</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.meta}>
                    {patient.code} • {patient.age} tuổi • {patient.gender} •{' '}
                    {patient.department}
                  </Text>
                  <Text style={styles.diagnosis} numberOfLines={2}>
                    {patient.diagnosis}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleDelete(patient.id, patient.fullName)}
                  hitSlop={10}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={Colors.textMuted}
                  />
                </Pressable>
              </View>

              <View style={styles.cardBottom}>
                <Text style={styles.scanCount}>
                  Số lần đo VAS: {patientAssessments.length}
                </Text>
                {latest && latestInfo ? (
                  <View
                    style={[
                      styles.vasBadge,
                      { backgroundColor: latestInfo.bgColor },
                    ]}
                  >
                    <Text
                      style={[styles.vasBadgeText, { color: latestInfo.color }]}
                    >
                      Gần nhất: VAS {latest.finalVasScore}/10 (
                      {latestInfo.shortLabel})
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.noScan}>Chưa có lần đo</Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Modal thêm bệnh nhân mới */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Đăng ký khuôn mặt bệnh nhân</Text>
              <Pressable onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.formStack}>
              <Pressable style={styles.avatarPicker} onPress={pickFacePhoto}>
                {avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
                    style={styles.pickedAvatar}
                  />
                ) : (
                  <>
                    <Ionicons
                      name="camera-outline"
                      size={26}
                      color={Colors.primary}
                    />
                    <Text style={styles.avatarPickerText}>
                      Chọn ảnh khuôn mặt mẫu
                    </Text>
                  </>
                )}
              </Pressable>

              <Text style={styles.fieldLabel}>Họ và tên *</Text>
              <TextInput
                style={styles.input}
                placeholder="VD: Phạm Thị Lan"
                value={fullName}
                onChangeText={setFullName}
              />

              <View style={styles.row2}>
                <View style={styles.flex1}>
                  <Text style={styles.fieldLabel}>Mã bệnh nhân</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="BN-2026-004"
                    value={code}
                    onChangeText={setCode}
                  />
                </View>
                <View style={{ width: 96 }}>
                  <Text style={styles.fieldLabel}>Tuổi</Text>
                  <TextInput
                    style={styles.input}
                    keyboardType="numeric"
                    value={age}
                    onChangeText={setAge}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Giới tính</Text>
              <View style={styles.genderRow}>
                {(['Nam', 'Nữ', 'Khác'] as const).map((g) => (
                  <Pressable
                    key={g}
                    onPress={() => setGender(g)}
                    style={[
                      styles.genderChip,
                      gender === g && styles.genderChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.genderText,
                        gender === g && styles.genderTextActive,
                      ]}
                    >
                      {g}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Khoa / Phòng</Text>
              <TextInput
                style={styles.input}
                placeholder="VD: Ngoại chấn thương"
                value={department}
                onChangeText={setDepartment}
              />

              <Text style={styles.fieldLabel}>Chẩn đoán / Ghi chú</Text>
              <TextInput
                style={styles.input}
                placeholder="VD: Hậu phẫu ngày 1"
                value={diagnosis}
                onChangeText={setDiagnosis}
              />

              <Pressable
                style={styles.submitBtn}
                onPress={handleCreatePatient}
              >
                <Text style={styles.submitBtnText}>Lưu hồ sơ bệnh nhân</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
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
    paddingBottom: 32,
  },
  headerBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text,
  },
  bannerSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 3,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  addBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 13,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  avatarPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  name: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Colors.text,
  },
  activeTag: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  activeTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  meta: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  diagnosis: {
    fontSize: 12.5,
    color: Colors.text,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceMuted,
  },
  scanCount: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  vasBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  vasBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  noScan: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    padding: Spacing.lg,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  formStack: {
    gap: 10,
    paddingBottom: 24,
  },
  avatarPicker: {
    alignSelf: 'center',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    gap: 4,
    marginBottom: 4,
  },
  pickedAvatar: {
    width: '100%',
    height: '100%',
  },
  avatarPickerText: {
    fontSize: 11,
    color: Colors.primaryDark,
    fontWeight: '700',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.text,
  },
  input: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: Colors.text,
  },
  row2: {
    flexDirection: 'row',
    gap: 10,
  },
  flex1: {
    flex: 1,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 8,
  },
  genderChip: {
    flex: 1,
    height: 40,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceMuted,
  },
  genderChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  genderText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  genderTextActive: {
    color: '#FFFFFF',
  },
  submitBtn: {
    marginTop: 10,
    backgroundColor: Colors.primary,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});

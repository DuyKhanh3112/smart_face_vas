import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppSettings, PainAssessment, Patient } from '@/types/vas';
import { calculatePspi, getSeverityFromVas, pspiToVas } from '@/utils/vasScale';

const KEYS = {
  PATIENTS: '@smart_face_vas/patients_v1',
  ASSESSMENTS: '@smart_face_vas/assessments_v1',
  SETTINGS: '@smart_face_vas/settings_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  inferenceMode: 'local_demo',
  apiBaseUrl: 'http://192.168.1.100:8000',
  autoCaptureSave: false,
  hapticFeedback: true,
};

export function createSeedPatients(): Patient[] {
  const now = new Date();
  const iso = (hoursAgo: number) =>
    new Date(now.getTime() - hoursAgo * 3600 * 1000).toISOString();

  return [
    {
      id: 'pat-01',
      code: 'BN-2026-001',
      fullName: 'Nguyễn Văn An',
      age: 45,
      gender: 'Nam',
      department: 'Ngoại chấn thương',
      diagnosis: 'Hậu phẫu kết hợp xương đùi ngày thứ 2',
      createdAt: iso(72),
    },
    {
      id: 'pat-02',
      code: 'BN-2026-002',
      fullName: 'Trần Thị Minh Châu',
      age: 34,
      gender: 'Nữ',
      department: 'Nội thần kinh',
      diagnosis: 'Đau nửa đầu Migraine cấp',
      createdAt: iso(48),
    },
    {
      id: 'pat-03',
      code: 'BN-2026-003',
      fullName: 'Lê Hoàng Nam',
      age: 62,
      gender: 'Nam',
      department: 'Hồi sức tích cực',
      diagnosis: 'Theo dõi đau sau phẫu thuật bụng',
      createdAt: iso(24),
    },
  ];
}

export function createSeedAssessments(): PainAssessment[] {
  const now = new Date();
  const iso = (hoursAgo: number) =>
    new Date(now.getTime() - hoursAgo * 3600 * 1000).toISOString();

  const samples = [
    {
      id: 'asm-01',
      patientId: 'pat-01',
      patientName: 'Nguyễn Văn An',
      patientCode: 'BN-2026-001',
      recognitionConfidence: 96.4,
      actionUnits: {
        au4BrowLowerer: 4,
        au6_7OrbitTightener: 3.5,
        au9_10LevatorUpperLip: 3,
        au43EyesClosed: 1,
      },
      selfReportedVasScore: 8,
      clinicalNote: 'Đau nhiều khi vận động nhẹ sau mổ, đã báo bác sĩ điều chỉnh giảm đau.',
      createdAt: iso(18),
    },
    {
      id: 'asm-02',
      patientId: 'pat-01',
      patientName: 'Nguyễn Văn An',
      patientCode: 'BN-2026-001',
      recognitionConfidence: 97.1,
      actionUnits: {
        au4BrowLowerer: 2.5,
        au6_7OrbitTightener: 2,
        au9_10LevatorUpperLip: 1.5,
        au43EyesClosed: 0,
      },
      selfReportedVasScore: 5,
      clinicalNote: 'Giảm đau sau truyền thuốc 2 giờ, nét mặt bớt căng.',
      createdAt: iso(10),
    },
    {
      id: 'asm-03',
      patientId: 'pat-01',
      patientName: 'Nguyễn Văn An',
      patientCode: 'BN-2026-001',
      recognitionConfidence: 98.2,
      actionUnits: {
        au4BrowLowerer: 1,
        au6_7OrbitTightener: 1,
        au9_10LevatorUpperLip: 0.5,
        au43EyesClosed: 0,
      },
      selfReportedVasScore: 2,
      clinicalNote: 'Ổn định, chỉ hơi ê nhẹ vùng vết mổ.',
      createdAt: iso(3),
    },
    {
      id: 'asm-04',
      patientId: 'pat-02',
      patientName: 'Trần Thị Minh Châu',
      patientCode: 'BN-2026-002',
      recognitionConfidence: 95.8,
      actionUnits: {
        au4BrowLowerer: 3,
        au6_7OrbitTightener: 2.5,
        au9_10LevatorUpperLip: 1,
        au43EyesClosed: 1,
      },
      selfReportedVasScore: 6,
      clinicalNote: 'Nhíu mày, nhạy cảm ánh sáng do cơn đau nửa đầu.',
      createdAt: iso(6),
    },
  ];

  return samples.map((item) => {
    const pspiScore = calculatePspi(item.actionUnits);
    const aiVasScore = pspiToVas(pspiScore);
    const finalVasScore = item.selfReportedVasScore;
    return {
      ...item,
      aiVasScore,
      finalVasScore,
      pspiScore,
      severity: getSeverityFromVas(finalVasScore),
      inferenceMode: 'local_demo',
    };
  });
}

export async function loadInitialData(): Promise<{
  patients: Patient[];
  assessments: PainAssessment[];
  settings: AppSettings;
}> {
  const [rawPatients, rawAssessments, rawSettings] = await Promise.all([
    AsyncStorage.getItem(KEYS.PATIENTS),
    AsyncStorage.getItem(KEYS.ASSESSMENTS),
    AsyncStorage.getItem(KEYS.SETTINGS),
  ]);

  let patients: Patient[];
  if (rawPatients) {
    patients = JSON.parse(rawPatients) as Patient[];
  } else {
    patients = createSeedPatients();
    await AsyncStorage.setItem(KEYS.PATIENTS, JSON.stringify(patients));
  }

  let assessments: PainAssessment[];
  if (rawAssessments) {
    assessments = JSON.parse(rawAssessments) as PainAssessment[];
  } else {
    assessments = createSeedAssessments();
    await AsyncStorage.setItem(KEYS.ASSESSMENTS, JSON.stringify(assessments));
  }

  const settings: AppSettings = rawSettings
    ? { ...DEFAULT_SETTINGS, ...(JSON.parse(rawSettings) as Partial<AppSettings>) }
    : DEFAULT_SETTINGS;

  return { patients, assessments, settings };
}

export async function savePatients(patients: Patient[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.PATIENTS, JSON.stringify(patients));
}

export async function saveAssessments(assessments: PainAssessment[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.ASSESSMENTS, JSON.stringify(assessments));
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export async function resetAllData(): Promise<{
  patients: Patient[];
  assessments: PainAssessment[];
  settings: AppSettings;
}> {
  const patients = createSeedPatients();
  const assessments = createSeedAssessments();
  const settings = DEFAULT_SETTINGS;

  await Promise.all([
    savePatients(patients),
    saveAssessments(assessments),
    saveSettings(settings),
  ]);

  return { patients, assessments, settings };
}

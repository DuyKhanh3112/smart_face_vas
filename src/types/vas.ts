export type PainSeverity = 'none' | 'mild' | 'moderate' | 'severe';

export type InferenceMode = 'local_demo' | 'remote_api';

export interface ActionUnits {
  /** AU4: Hạ & nhíu lông mày (0 - 5) */
  au4BrowLowerer: number;
  /** AU6/AU7: Nâng má & siết mí mắt (0 - 5) */
  au6_7OrbitTightener: number;
  /** AU9/AU10: Nhăn mũi & nâng môi trên (0 - 5) */
  au9_10LevatorUpperLip: number;
  /** AU43: Nhắm mắt do đau (0 hoặc 1) */
  au43EyesClosed: number;
}

export interface FaceLandmarkPoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  label: string;
}

export interface FaceDetectionBox {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  width: number; // normalized 0..1
  height: number; // normalized 0..1
  landmarks: FaceLandmarkPoint[];
}

export interface Patient {
  id: string;
  code: string;
  fullName: string;
  age: number;
  gender: 'Nam' | 'Nữ' | 'Khác';
  department: string;
  diagnosis: string;
  avatarUri?: string;
  createdAt: string;
}

export interface PainAssessment {
  id: string;
  patientId: string;
  patientName: string;
  patientCode: string;
  recognitionConfidence: number; // 0..100
  imageUri?: string;
  aiVasScore: number; // 0..10
  selfReportedVasScore: number; // 0..10
  finalVasScore: number; // 0..10
  pspiScore: number; // 0..16
  severity: PainSeverity;
  actionUnits: ActionUnits;
  faceBox?: FaceDetectionBox;
  inferenceMode: InferenceMode;
  clinicalNote: string;
  createdAt: string;
}

export interface AppSettings {
  inferenceMode: InferenceMode;
  apiBaseUrl: string;
  autoCaptureSave: boolean;
  hapticFeedback: boolean;
}

export interface AnalysisResult {
  faceDetected: boolean;
  matchedPatientId: string | null;
  matchedPatientName: string;
  recognitionConfidence: number;
  aiVasScore: number;
  pspiScore: number;
  severity: PainSeverity;
  actionUnits: ActionUnits;
  faceBox: FaceDetectionBox;
  inferenceMode: InferenceMode;
  processingMs: number;
}

export interface PainLevelInfo {
  severity: PainSeverity;
  label: string;
  shortLabel: string;
  rangeText: string;
  color: string;
  bgColor: string;
  borderColor: string;
  recommendation: string;
}

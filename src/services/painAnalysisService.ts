import {
  ActionUnits,
  AnalysisResult,
  FaceDetectionBox,
  FaceLandmarkPoint,
  InferenceMode,
  Patient,
} from '@/types/vas';
import { calculatePspi, clamp, getSeverityFromVas, pspiToVas } from '@/utils/vasScale';

export type DemoPainPreset = 'auto' | 'none' | 'mild' | 'moderate' | 'severe';

export interface AnalyzeFaceInput {
  imageUri?: string;
  imageBase64?: string;
  patients: Patient[];
  selectedPatientId?: string | null;
  inferenceMode: InferenceMode;
  apiBaseUrl: string;
  demoPreset?: DemoPainPreset;
}

function buildDefaultLandmarks(box: {
  x: number;
  y: number;
  width: number;
  height: number;
}): FaceLandmarkPoint[] {
  const cx = box.x + box.width * 0.5;
  return [
    { x: box.x + box.width * 0.25, y: box.y + box.height * 0.28, label: 'L_BROW_OUT' },
    { x: box.x + box.width * 0.4, y: box.y + box.height * 0.27, label: 'L_BROW_IN' },
    { x: box.x + box.width * 0.6, y: box.y + box.height * 0.27, label: 'R_BROW_IN' },
    { x: box.x + box.width * 0.75, y: box.y + box.height * 0.28, label: 'R_BROW_OUT' },
    { x: box.x + box.width * 0.32, y: box.y + box.height * 0.38, label: 'L_EYE' },
    { x: box.x + box.width * 0.68, y: box.y + box.height * 0.38, label: 'R_EYE' },
    { x: cx, y: box.y + box.height * 0.53, label: 'NOSE_TIP' },
    { x: box.x + box.width * 0.42, y: box.y + box.height * 0.56, label: 'L_NOSE' },
    { x: box.x + box.width * 0.58, y: box.y + box.height * 0.56, label: 'R_NOSE' },
    { x: box.x + box.width * 0.34, y: box.y + box.height * 0.73, label: 'L_MOUTH' },
    { x: cx, y: box.y + box.height * 0.71, label: 'UPPER_LIP' },
    { x: box.x + box.width * 0.66, y: box.y + box.height * 0.73, label: 'R_MOUTH' },
    { x: cx, y: box.y + box.height * 0.78, label: 'LOWER_LIP' },
    { x: cx, y: box.y + box.height * 0.94, label: 'CHIN' },
  ];
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

function generateActionUnitsForPreset(
  preset: DemoPainPreset,
  seed: number
): ActionUnits {
  const jitter = (offset: number, span: number) =>
    Number((((seed + offset * 37) % 100) / 100 * span).toFixed(1));

  switch (preset) {
    case 'none':
      return {
        au4BrowLowerer: jitter(1, 0.4),
        au6_7OrbitTightener: jitter(2, 0.3),
        au9_10LevatorUpperLip: 0,
        au43EyesClosed: 0,
      };
    case 'mild':
      return {
        au4BrowLowerer: Number((1 + jitter(1, 0.8)).toFixed(1)),
        au6_7OrbitTightener: Number((0.8 + jitter(2, 0.7)).toFixed(1)),
        au9_10LevatorUpperLip: Number((0.3 + jitter(3, 0.5)).toFixed(1)),
        au43EyesClosed: 0,
      };
    case 'moderate':
      return {
        au4BrowLowerer: Number((2.4 + jitter(1, 1.1)).toFixed(1)),
        au6_7OrbitTightener: Number((2.0 + jitter(2, 1.0)).toFixed(1)),
        au9_10LevatorUpperLip: Number((1.5 + jitter(3, 1.0)).toFixed(1)),
        au43EyesClosed: seed % 3 === 0 ? 1 : 0,
      };
    case 'severe':
      return {
        au4BrowLowerer: Number((3.8 + jitter(1, 1.2)).toFixed(1)),
        au6_7OrbitTightener: Number((3.5 + jitter(2, 1.4)).toFixed(1)),
        au9_10LevatorUpperLip: Number((3.0 + jitter(3, 1.6)).toFixed(1)),
        au43EyesClosed: 1,
      };
    case 'auto':
    default: {
      const bucket = seed % 4;
      const presets: DemoPainPreset[] = ['none', 'mild', 'moderate', 'severe'];
      return generateActionUnitsForPreset(presets[bucket], seed + 13);
    }
  }
}

export async function analyzeFacePain(
  input: AnalyzeFaceInput
): Promise<AnalysisResult> {
  const start = Date.now();

  if (input.inferenceMode === 'remote_api') {
    const endpoint = `${input.apiBaseUrl.replace(/\/+$/, '')}/analyze`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageBase64: input.imageBase64 ?? null,
          imageUri: input.imageUri ?? null,
          patientHintId: input.selectedPatientId ?? null,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`Server trả về mã lỗi ${response.status}`);
      }

      const payload = (await response.json()) as Partial<{
        faceDetected: boolean;
        matchedPatientId: string | null;
        matchedPatientName: string;
        recognitionConfidence: number;
        actionUnits: ActionUnits;
        aiVasScore: number;
        pspiScore: number;
        faceBox: FaceDetectionBox;
      }>;

      const actionUnits: ActionUnits = payload.actionUnits ?? {
        au4BrowLowerer: 0,
        au6_7OrbitTightener: 0,
        au9_10LevatorUpperLip: 0,
        au43EyesClosed: 0,
      };
      const pspiScore = payload.pspiScore ?? calculatePspi(actionUnits);
      const aiVasScore = clamp(
        payload.aiVasScore ?? pspiToVas(pspiScore),
        0,
        10
      );

      const fallbackBox = { x: 0.2, y: 0.14, width: 0.6, height: 0.68 };
      const faceBox: FaceDetectionBox = payload.faceBox ?? {
        ...fallbackBox,
        landmarks: buildDefaultLandmarks(fallbackBox),
      };

      const matchedPatient =
        input.patients.find((p) => p.id === payload.matchedPatientId) ??
        input.patients.find((p) => p.id === input.selectedPatientId) ??
        input.patients[0];

      return {
        faceDetected: payload.faceDetected ?? true,
        matchedPatientId: matchedPatient?.id ?? null,
        matchedPatientName:
          payload.matchedPatientName ??
          matchedPatient?.fullName ??
          'Khách / Chưa định danh',
        recognitionConfidence: clamp(
          payload.recognitionConfidence ?? 92.5,
          0,
          100
        ),
        aiVasScore,
        pspiScore,
        severity: getSeverityFromVas(aiVasScore),
        actionUnits,
        faceBox,
        inferenceMode: 'remote_api',
        processingMs: Date.now() - start,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  // Local Demo / Offline FACS + PSPI Simulator
  await new Promise((resolve) => setTimeout(resolve, 650));

  const seedInput =
    input.imageBase64?.slice(-64) ||
    input.imageUri ||
    `${Date.now()}-${input.selectedPatientId ?? 'anon'}`;
  const seed = hashSeed(seedInput);

  const actionUnits = generateActionUnitsForPreset(
    input.demoPreset ?? 'auto',
    seed
  );
  const pspiScore = calculatePspi(actionUnits);
  const aiVasScore = pspiToVas(pspiScore);

  const selectedPatient =
    input.patients.find((p) => p.id === input.selectedPatientId) ??
    input.patients[seed % Math.max(1, input.patients.length)];

  const boxWidth = 0.54 + ((seed % 7) - 3) * 0.01;
  const boxHeight = 0.62 + ((seed % 5) - 2) * 0.01;
  const boxX = (1 - boxWidth) / 2;
  const boxY = 0.16;

  const boxRect = {
    x: Number(boxX.toFixed(3)),
    y: Number(boxY.toFixed(3)),
    width: Number(boxWidth.toFixed(3)),
    height: Number(boxHeight.toFixed(3)),
  };

  return {
    faceDetected: true,
    matchedPatientId: selectedPatient?.id ?? null,
    matchedPatientName: selectedPatient?.fullName ?? 'Bệnh nhân mới',
    recognitionConfidence: Number((93.5 + (seed % 58) / 10).toFixed(1)),
    aiVasScore,
    pspiScore,
    severity: getSeverityFromVas(aiVasScore),
    actionUnits,
    faceBox: {
      ...boxRect,
      landmarks: buildDefaultLandmarks(boxRect),
    },
    inferenceMode: 'local_demo',
    processingMs: Date.now() - start,
  };
}

export async function testBackendHealth(apiBaseUrl: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const endpoint = `${apiBaseUrl.replace(/\/+$/, '')}/health`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(endpoint, { method: 'GET', signal: controller.signal });
    if (!res.ok) {
      return { ok: false, message: `Máy chủ phản hồi HTTP ${res.status}` };
    }
    return { ok: true, message: 'Kết nối AI Server thành công!' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Không thể kết nối';
    return { ok: false, message: `Không kết nối được tới ${endpoint} (${msg})` };
  } finally {
    clearTimeout(timeout);
  }
}

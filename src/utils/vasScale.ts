import { ActionUnits, PainLevelInfo, PainSeverity } from '@/types/vas';

/**
 * Tính điểm PSPI (Prkachin and Solomon Pain Intensity, thang 0 - 16)
 * Công thức chuẩn: PSPI = AU4 + max(AU6, AU7) + max(AU9, AU10) + AU43
 */
export function calculatePspi(aus: ActionUnits): number {
  const au4 = clamp(aus.au4BrowLowerer, 0, 5);
  const au67 = clamp(aus.au6_7OrbitTightener, 0, 5);
  const au910 = clamp(aus.au9_10LevatorUpperLip, 0, 5);
  const au43 = aus.au43EyesClosed >= 0.5 ? 1 : 0;
  return Number((au4 + au67 + au910 + au43).toFixed(1));
}

/**
 * Quy đổi PSPI (0 - 16) sang thang đo đau VAS (0 - 10)
 */
export function pspiToVas(pspi: number): number {
  const clamped = clamp(pspi, 0, 16);
  if (clamped === 0) return 0;
  if (clamped <= 3) return Math.max(1, Math.round((clamped / 3) * 3));
  if (clamped <= 8) return Math.round(3 + ((clamped - 3) / 5) * 3);
  return Math.min(10, Math.round(6 + ((clamped - 8) / 8) * 4));
}

export function getSeverityFromVas(vasScore: number): PainSeverity {
  const score = clamp(Math.round(vasScore), 0, 10);
  if (score === 0) return 'none';
  if (score <= 3) return 'mild';
  if (score <= 6) return 'moderate';
  return 'severe';
}

export function getPainLevelInfo(vasScore: number): PainLevelInfo {
  const severity = getSeverityFromVas(vasScore);

  switch (severity) {
    case 'none':
      return {
        severity: 'none',
        label: 'Không đau',
        shortLabel: 'Không đau',
        rangeText: 'VAS 0',
        color: '#0D9488',
        bgColor: '#CCFBF1',
        borderColor: '#5EEAD4',
        recommendation:
          'Bệnh nhân thoải mái, không ghi nhận biểu hiện đau trên khuôn mặt. Tiếp tục theo dõi định kỳ.',
      };
    case 'mild':
      return {
        severity: 'mild',
        label: 'Đau nhẹ',
        shortLabel: 'Nhẹ',
        rangeText: 'VAS 1 – 3',
        color: '#CA8A04',
        bgColor: '#FEF9C3',
        borderColor: '#FDE047',
        recommendation:
          'Khó chịu mức nhẹ (nhíu mày/nheo mắt thoáng qua). Áp dụng biện pháp không dùng thuốc hoặc giảm đau nhẹ theo y lệnh.',
      };
    case 'moderate':
      return {
        severity: 'moderate',
        label: 'Đau vừa',
        shortLabel: 'Vừa',
        rangeText: 'VAS 4 – 6',
        color: '#EA580C',
        bgColor: '#FFEDD5',
        borderColor: '#FDBA74',
        recommendation:
          'Biểu cảm đau rõ rệt (nhíu mày, siết mí, căng vùng miệng). Cần đánh giá lâm sàng và can thiệp giảm đau phù hợp.',
      };
    case 'severe':
      return {
        severity: 'severe',
        label: 'Đau nặng / Dữ dội',
        shortLabel: 'Nặng',
        rangeText: 'VAS 7 – 10',
        color: '#DC2626',
        bgColor: '#FEE2E2',
        borderColor: '#FCA5A5',
        recommendation:
          'Cảnh báo đau mức độ nặng! Co thắt cơ mặt rõ và nhắm mắt chịu đau. Cần thông báo bác sĩ và xử trí giảm đau ngay.',
      };
  }
}

export function getVasStepColor(score: number): string {
  if (score === 0) return '#0D9488';
  if (score <= 2) return '#16A34A';
  if (score <= 3) return '#CA8A04';
  if (score <= 5) return '#EA580C';
  if (score <= 7) return '#E11D48';
  return '#B91C1C';
}

export function formatDateTimeVi(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())} • ${pad(date.getDate())}/${pad(
    date.getMonth() + 1
  )}/${date.getFullYear()}`;
}

export function formatShortTimeVi(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

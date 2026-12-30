import type {
  ActivityType,
  DiseaseCategory,
  DiseaseSeverity,
  DosageUnit,
  PlantingMethod,
  PlotStatus,
  QualityGrade,
  TreatmentOutcome,
  WaterSource,
} from '../types/farming';

// Verbatim constants synced with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  name: 80,
  location: 120,
  seasonLabel: 60,
  variety: 80,
  plotNotes: 500,
  title: 120,
  productName: 120,
  productCategory: 80,
  activeIngredient: 120,
  method: 80,
  target: 120,
  weather: 60,
  activityNotes: 600,
  diseaseName: 100,
  symptoms: 400,
  treatment: 400,
  medicineUsed: 160,
  diseaseNotes: 500,
  soldTo: 120,
  evaluation: 600,
} as const;

export const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const OPTIONAL_DATE_REGEX = /^([0-9]{4}-[0-9]{2}-[0-9]{2})?$/;

export const RICE_VARIETY_SUGGESTIONS = [
  'Inpari 32 HDB',
  'Ciherang',
  'Mekongga',
  'IR64',
  'Inpari 42 Agritan GSR',
  'Sidenuk',
  'Cakrabuana',
  'Logawa',
  'Rojolele',
  'Pandan Wangi',
];

export const FERTILIZER_SUGGESTIONS = [
  { name: 'Urea (N 46%)', category: 'Pupuk Tunggal' },
  { name: 'NPK Phonska 15-15-15', category: 'Pupuk Majemuk' },
  { name: 'SP-36 (P 36%)', category: 'Pupuk Tunggal' },
  { name: 'KCl (MOP 60%)', category: 'Pupuk Tunggal' },
  { name: 'ZA (Amonium Sulfat)', category: 'Pupuk Tunggal' },
  { name: 'Petroganik / Pupuk Kandang', category: 'Pupuk Organik' },
  { name: 'Gandasil D / Pupuk Daun', category: 'Pupuk Daun' },
  { name: 'MKP (Mono Kalium Fosfat)', category: 'Pupuk Buah' },
];

export const PESTICIDE_SUGGESTIONS = [
  { name: 'Prevathon 50 SC', category: 'Insektisida', active: 'Klorantraniliprol 50 g/l' },
  { name: 'Plenum 50 WG', category: 'Insektisida', active: 'Pimetrozin 50%' },
  { name: 'Score 250 EC', category: 'Fungisida', active: 'Difenokonazol 250 g/l' },
  { name: 'Amistar Top 325 SC', category: 'Fungisida', active: 'Azoksistrobin + Difenokonazol' },
  { name: 'Antracol 70 WP', category: 'Fungisida', active: 'Propineb 70%' },
  { name: 'Bactocyn 150 AL', category: 'Bakterisida', active: 'Oksitetrasiklin 150 g/l' },
  { name: 'Nominee 100 OF', category: 'Herbisida', active: 'Bispiribak Sodium 100 g/l' },
  { name: 'Ally 20 WDG', category: 'Herbisida', active: 'Metil Metsulfuron 20%' },
  { name: 'Bigest 40 EC', category: 'ZPT', active: 'Asam Giberelat 40 g/l' },
];

export const COMMON_PEST_DISEASES = [
  { name: 'Wereng Batang Cokelat (WBC)', category: 'hama' as DiseaseCategory },
  { name: 'Penggerek Batang (Sundep / Beluk)', category: 'hama' as DiseaseCategory },
  { name: 'Hawar Daun Bakteri (Kresek)', category: 'penyakit' as DiseaseCategory },
  { name: 'Blas Daun / Potong Leher', category: 'penyakit' as DiseaseCategory },
  { name: 'Walang Sangit', category: 'hama' as DiseaseCategory },
  { name: 'Tikus Sawah', category: 'hama' as DiseaseCategory },
  { name: 'Keong Mas', category: 'hama' as DiseaseCategory },
  { name: 'Hama Putih Palsu', category: 'hama' as DiseaseCategory },
  { name: 'Busuk Pelepah / Batang', category: 'penyakit' as DiseaseCategory },
  { name: 'Tungro', category: 'penyakit' as DiseaseCategory },
  { name: 'Gulma Teki & Rumputan', category: 'gulma' as DiseaseCategory },
  { name: 'Kuning / Kurang Nitrogen', category: 'defisiensi' as DiseaseCategory },
];

export function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function clampNum(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function calcHst(plantingDate: string, targetDate?: string): number {
  if (!DATE_REGEX.test(plantingDate)) return 0;
  const endStr = targetDate && DATE_REGEX.test(targetDate) ? targetDate : todayIso();
  const start = new Date(`${plantingDate}T00:00:00`);
  const end = new Date(`${endStr}T00:00:00`);
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return clampNum(diffDays, -60, 365);
}

export function getGrowthStage(hst: number, status: PlotStatus): string {
  if (status === 'selesai') return 'Musim Selesai';
  if (status === 'panen') return 'Siap / Masa Panen';
  if (hst < 0) return 'Persiapan Lahan';
  if (hst <= 20) return 'Vegetatif Awal';
  if (hst <= 45) return 'Vegetatif Aktif';
  if (hst <= 75) return 'Generatif / Bunting';
  if (hst <= 95) return 'Pengisian Bulir';
  return 'Pematangan';
}

export function addDaysIso(isoDate: string, days: number): string {
  if (!DATE_REGEX.test(isoDate)) return '';
  const dt = new Date(`${isoDate}T00:00:00`);
  dt.setDate(dt.getDate() + days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateId(isoDate: string): string {
  if (!isoDate || !DATE_REGEX.test(isoDate)) return '—';
  const dt = new Date(`${isoDate}T00:00:00`);
  return dt.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCurrencyIdr(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatNumberId(value: number, maxDecimals = 2): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: maxDecimals,
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatArea(areaM2: number): string {
  if (areaM2 >= 1000) {
    return `${formatNumberId(areaM2 / 10000, 2)} ha (${formatNumberId(areaM2, 0)} m²)`;
  }
  return `${formatNumberId(areaM2, 0)} m²`;
}

export function calcProductivityTonHa(yieldKg: number, areaM2: number): number {
  if (areaM2 <= 0 || yieldKg <= 0) return 0;
  return (yieldKg / areaM2) * 10; // kg/m² * 10000 / 1000 = ton/ha
}

export function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

// Payload sanitizer types
export interface PlotInput {
  name: string;
  location: string;
  seasonLabel: string;
  variety: string;
  areaM2: number;
  plantingDate: string;
  plantingMethod: PlantingMethod;
  waterSource: WaterSource;
  seedAmountKg: number;
  targetHarvestDate: string;
  status: PlotStatus;
  notes: string;
}

export interface ActivityInput {
  plotId: string;
  plotName: string;
  type: ActivityType;
  date: string;
  hst: number;
  title: string;
  productName: string;
  productCategory: string;
  activeIngredient: string;
  dosage: number;
  dosageUnit: DosageUnit;
  waterVolumeL: number;
  method: string;
  target: string;
  costIdr: number;
  weather: string;
  notes: string;
}

export interface DiseaseInput {
  plotId: string;
  plotName: string;
  detectedDate: string;
  hst: number;
  name: string;
  category: DiseaseCategory;
  severity: DiseaseSeverity;
  affectedPercent: number;
  symptoms: string;
  treatment: string;
  medicineUsed: string;
  treatmentOutcome: TreatmentOutcome;
  estimatedLossKg: number;
  resolvedDate: string;
  notes: string;
}

export interface HarvestInput {
  plotId: string;
  plotName: string;
  harvestDate: string;
  hst: number;
  yieldGkpKg: number;
  yieldGkgKg: number;
  moisturePercent: number;
  qualityGrade: QualityGrade;
  pricePerKgIdr: number;
  totalRevenueIdr: number;
  harvestCostIdr: number;
  soldTo: string;
  evaluation: string;
}

export function validatePlotInput(input: PlotInput): string | null {
  if (!input.name.trim()) return 'Nama petak sawah wajib diisi.';
  if (!input.seasonLabel.trim()) return 'Label musim tanam wajib diisi.';
  if (!input.variety.trim()) return 'Varietas padi wajib diisi.';
  if (!Number.isFinite(input.areaM2) || input.areaM2 <= 0) return 'Luas lahan harus lebih dari 0 m².';
  if (!DATE_REGEX.test(input.plantingDate)) return 'Tanggal tanam tidak valid.';
  if (input.targetHarvestDate && !OPTIONAL_DATE_REGEX.test(input.targetHarvestDate)) {
    return 'Target tanggal panen tidak valid.';
  }
  return null;
}

export function validateActivityInput(input: ActivityInput): string | null {
  if (!input.plotId) return 'Pilih petak sawah terlebih dahulu.';
  if (!DATE_REGEX.test(input.date)) return 'Tanggal kegiatan tidak valid.';
  if (!input.title.trim()) return 'Judul kegiatan wajib diisi.';
  if (input.dosage < 0) return 'Dosis tidak boleh negatif.';
  if (input.costIdr < 0) return 'Biaya tidak boleh negatif.';
  return null;
}

export function validateDiseaseInput(input: DiseaseInput): string | null {
  if (!input.plotId) return 'Pilih petak sawah terlebih dahulu.';
  if (!DATE_REGEX.test(input.detectedDate)) return 'Tanggal temuan tidak valid.';
  if (!input.name.trim()) return 'Nama hama / penyakit wajib diisi.';
  if (!input.symptoms.trim()) return 'Gejala yang terlihat wajib diisi.';
  if (input.affectedPercent < 0 || input.affectedPercent > 100) {
    return 'Persentase area terdampak harus antara 0 sampai 100%.';
  }
  if (input.resolvedDate && !OPTIONAL_DATE_REGEX.test(input.resolvedDate)) {
    return 'Tanggal terkendali tidak valid.';
  }
  return null;
}

export function validateHarvestInput(input: HarvestInput): string | null {
  if (!input.plotId) return 'Pilih petak sawah terlebih dahulu.';
  if (!DATE_REGEX.test(input.harvestDate)) return 'Tanggal panen tidak valid.';
  if (input.hst < 1 || input.hst > 365) return 'Umur panen (HST) harus antara 1 sampai 365 hari.';
  if (!Number.isFinite(input.yieldGkpKg) || input.yieldGkpKg <= 0) {
    return 'Hasil Gabah Kering Panen (GKP) harus lebih dari 0 kg.';
  }
  if (input.moisturePercent < 0 || input.moisturePercent > 45) {
    return 'Kadar air gabah harus antara 0% sampai 45%.';
  }
  return null;
}

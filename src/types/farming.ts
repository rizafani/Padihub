import type { Timestamp } from 'firebase/firestore';

export type PlantingMethod =
  | 'Tanam Pindah (Tandur)'
  | 'Tabur Benih Langsung (Tabela)'
  | 'Jajar Legowo 2:1'
  | 'Jajar Legowo 4:1'
  | 'SRI';

export type WaterSource =
  | 'Irigasi Teknis'
  | 'Irigasi Semi-Teknis'
  | 'Tadah Hujan'
  | 'Pompa / Sumur Bor';

export type PlotStatus = 'aktif' | 'panen' | 'selesai';

export type ActivityType = 'penanaman' | 'pemupukan' | 'penyemprotan' | 'perawatan';

export type DosageUnit = 'kg' | 'liter' | 'ml' | 'gram' | 'sak' | 'tangki' | 'bungkus';

export type DiseaseCategory = 'hama' | 'penyakit' | 'gulma' | 'defisiensi' | 'cuaca';

export type DiseaseSeverity = 'ringan' | 'sedang' | 'berat';

export type TreatmentOutcome = 'belum_ditangani' | 'membaik' | 'terkendali' | 'tidak_efektif';

export type QualityGrade =
  | 'Super / Premium'
  | 'Baik (Medium)'
  | 'Cukup'
  | 'Rendah / Susut';

export interface Plot {
  id: string;
  ownerId: string;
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
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Activity {
  id: string;
  ownerId: string;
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
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Disease {
  id: string;
  ownerId: string;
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
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Harvest {
  id: string;
  ownerId: string;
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
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type AppTab = 'ringkasan' | 'petak' | 'kegiatan' | 'penyakit' | 'panen';

export const PLOT_STATUS_LABEL: Record<PlotStatus, string> = {
  aktif: 'Aktif Tumbuh',
  panen: 'Masa Panen',
  selesai: 'Selesai (Arsip)',
};

export const ACTIVITY_TYPE_LABEL: Record<ActivityType, string> = {
  penanaman: 'Penanaman',
  pemupukan: 'Pemupukan',
  penyemprotan: 'Penyemprotan Obat',
  perawatan: 'Perawatan & Pengairan',
};

export const DISEASE_CATEGORY_LABEL: Record<DiseaseCategory, string> = {
  hama: 'Hama',
  penyakit: 'Penyakit',
  gulma: 'Gulma',
  defisiensi: 'Kekurangan Unsur',
  cuaca: 'Cuaca / Lingkungan',
};

export const DISEASE_SEVERITY_LABEL: Record<DiseaseSeverity, string> = {
  ringan: 'Ringan',
  sedang: 'Sedang',
  berat: 'Berat',
};

export const TREATMENT_OUTCOME_LABEL: Record<TreatmentOutcome, string> = {
  belum_ditangani: 'Belum Ditangani',
  membaik: 'Mulai Membaik',
  terkendali: 'Terkendali',
  tidak_efektif: 'Perlu Obat Lain',
};

export const PLANTING_METHODS: PlantingMethod[] = [
  'Tanam Pindah (Tandur)',
  'Tabur Benih Langsung (Tabela)',
  'Jajar Legowo 2:1',
  'Jajar Legowo 4:1',
  'SRI',
];

export const WATER_SOURCES: WaterSource[] = [
  'Irigasi Teknis',
  'Irigasi Semi-Teknis',
  'Tadah Hujan',
  'Pompa / Sumur Bor',
];

export const DOSAGE_UNITS: DosageUnit[] = [
  'kg',
  'liter',
  'ml',
  'gram',
  'sak',
  'tangki',
  'bungkus',
];

export const QUALITY_GRADES: QualityGrade[] = [
  'Super / Premium',
  'Baik (Medium)',
  'Cukup',
  'Rendah / Susut',
];

import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  Activity,
  Disease,
  Harvest,
  Plot,
  PlotStatus,
  TreatmentOutcome,
} from '../types/farming';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  addDaysIso,
  clampNum,
  clampStr,
  FIELD_LIMITS,
  makeDocId,
  todayIso,
  type ActivityInput,
  type DiseaseInput,
  type HarvestInput,
  type PlotInput,
} from './validation';

const PLOTS_COL = 'plots';
const ACTIVITIES_COL = 'activities';
const DISEASES_COL = 'diseases';
const HARVESTS_COL = 'harvests';

export async function fetchAllFarmData(ownerId: string): Promise<{
  plots: Plot[];
  activities: Activity[];
  diseases: Disease[];
  harvests: Harvest[];
}> {
  const [plots, activities, diseases, harvests] = await Promise.all([
    fetchCollection<Plot>(PLOTS_COL, ownerId, 50),
    fetchCollection<Activity>(ACTIVITIES_COL, ownerId, 150),
    fetchCollection<Disease>(DISEASES_COL, ownerId, 100),
    fetchCollection<Harvest>(HARVESTS_COL, ownerId, 50),
  ]);

  plots.sort((a, b) => b.plantingDate.localeCompare(a.plantingDate));
  activities.sort((a, b) => b.date.localeCompare(a.date));
  diseases.sort((a, b) => b.detectedDate.localeCompare(a.detectedDate));
  harvests.sort((a, b) => b.harvestDate.localeCompare(a.harvestDate));

  return { plots, activities, diseases, harvests };
}

async function fetchCollection<T extends { id: string }>(
  colName: string,
  ownerId: string,
  maxDocs: number
): Promise<T[]> {
  try {
    const q = query(
      collection(db, colName),
      where('ownerId', '==', ownerId),
      limit(maxDocs)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ ...(d.data() as Omit<T, 'id'>), id: d.id } as T));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, colName);
  }
}

// ---- PLOTS ----
export async function createPlot(ownerId: string, input: PlotInput): Promise<string> {
  const id = makeDocId('plot');
  const path = `${PLOTS_COL}/${id}`;
  try {
    await setDoc(doc(db, PLOTS_COL, id), {
      ownerId,
      name: clampStr(input.name, FIELD_LIMITS.name),
      location: clampStr(input.location, FIELD_LIMITS.location),
      seasonLabel: clampStr(input.seasonLabel, FIELD_LIMITS.seasonLabel),
      variety: clampStr(input.variety, FIELD_LIMITS.variety),
      areaM2: clampNum(input.areaM2, 1, 10000000),
      plantingDate: input.plantingDate,
      plantingMethod: input.plantingMethod,
      waterSource: input.waterSource,
      seedAmountKg: clampNum(input.seedAmountKg, 0, 100000),
      targetHarvestDate: input.targetHarvestDate,
      status: input.status,
      notes: clampStr(input.notes, FIELD_LIMITS.plotNotes),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePlotDetails(id: string, input: PlotInput): Promise<void> {
  const path = `${PLOTS_COL}/${id}`;
  try {
    await updateDoc(doc(db, PLOTS_COL, id), {
      name: clampStr(input.name, FIELD_LIMITS.name),
      location: clampStr(input.location, FIELD_LIMITS.location),
      seasonLabel: clampStr(input.seasonLabel, FIELD_LIMITS.seasonLabel),
      variety: clampStr(input.variety, FIELD_LIMITS.variety),
      areaM2: clampNum(input.areaM2, 1, 10000000),
      plantingDate: input.plantingDate,
      plantingMethod: input.plantingMethod,
      waterSource: input.waterSource,
      seedAmountKg: clampNum(input.seedAmountKg, 0, 100000),
      targetHarvestDate: input.targetHarvestDate,
      notes: clampStr(input.notes, FIELD_LIMITS.plotNotes),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function advancePlotStatus(id: string, status: PlotStatus): Promise<void> {
  const path = `${PLOTS_COL}/${id}`;
  try {
    await updateDoc(doc(db, PLOTS_COL, id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePlotAndChildren(
  ownerId: string,
  plotId: string,
  activities: Activity[],
  diseases: Disease[],
  harvests: Harvest[]
): Promise<void> {
  const path = `${PLOTS_COL}/${plotId}`;
  try {
    const batch = writeBatch(db);
    activities
      .filter((a) => a.plotId === plotId && a.ownerId === ownerId)
      .forEach((a) => batch.delete(doc(db, ACTIVITIES_COL, a.id)));
    diseases
      .filter((d) => d.plotId === plotId && d.ownerId === ownerId)
      .forEach((d) => batch.delete(doc(db, DISEASES_COL, d.id)));
    harvests
      .filter((h) => h.plotId === plotId && h.ownerId === ownerId)
      .forEach((h) => batch.delete(doc(db, HARVESTS_COL, h.id)));
    batch.delete(doc(db, PLOTS_COL, plotId));
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- ACTIVITIES ----
export async function createActivity(ownerId: string, input: ActivityInput): Promise<string> {
  const id = makeDocId('act');
  const path = `${ACTIVITIES_COL}/${id}`;
  try {
    await setDoc(doc(db, ACTIVITIES_COL, id), {
      ownerId,
      plotId: input.plotId,
      plotName: clampStr(input.plotName, FIELD_LIMITS.name),
      type: input.type,
      date: input.date,
      hst: clampNum(input.hst, -60, 365),
      title: clampStr(input.title, FIELD_LIMITS.title),
      productName: clampStr(input.productName, FIELD_LIMITS.productName),
      productCategory: clampStr(input.productCategory, FIELD_LIMITS.productCategory),
      activeIngredient: clampStr(input.activeIngredient, FIELD_LIMITS.activeIngredient),
      dosage: clampNum(input.dosage, 0, 100000),
      dosageUnit: input.dosageUnit,
      waterVolumeL: clampNum(input.waterVolumeL, 0, 100000),
      method: clampStr(input.method, FIELD_LIMITS.method),
      target: clampStr(input.target, FIELD_LIMITS.target),
      costIdr: clampNum(input.costIdr, 0, 1000000000),
      weather: clampStr(input.weather, FIELD_LIMITS.weather),
      notes: clampStr(input.notes, FIELD_LIMITS.activityNotes),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateActivity(id: string, input: ActivityInput): Promise<void> {
  const path = `${ACTIVITIES_COL}/${id}`;
  try {
    await updateDoc(doc(db, ACTIVITIES_COL, id), {
      plotName: clampStr(input.plotName, FIELD_LIMITS.name),
      type: input.type,
      date: input.date,
      hst: clampNum(input.hst, -60, 365),
      title: clampStr(input.title, FIELD_LIMITS.title),
      productName: clampStr(input.productName, FIELD_LIMITS.productName),
      productCategory: clampStr(input.productCategory, FIELD_LIMITS.productCategory),
      activeIngredient: clampStr(input.activeIngredient, FIELD_LIMITS.activeIngredient),
      dosage: clampNum(input.dosage, 0, 100000),
      dosageUnit: input.dosageUnit,
      waterVolumeL: clampNum(input.waterVolumeL, 0, 100000),
      method: clampStr(input.method, FIELD_LIMITS.method),
      target: clampStr(input.target, FIELD_LIMITS.target),
      costIdr: clampNum(input.costIdr, 0, 1000000000),
      weather: clampStr(input.weather, FIELD_LIMITS.weather),
      notes: clampStr(input.notes, FIELD_LIMITS.activityNotes),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteActivity(id: string): Promise<void> {
  const path = `${ACTIVITIES_COL}/${id}`;
  try {
    await deleteDoc(doc(db, ACTIVITIES_COL, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- DISEASES ----
export async function createDisease(ownerId: string, input: DiseaseInput): Promise<string> {
  const id = makeDocId('dis');
  const path = `${DISEASES_COL}/${id}`;
  try {
    await setDoc(doc(db, DISEASES_COL, id), {
      ownerId,
      plotId: input.plotId,
      plotName: clampStr(input.plotName, FIELD_LIMITS.name),
      detectedDate: input.detectedDate,
      hst: clampNum(input.hst, -60, 365),
      name: clampStr(input.name, FIELD_LIMITS.diseaseName),
      category: input.category,
      severity: input.severity,
      affectedPercent: clampNum(input.affectedPercent, 0, 100),
      symptoms: clampStr(input.symptoms, FIELD_LIMITS.symptoms),
      treatment: clampStr(input.treatment, FIELD_LIMITS.treatment),
      medicineUsed: clampStr(input.medicineUsed, FIELD_LIMITS.medicineUsed),
      treatmentOutcome: input.treatmentOutcome,
      estimatedLossKg: clampNum(input.estimatedLossKg, 0, 500000),
      resolvedDate: input.resolvedDate,
      notes: clampStr(input.notes, FIELD_LIMITS.diseaseNotes),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateDisease(id: string, input: DiseaseInput): Promise<void> {
  const path = `${DISEASES_COL}/${id}`;
  try {
    await updateDoc(doc(db, DISEASES_COL, id), {
      plotName: clampStr(input.plotName, FIELD_LIMITS.name),
      detectedDate: input.detectedDate,
      hst: clampNum(input.hst, -60, 365),
      name: clampStr(input.name, FIELD_LIMITS.diseaseName),
      category: input.category,
      severity: input.severity,
      affectedPercent: clampNum(input.affectedPercent, 0, 100),
      symptoms: clampStr(input.symptoms, FIELD_LIMITS.symptoms),
      treatment: clampStr(input.treatment, FIELD_LIMITS.treatment),
      medicineUsed: clampStr(input.medicineUsed, FIELD_LIMITS.medicineUsed),
      treatmentOutcome: input.treatmentOutcome,
      estimatedLossKg: clampNum(input.estimatedLossKg, 0, 500000),
      resolvedDate: input.resolvedDate,
      notes: clampStr(input.notes, FIELD_LIMITS.diseaseNotes),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function quickUpdateDiseaseOutcome(
  id: string,
  treatmentOutcome: TreatmentOutcome,
  resolvedDate: string
): Promise<void> {
  const path = `${DISEASES_COL}/${id}`;
  try {
    await updateDoc(doc(db, DISEASES_COL, id), {
      treatmentOutcome,
      resolvedDate,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteDisease(id: string): Promise<void> {
  const path = `${DISEASES_COL}/${id}`;
  try {
    await deleteDoc(doc(db, DISEASES_COL, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---- HARVESTS ----
export async function createHarvest(ownerId: string, input: HarvestInput): Promise<string> {
  const id = makeDocId('harv');
  const path = `${HARVESTS_COL}/${id}`;
  try {
    await setDoc(doc(db, HARVESTS_COL, id), {
      ownerId,
      plotId: input.plotId,
      plotName: clampStr(input.plotName, FIELD_LIMITS.name),
      harvestDate: input.harvestDate,
      hst: clampNum(input.hst, 1, 365),
      yieldGkpKg: clampNum(input.yieldGkpKg, 0.1, 1000000),
      yieldGkgKg: clampNum(input.yieldGkgKg, 0, 1000000),
      moisturePercent: clampNum(input.moisturePercent, 0, 45),
      qualityGrade: input.qualityGrade,
      pricePerKgIdr: clampNum(input.pricePerKgIdr, 0, 1000000),
      totalRevenueIdr: clampNum(input.totalRevenueIdr, 0, 10000000000),
      harvestCostIdr: clampNum(input.harvestCostIdr, 0, 1000000000),
      soldTo: clampStr(input.soldTo, FIELD_LIMITS.soldTo),
      evaluation: clampStr(input.evaluation, FIELD_LIMITS.evaluation),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateHarvest(id: string, input: HarvestInput): Promise<void> {
  const path = `${HARVESTS_COL}/${id}`;
  try {
    await updateDoc(doc(db, HARVESTS_COL, id), {
      plotName: clampStr(input.plotName, FIELD_LIMITS.name),
      harvestDate: input.harvestDate,
      hst: clampNum(input.hst, 1, 365),
      yieldGkpKg: clampNum(input.yieldGkpKg, 0.1, 1000000),
      yieldGkgKg: clampNum(input.yieldGkgKg, 0, 1000000),
      moisturePercent: clampNum(input.moisturePercent, 0, 45),
      qualityGrade: input.qualityGrade,
      pricePerKgIdr: clampNum(input.pricePerKgIdr, 0, 1000000),
      totalRevenueIdr: clampNum(input.totalRevenueIdr, 0, 10000000000),
      harvestCostIdr: clampNum(input.harvestCostIdr, 0, 1000000000),
      soldTo: clampStr(input.soldTo, FIELD_LIMITS.soldTo),
      evaluation: clampStr(input.evaluation, FIELD_LIMITS.evaluation),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteHarvest(id: string): Promise<void> {
  const path = `${HARVESTS_COL}/${id}`;
  try {
    await deleteDoc(doc(db, HARVESTS_COL, id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Explicit user-triggered sample seeding (<= 9 docs total, strictly respecting parent plot creation before child writes)
export async function seedSampleFarmData(ownerId: string): Promise<void> {
  const today = todayIso();
  const plantA = addDaysIso(today, -48);
  const plantB = addDaysIso(today, -112);

  const plotAId = await createPlot(ownerId, {
    name: 'Petak Utara — Blok A',
    location: 'Desa Sukamaju, Karawang',
    seasonLabel: 'Musim Tanam I 2026',
    variety: 'Inpari 32 HDB',
    areaM2: 5000,
    plantingDate: plantA,
    plantingMethod: 'Jajar Legowo 2:1',
    waterSource: 'Irigasi Teknis',
    seedAmountKg: 15,
    targetHarvestDate: addDaysIso(plantA, 110),
    status: 'aktif',
    notes: 'Bibit pindah usia 18 HSS, kondisi pengairan lancar.',
  });

  const plotBId = await createPlot(ownerId, {
    name: 'Petak Selatan — Blok B',
    location: 'Desa Sukamaju, Karawang',
    seasonLabel: 'Musim Tanam sebelumnya',
    variety: 'Ciherang',
    areaM2: 4000,
    plantingDate: plantB,
    plantingMethod: 'Tanam Pindah (Tandur)',
    waterSource: 'Irigasi Semi-Teknis',
    seedAmountKg: 12,
    targetHarvestDate: addDaysIso(plantB, 112),
    status: 'panen',
    notes: 'Lahan dekat saluran sekunder, riwayat serangan wereng ringan.',
  });

  await Promise.all([
    createActivity(ownerId, {
      plotId: plotAId,
      plotName: 'Petak Utara — Blok A',
      type: 'penanaman',
      date: plantA,
      hst: 0,
      title: 'Tandur Jajar Legowo 2:1',
      productName: 'Benih Inpari 32 HDB',
      productCategory: 'Benih',
      activeIngredient: '',
      dosage: 15,
      dosageUnit: 'kg',
      waterVolumeL: 0,
      method: 'Tanam pindah 2-3 bibit/rumpun',
      target: 'Populasi seragam',
      costIdr: 1350000,
      weather: 'Pagi cerah berawan',
      notes: 'Upah tanam 6 orang buruh tani.',
    }),
    createActivity(ownerId, {
      plotId: plotAId,
      plotName: 'Petak Utara — Blok A',
      type: 'pemupukan',
      date: addDaysIso(plantA, 14),
      hst: 14,
      title: 'Pemupukan Susulan I',
      productName: 'Urea + NPK Phonska 15-15-15',
      productCategory: 'Pupuk Majemuk',
      activeIngredient: 'N, P, K',
      dosage: 150,
      dosageUnit: 'kg',
      waterVolumeL: 0,
      method: 'Tabur merata saat macak-macak',
      target: 'Pertumbuhan anakan aktif',
      costIdr: 485000,
      weather: 'Pagi teduh',
      notes: '50 kg Urea + 100 kg Phonska dicampur sebelum ditabur.',
    }),
    createActivity(ownerId, {
      plotId: plotAId,
      plotName: 'Petak Utara — Blok A',
      type: 'penyemprotan',
      date: addDaysIso(plantA, 38),
      hst: 38,
      title: 'Pengendalian Preventif Penggerek & Jamur',
      productName: 'Prevathon 50 SC + Score 250 EC',
      productCategory: 'Insektisida',
      activeIngredient: 'Klorantraniliprol + Difenokonazol',
      dosage: 250,
      dosageUnit: 'ml',
      waterVolumeL: 160,
      method: 'Semprot kabut bawah tajuk',
      target: 'Penggerek batang dan blas daun',
      costIdr: 265000,
      weather: 'Pagi tenang tanpa angin',
      notes: 'Dosis 20 ml Prevathon + 15 ml Score per tangki 16 L (10 tangki).',
    }),
    createDisease(ownerId, {
      plotId: plotAId,
      plotName: 'Petak Utara — Blok A',
      detectedDate: addDaysIso(plantA, 36),
      hst: 36,
      name: 'Hawar Daun Bakteri (Kresek)',
      category: 'penyakit',
      severity: 'ringan',
      affectedPercent: 8,
      symptoms: 'Ujung daun menguning memanjang di tepi pada sebagian rumpun dekat pematang timur.',
      treatment: 'Pengaturan air kering-basah dan penyemprotan bakterisida.',
      medicineUsed: 'Bactocyn 150 AL (1 ml/L)',
      treatmentOutcome: 'membaik',
      estimatedLossKg: 60,
      resolvedDate: '',
      notes: 'Pantau ulang 5 hari ke depan setelah pengeringan tipis.',
    }),
    createDisease(ownerId, {
      plotId: plotBId,
      plotName: 'Petak Selatan — Blok B',
      detectedDate: addDaysIso(plantB, 62),
      hst: 62,
      name: 'Wereng Batang Cokelat (WBC)',
      category: 'hama',
      severity: 'sedang',
      affectedPercent: 12,
      symptoms: 'Ditemukan 6-8 ekor wereng per rumpun di bagian pangkal batang area tengah.',
      treatment: 'Semprot tepat sasaran ke pangkal batang dan kurangi genangan.',
      medicineUsed: 'Plenum 50 WG (10 g/tangki)',
      treatmentOutcome: 'terkendali',
      estimatedLossKg: 140,
      resolvedDate: addDaysIso(plantB, 72),
      notes: 'Populasi turun drastis dalam 1 minggu setelah aplikasi kedua.',
    }),
    createHarvest(ownerId, {
      plotId: plotBId,
      plotName: 'Petak Selatan — Blok B',
      harvestDate: addDaysIso(today, -3),
      hst: 109,
      yieldGkpKg: 2680,
      yieldGkgKg: 2240,
      moisturePercent: 21.5,
      qualityGrade: 'Baik (Medium)',
      pricePerKgIdr: 6800,
      totalRevenueIdr: 18224000,
      harvestCostIdr: 2400000,
      soldTo: 'KUD Tani Makmur',
      evaluation: 'Hasil 6,7 ton/ha GKP. Musim depan perlu pengamatan wereng lebih awal pada HST 45-55.',
    }),
  ]);
}

// Export all records to CSV (UTF-8 BOM so Excel opens Indonesian characters cleanly)
export function exportRecordsCsv(
  plots: Plot[],
  activities: Activity[],
  diseases: Disease[],
  harvests: Harvest[]
): void {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows: string[][] = [
    [
      'Jenis Catatan',
      'Petak Sawah',
      'Tanggal',
      'HST',
      'Judul / Nama',
      'Kategori',
      'Produk / Obat',
      'Dosis / Jumlah',
      'Biaya / Nilai (Rp)',
      'Status / Keterangan',
    ],
  ];

  plots.forEach((p) => {
    rows.push([
      'Petak Sawah',
      p.name,
      p.plantingDate,
      '0',
      `${p.variety} (${p.seasonLabel})`,
      p.plantingMethod,
      `Benih ${p.seedAmountKg} kg`,
      `${p.areaM2} m²`,
      '0',
      `${p.status} · ${p.location}`,
    ]);
  });

  activities.forEach((a) => {
    rows.push([
      `Kegiatan: ${a.type}`,
      a.plotName,
      a.date,
      String(a.hst),
      a.title,
      a.productCategory,
      a.productName,
      a.dosage > 0 ? `${a.dosage} ${a.dosageUnit}` : '',
      String(a.costIdr),
      [a.method, a.target, a.notes].filter(Boolean).join(' | '),
    ]);
  });

  diseases.forEach((d) => {
    rows.push([
      'Kendala Hama/Penyakit',
      d.plotName,
      d.detectedDate,
      String(d.hst),
      d.name,
      `${d.category} (${d.severity})`,
      d.medicineUsed,
      `${d.affectedPercent}% area`,
      '0',
      `${d.treatmentOutcome} | ${d.symptoms} | ${d.treatment}`,
    ]);
  });

  harvests.forEach((h) => {
    rows.push([
      'Hasil Panen',
      h.plotName,
      h.harvestDate,
      String(h.hst),
      `Panen ${h.qualityGrade}`,
      h.soldTo,
      `KA ${h.moisturePercent}%`,
      `${h.yieldGkpKg} kg GKP`,
      String(h.totalRevenueIdr),
      `Biaya panen Rp ${h.harvestCostIdr} | ${h.evaluation}`,
    ]);
  });

  const csvContent = '\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `padinote-catatan-pertanian-${todayIso()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

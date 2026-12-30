import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  DISEASE_CATEGORY_LABEL,
  DISEASE_SEVERITY_LABEL,
  TREATMENT_OUTCOME_LABEL,
  type Disease,
  type DiseaseCategory,
  type DiseaseSeverity,
  type Plot,
  type TreatmentOutcome,
} from '../types/farming';
import {
  calcHst,
  COMMON_PEST_DISEASES,
  FIELD_LIMITS,
  formatDateId,
  formatNumberId,
  todayIso,
  validateDiseaseInput,
  type DiseaseInput,
} from '../lib/validation';
import { ModalForm } from './ModalForm';

interface DiseasesPageProps {
  plots: Plot[];
  diseases: Disease[];
  modalOpen: boolean;
  onOpenCreate: () => void;
  onCloseModal: () => void;
  onSaveDisease: (id: string | null, input: DiseaseInput) => Promise<void>;
  onQuickOutcome: (id: string, outcome: TreatmentOutcome, resolvedDate: string) => Promise<void>;
  onDeleteDisease: (id: string) => Promise<void>;
  onNeedPlotFirst: () => void;
}

export function DiseasesPage({
  plots,
  diseases,
  modalOpen,
  onOpenCreate,
  onCloseModal,
  onSaveDisease,
  onQuickOutcome,
  onDeleteDisease,
  onNeedPlotFirst,
}: DiseasesPageProps) {
  const defaultPlot = plots.find((p) => p.status !== 'selesai') || plots[0];

  const makeEmptyForm = (): DiseaseInput => {
    const detectedDate = todayIso();
    return {
      plotId: defaultPlot?.id || '',
      plotName: defaultPlot?.name || '',
      detectedDate,
      hst: defaultPlot ? calcHst(defaultPlot.plantingDate, detectedDate) : 0,
      name: '',
      category: 'hama',
      severity: 'ringan',
      affectedPercent: 5,
      symptoms: '',
      treatment: '',
      medicineUsed: '',
      treatmentOutcome: 'belum_ditangani',
      estimatedLossKg: 0,
      resolvedDate: '',
      notes: '',
    };
  };

  const [severityFilter, setSeverityFilter] = useState<'semua' | DiseaseSeverity>('semua');
  const [outcomeFilter, setOutcomeFilter] = useState<'semua' | TreatmentOutcome>('semua');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<DiseaseInput>(makeEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    return diseases.filter((d) => {
      if (severityFilter !== 'semua' && d.severity !== severityFilter) return false;
      if (outcomeFilter !== 'semua' && d.treatmentOutcome !== outcomeFilter) return false;
      return true;
    });
  }, [diseases, severityFilter, outcomeFilter]);

  const totalEstimatedLossKg = filtered.reduce((s, d) => s + d.estimatedLossKg, 0);

  const openNew = () => {
    if (plots.length === 0) {
      onNeedPlotFirst();
      return;
    }
    setEditingId(null);
    setForm(makeEmptyForm());
    setFormError(null);
    onOpenCreate();
  };

  const openEdit = (dis: Disease) => {
    setEditingId(dis.id);
    setForm({
      plotId: dis.plotId,
      plotName: dis.plotName,
      detectedDate: dis.detectedDate,
      hst: dis.hst,
      name: dis.name,
      category: dis.category,
      severity: dis.severity,
      affectedPercent: dis.affectedPercent,
      symptoms: dis.symptoms,
      treatment: dis.treatment,
      medicineUsed: dis.medicineUsed,
      treatmentOutcome: dis.treatmentOutcome,
      estimatedLossKg: dis.estimatedLossKg,
      resolvedDate: dis.resolvedDate,
      notes: dis.notes,
    });
    setFormError(null);
    onOpenCreate();
  };

  useEffect(() => {
    if (modalOpen && !editingId && (!form.plotId || !plots.some((p) => p.id === form.plotId)) && defaultPlot) {
      setForm(makeEmptyForm());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, editingId, defaultPlot?.id, plots.length]);

  const handleClose = () => {
    setEditingId(null);
    setForm(makeEmptyForm());
    setFormError(null);
    onCloseModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const plot = plots.find((p) => p.id === form.plotId);
    const payload: DiseaseInput = {
      ...form,
      plotName: plot?.name || form.plotName,
      resolvedDate:
        form.treatmentOutcome === 'terkendali' && !form.resolvedDate
          ? todayIso()
          : form.resolvedDate,
    };
    const err = validateDiseaseInput(payload);
    if (err) {
      setFormError(err);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await onSaveDisease(editingId, payload);
      handleClose();
    } catch (errObj) {
      setFormError(errObj instanceof Error ? errObj.message : 'Gagal menyimpan laporan kendala.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#EEF1EC] rounded-lg overflow-x-auto max-w-full">
          {(['semua', 'ringan', 'sedang', 'berat'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                severityFilter === sev
                  ? 'bg-white text-[#17211C] shadow-xs'
                  : 'text-[#4B5951] hover:text-[#17211C]'
              }`}
            >
              {sev === 'semua' ? 'Semua Tingkat' : DISEASE_SEVERITY_LABEL[sev]}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter status penanganan"
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value as 'semua' | TreatmentOutcome)}
          className="px-3 py-2 text-xs border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[40px]"
        >
          <option value="semua">Semua Status Penanganan</option>
          {(Object.keys(TREATMENT_OUTCOME_LABEL) as TreatmentOutcome[]).map((k) => (
            <option key={k} value={k}>
              {TREATMENT_OUTCOME_LABEL[k]}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-between text-xs text-[#6C7B72] tabular-nums">
        <span>{filtered.length} laporan kendala</span>
        <span>Estimasi susut hasil: {formatNumberId(totalEstimatedLossKg, 0)} kg</span>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DDE3DB] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#17211C]">
            {diseases.length === 0
              ? 'Belum ada laporan hama atau penyakit.'
              : 'Tidak ada laporan yang cocok dengan filter.'}
          </p>
          <p className="text-xs text-[#6C7B72]">
            Catat setiap serangan wereng, penggerek batang, blas, kresek, atau gulma beserta efektivitas obat yang digunakan.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            Catat Kendala Baru
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((dis) => (
            <article
              key={dis.id}
              className="bg-white border border-[#DDE3DB] rounded-xl p-5 space-y-3.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className="text-[#6C7B72]">{DISEASE_CATEGORY_LABEL[dis.category]}</span>
                    <span className="text-[#C5CEC2]" aria-hidden="true">·</span>
                    <span
                      className={`font-semibold ${
                        dis.severity === 'berat'
                          ? 'text-[#B91C1C]'
                          : dis.severity === 'sedang'
                          ? 'text-[#A16207]'
                          : 'text-[#4B5951]'
                      }`}
                    >
                      Tingkat {DISEASE_SEVERITY_LABEL[dis.severity]}
                    </span>
                    <span className="text-[#C5CEC2]" aria-hidden="true">·</span>
                    <span className="text-[#6C7B72] tabular-nums">
                      Area terdampak {dis.affectedPercent}%
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-[#17211C] mt-1">{dis.name}</h2>
                  <p className="text-xs text-[#6C7B72] tabular-nums mt-0.5">
                    {dis.plotName} · Ditemukan {formatDateId(dis.detectedDate)} (HST {dis.hst})
                    {dis.estimatedLossKg > 0
                      ? ` · Est. susut ${formatNumberId(dis.estimatedLossKg, 0)} kg`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(dis)}
                    aria-label={`Ubah ${dis.name}`}
                    className="p-2 text-[#4B5951] hover:text-[#17211C] hover:bg-[#EEF1EC] rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDisease(dis.id)}
                    aria-label={`Hapus ${dis.name}`}
                    className="p-2 text-[#4B5951] hover:text-[#B91C1C] hover:bg-[#FDECEC] rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-[#EEF1EC] text-xs">
                <div>
                  <p className="font-medium text-[#6C7B72]">Gejala di Lapangan</p>
                  <p className="text-[#17211C] mt-0.5 leading-relaxed">{dis.symptoms}</p>
                </div>
                <div>
                  <p className="font-medium text-[#6C7B72]">Penanganan & Obat</p>
                  <p className="text-[#17211C] mt-0.5 leading-relaxed">
                    {dis.treatment || 'Belum ada catatan tindakan.'}
                  </p>
                  {dis.medicineUsed && (
                    <p className="text-[#4B5951] mt-1 font-medium">Obat: {dis.medicineUsed}</p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#EEF1EC] flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="text-[#6C7B72]">Status: </span>
                  <span
                    className={`font-semibold ${
                      dis.treatmentOutcome === 'terkendali'
                        ? 'text-[#1B5E3F]'
                        : dis.treatmentOutcome === 'tidak_efektif'
                        ? 'text-[#B91C1C]'
                        : dis.treatmentOutcome === 'membaik'
                        ? 'text-[#A16207]'
                        : 'text-[#4B5951]'
                    }`}
                  >
                    {TREATMENT_OUTCOME_LABEL[dis.treatmentOutcome]}
                  </span>
                  {dis.resolvedDate && (
                    <span className="text-[#6C7B72] tabular-nums">
                      {' '}· Tuntas {formatDateId(dis.resolvedDate)}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {dis.treatmentOutcome !== 'membaik' && dis.treatmentOutcome !== 'terkendali' && (
                    <button
                      type="button"
                      onClick={() => onQuickOutcome(dis.id, 'membaik', '')}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#A16207] bg-[#FEF7E6] rounded-lg hover:bg-[#FDEBC2] transition-colors whitespace-nowrap min-h-[34px]"
                    >
                      Tandai Membaik
                    </button>
                  )}
                  {dis.treatmentOutcome !== 'terkendali' && (
                    <button
                      type="button"
                      onClick={() => onQuickOutcome(dis.id, 'terkendali', todayIso())}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#1B5E3F] bg-[#E8F2EC] rounded-lg hover:bg-[#D4E7DC] transition-colors whitespace-nowrap min-h-[34px]"
                    >
                      Tandai Terkendali
                    </button>
                  )}
                  {dis.treatmentOutcome !== 'tidak_efektif' && dis.treatmentOutcome !== 'terkendali' && (
                    <button
                      type="button"
                      onClick={() => onQuickOutcome(dis.id, 'tidak_efektif', '')}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#B91C1C] bg-[#FDECEC] rounded-lg hover:bg-[#FADADA] transition-colors whitespace-nowrap min-h-[34px]"
                    >
                      Perlu Obat Lain
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Disease Form Modal */}
      <ModalForm
        open={modalOpen}
        title={editingId ? 'Ubah Laporan Kendala' : 'Catat Kendala Hama & Penyakit'}
        subtitle="Dokumentasikan gejala, obat yang dipakai, dan tingkat keberhasilan pengendalian."
        onClose={handleClose}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-xs text-[#B91C1C] bg-[#FDECEC] px-3 py-2 rounded-lg">{formError}</p>
          )}

          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[#6C7B72]">Pilihan cepat hama / penyakit umum:</p>
            <div className="flex flex-wrap gap-1.5">
              {COMMON_PEST_DISEASES.slice(0, 6).map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      name: item.name,
                      category: item.category,
                    }))
                  }
                  className="px-2.5 py-1 text-[11px] text-[#4B5951] bg-[#EEF1EC] hover:bg-[#E2E7E1] rounded-md transition-colors whitespace-nowrap"
                >
                  {item.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Petak Sawah *</span>
              <select
                required
                disabled={Boolean(editingId)}
                value={form.plotId}
                onChange={(e) => {
                  const p = plots.find((item) => item.id === e.target.value);
                  setForm((prev) => ({
                    ...prev,
                    plotId: e.target.value,
                    plotName: p?.name || '',
                    hst: p ? calcHst(p.plantingDate, prev.detectedDate) : prev.hst,
                  }));
                }}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] disabled:bg-[#F6F7F4] min-h-[42px]"
              >
                <option value="">Pilih petak...</option>
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="block col-span-2 space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Tanggal Temuan *</span>
                <input
                  type="date"
                  required
                  value={form.detectedDate}
                  onChange={(e) => {
                    const dt = e.target.value;
                    const p = plots.find((item) => item.id === form.plotId);
                    setForm((prev) => ({
                      ...prev,
                      detectedDate: dt,
                      hst: p ? calcHst(p.plantingDate, dt) : prev.hst,
                    }));
                  }}
                  className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#17211C]">HST</span>
                <input
                  type="number"
                  min={-60}
                  max={365}
                  value={form.hst}
                  onChange={(e) => setForm({ ...form, hst: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] font-mono tabular-nums min-h-[42px]"
                />
              </label>
            </div>

            <label className="block sm:col-span-2 space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Nama Hama / Penyakit / Kendala *</span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.diseaseName}
                placeholder="Contoh: Wereng Batang Cokelat / Hawar Daun Bakteri"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Kategori</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as DiseaseCategory })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              >
                {(Object.keys(DISEASE_CATEGORY_LABEL) as DiseaseCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {DISEASE_CATEGORY_LABEL[c]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Tingkat Keparahan</span>
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value as DiseaseSeverity })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              >
                {(Object.keys(DISEASE_SEVERITY_LABEL) as DiseaseSeverity[]).map((s) => (
                  <option key={s} value={s}>
                    {DISEASE_SEVERITY_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Persentase Area Terdampak (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                step="any"
                value={form.affectedPercent}
                onChange={(e) => setForm({ ...form, affectedPercent: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Perkiraan Susut Hasil (kg)</span>
              <input
                type="number"
                min={0}
                max={500000}
                step="any"
                value={form.estimatedLossKg}
                onChange={(e) => setForm({ ...form, estimatedLossKg: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#17211C]">Gejala yang Terlihat *</span>
            <textarea
              required
              rows={2}
              maxLength={FIELD_LIMITS.symptoms}
              placeholder="Contoh: Daun menguning di tepi dan mengering dari ujung pada sisi timur petak."
              value={form.symptoms}
              onChange={(e) => setForm({ ...form, symptoms: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#17211C]">Tindakan Penanganan</span>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.treatment}
              placeholder="Contoh: Keringkan petak selama 3 hari lalu semprot pangkal batang."
              value={form.treatment}
              onChange={(e) => setForm({ ...form, treatment: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Obat yang Digunakan & Dosis</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.medicineUsed}
                placeholder="Contoh: Plenum 50 WG (10 g/tangki)"
                value={form.medicineUsed}
                onChange={(e) => setForm({ ...form, medicineUsed: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Status Hasil Penanganan</span>
              <select
                value={form.treatmentOutcome}
                onChange={(e) =>
                  setForm({ ...form, treatmentOutcome: e.target.value as TreatmentOutcome })
                }
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              >
                {(Object.keys(TREATMENT_OUTCOME_LABEL) as TreatmentOutcome[]).map((k) => (
                  <option key={k} value={k}>
                    {TREATMENT_OUTCOME_LABEL[k]}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EEF1EC]">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm font-medium text-[#4B5951] bg-[#EEF1EC] rounded-lg hover:bg-[#E2E7E1] min-h-[42px]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] disabled:opacity-60 min-h-[42px]"
            >
              {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Laporan'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}

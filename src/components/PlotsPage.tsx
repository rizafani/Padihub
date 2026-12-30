import React, { useState } from 'react';
import { Pencil, Trash2, CheckCircle2, Lock, Plus, Eye } from 'lucide-react';
import {
  ACTIVITY_TYPE_LABEL,
  DISEASE_SEVERITY_LABEL,
  PLANTING_METHODS,
  PLOT_STATUS_LABEL,
  TREATMENT_OUTCOME_LABEL,
  WATER_SOURCES,
  type Activity,
  type Disease,
  type Harvest,
  type PlantingMethod,
  type Plot,
  type PlotStatus,
  type WaterSource,
} from '../types/farming';
import {
  addDaysIso,
  calcHst,
  calcProductivityTonHa,
  FIELD_LIMITS,
  formatArea,
  formatCurrencyIdr,
  formatDateId,
  formatNumberId,
  getGrowthStage,
  RICE_VARIETY_SUGGESTIONS,
  todayIso,
  validatePlotInput,
  type PlotInput,
} from '../lib/validation';
import { ModalForm } from './ModalForm';

interface PlotsPageProps {
  plots: Plot[];
  activities: Activity[];
  diseases: Disease[];
  harvests: Harvest[];
  modalOpen: boolean;
  onOpenCreate: () => void;
  onCloseModal: () => void;
  onSavePlot: (id: string | null, input: PlotInput) => Promise<void>;
  onAdvanceStatus: (id: string, status: PlotStatus) => Promise<void>;
  onDeletePlot: (id: string) => Promise<void>;
}

const emptyPlotForm = (): PlotInput => {
  const today = todayIso();
  return {
    name: '',
    location: '',
    seasonLabel: `Musim Tanam ${new Date().getFullYear()}`,
    variety: 'Inpari 32 HDB',
    areaM2: 5000,
    plantingDate: today,
    plantingMethod: 'Tanam Pindah (Tandur)',
    waterSource: 'Irigasi Teknis',
    seedAmountKg: 15,
    targetHarvestDate: addDaysIso(today, 110),
    status: 'aktif',
    notes: '',
  };
};

export function PlotsPage({
  plots,
  activities,
  diseases,
  harvests,
  modalOpen,
  onOpenCreate,
  onCloseModal,
  onSavePlot,
  onAdvanceStatus,
  onDeletePlot,
}: PlotsPageProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PlotInput>(emptyPlotForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'semua' | PlotStatus>('semua');
  const [selectedPlotId, setSelectedPlotId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openEdit = (plot: Plot) => {
    setEditingId(plot.id);
    setForm({
      name: plot.name,
      location: plot.location,
      seasonLabel: plot.seasonLabel,
      variety: plot.variety,
      areaM2: plot.areaM2,
      plantingDate: plot.plantingDate,
      plantingMethod: plot.plantingMethod,
      waterSource: plot.waterSource,
      seedAmountKg: plot.seedAmountKg,
      targetHarvestDate: plot.targetHarvestDate,
      status: plot.status,
      notes: plot.notes,
    });
    setFormError(null);
    onOpenCreate();
  };

  const handleClose = () => {
    setEditingId(null);
    setForm(emptyPlotForm());
    setFormError(null);
    onCloseModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validatePlotInput(form);
    if (err) {
      setFormError(err);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await onSavePlot(editingId, form);
      handleClose();
    } catch (errObj) {
      setFormError(errObj instanceof Error ? errObj.message : 'Gagal menyimpan petak sawah.');
    } finally {
      setSaving(false);
    }
  };

  const filteredPlots =
    statusFilter === 'semua' ? plots : plots.filter((p) => p.status === statusFilter);

  const selectedPlot = plots.find((p) => p.id === selectedPlotId) || null;

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#EEF1EC] rounded-lg overflow-x-auto max-w-full">
          {(['semua', 'aktif', 'panen', 'selesai'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                statusFilter === st
                  ? 'bg-white text-[#17211C] shadow-xs'
                  : 'text-[#4B5951] hover:text-[#17211C]'
              }`}
            >
              {st === 'semua' ? 'Semua Petak' : PLOT_STATUS_LABEL[st]}
            </button>
          ))}
        </div>
        <p className="text-xs text-[#6C7B72] tabular-nums">
          {filteredPlots.length} petak ditampilkan
        </p>
      </div>

      {/* Plots Grid */}
      {filteredPlots.length === 0 ? (
        <div className="bg-white border border-[#DDE3DB] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#17211C]">
            {plots.length === 0
              ? 'Belum ada petak sawah tercatat.'
              : 'Tidak ada petak dengan status ini.'}
          </p>
          <p className="text-xs text-[#6C7B72]">
            Tambahkan petak sawah untuk mulai mencatat kegiatan tanam, pemupukan, obat, dan panen.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(emptyPlotForm());
              onOpenCreate();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] transition-colors whitespace-nowrap min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            Tambah Petak Sawah
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPlots.map((plot) => {
            const hst = calcHst(plot.plantingDate);
            const stage = getGrowthStage(hst, plot.status);
            const actCount = activities.filter((a) => a.plotId === plot.id).length;
            const disCount = diseases.filter((d) => d.plotId === plot.id).length;
            const plotCost = activities
              .filter((a) => a.plotId === plot.id)
              .reduce((s, a) => s + a.costIdr, 0);
            const plotHarvest = harvests.find((h) => h.plotId === plot.id);
            const tonHa = plotHarvest
              ? calcProductivityTonHa(plotHarvest.yieldGkpKg, plot.areaM2)
              : null;
            const isLocked = plot.status === 'selesai';

            return (
              <article
                key={plot.id}
                className="bg-white border border-[#DDE3DB] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#6C7B72] truncate">
                        {plot.seasonLabel} · {PLOT_STATUS_LABEL[plot.status]}
                      </p>
                      <h2 className="text-base font-semibold text-[#17211C] mt-0.5 truncate">
                        {plot.name}
                      </h2>
                      {plot.location && (
                        <p className="text-xs text-[#6C7B72] mt-0.5 truncate">{plot.location}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-mono font-semibold text-[#17211C] tabular-nums">
                        HST {hst >= 0 ? hst : 0}
                      </p>
                      <p className="text-[11px] text-[#6C7B72]">{stage}</p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-[#EEF1EC] text-xs">
                    <div>
                      <dt className="text-[#6C7B72]">Varietas</dt>
                      <dd className="font-medium text-[#17211C] mt-0.5 truncate">{plot.variety}</dd>
                    </div>
                    <div>
                      <dt className="text-[#6C7B72]">Luas Lahan</dt>
                      <dd className="font-medium text-[#17211C] mt-0.5 tabular-nums">
                        {formatArea(plot.areaM2)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#6C7B72]">Metode & Benih</dt>
                      <dd className="font-medium text-[#17211C] mt-0.5 truncate tabular-nums">
                        {plot.plantingMethod} · {plot.seedAmountKg} kg
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#6C7B72]">Pengairan</dt>
                      <dd className="font-medium text-[#17211C] mt-0.5 truncate">{plot.waterSource}</dd>
                    </div>
                    <div>
                      <dt className="text-[#6C7B72]">Tanggal Tanam</dt>
                      <dd className="font-medium text-[#17211C] mt-0.5 tabular-nums">
                        {formatDateId(plot.plantingDate)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#6C7B72]">
                        {tonHa !== null ? 'Produktivitas' : 'Biaya Tercatat'}
                      </dt>
                      <dd className="font-medium text-[#17211C] mt-0.5 tabular-nums">
                        {tonHa !== null
                          ? `${formatNumberId(tonHa, 2)} ton/ha GKP`
                          : formatCurrencyIdr(plotCost)}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-[11px] text-[#6C7B72] tabular-nums">
                    {actCount} kegiatan · {disCount} kendala hama/penyakit
                    {plotHarvest ? ` · Panen ${formatNumberId(plotHarvest.yieldGkpKg, 0)} kg` : ''}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#EEF1EC] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedPlotId(plot.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#17211C] bg-[#EEF1EC] rounded-lg hover:bg-[#E2E7E1] transition-colors whitespace-nowrap min-h-[36px]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Riwayat
                    </button>
                    {plot.status === 'aktif' && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStatus(plot.id, 'panen')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#A16207] hover:bg-[#FEF7E6] rounded-lg transition-colors whitespace-nowrap min-h-[36px]"
                      >
                        Tandai Panen
                      </button>
                    )}
                    {plot.status === 'panen' && (
                      <button
                        type="button"
                        onClick={() => onAdvanceStatus(plot.id, 'selesai')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1B5E3F] hover:bg-[#E8F2EC] rounded-lg transition-colors whitespace-nowrap min-h-[36px]"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Arsipkan
                      </button>
                    )}
                    {isLocked && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#6C7B72] px-1">
                        <Lock className="w-3 h-3" />
                        Terkunci
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {!isLocked && (
                      <button
                        type="button"
                        onClick={() => openEdit(plot)}
                        aria-label={`Ubah ${plot.name}`}
                        className="p-2 text-[#4B5951] hover:text-[#17211C] hover:bg-[#EEF1EC] rounded-lg transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(plot.id)}
                      aria-label={`Hapus ${plot.name}`}
                      className="p-2 text-[#4B5951] hover:text-[#B91C1C] hover:bg-[#FDECEC] rounded-lg transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Plot History Detail Modal */}
      <ModalForm
        open={Boolean(selectedPlot)}
        title={selectedPlot ? `Riwayat: ${selectedPlot.name}` : 'Riwayat Petak'}
        subtitle={
          selectedPlot
            ? `${selectedPlot.variety} · ${selectedPlot.seasonLabel} · Tanam ${formatDateId(selectedPlot.plantingDate)}`
            : ''
        }
        onClose={() => setSelectedPlotId(null)}
        maxWidthClass="max-w-2xl"
      >
        {selectedPlot && (() => {
          const pActs = activities.filter((a) => a.plotId === selectedPlot.id);
          const pDis = diseases.filter((d) => d.plotId === selectedPlot.id);
          const pHarv = harvests.filter((h) => h.plotId === selectedPlot.id);
          return (
            <div className="space-y-5 text-sm">
              {selectedPlot.notes && (
                <p className="text-xs text-[#4B5951] leading-relaxed bg-[#F6F7F4] rounded-lg p-3">
                  {selectedPlot.notes}
                </p>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#17211C]">
                  Kegiatan Tanam, Pemupukan & Obat ({pActs.length})
                </h3>
                {pActs.length === 0 ? (
                  <p className="text-xs text-[#6C7B72]">Belum ada kegiatan pada petak ini.</p>
                ) : (
                  <div className="divide-y divide-[#EEF1EC] border border-[#DDE3DB] rounded-lg">
                    {pActs.map((a) => (
                      <div key={a.id} className="p-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#17211C]">{a.title}</p>
                          <p className="text-[11px] text-[#6C7B72] tabular-nums mt-0.5">
                            {ACTIVITY_TYPE_LABEL[a.type]} · {formatDateId(a.date)} · HST {a.hst}
                          </p>
                          {a.productName && (
                            <p className="text-[11px] text-[#4B5951] mt-0.5 tabular-nums">
                              {a.productName}
                              {a.dosage > 0 ? ` (${a.dosage} ${a.dosageUnit})` : ''}
                            </p>
                          )}
                        </div>
                        <span className="text-xs font-mono text-[#17211C] shrink-0 tabular-nums">
                          {a.costIdr > 0 ? formatCurrencyIdr(a.costIdr) : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#17211C]">
                  Kendala Hama & Penyakit ({pDis.length})
                </h3>
                {pDis.length === 0 ? (
                  <p className="text-xs text-[#6C7B72]">Belum ada laporan kendala pada petak ini.</p>
                ) : (
                  <div className="divide-y divide-[#EEF1EC] border border-[#DDE3DB] rounded-lg">
                    {pDis.map((d) => (
                      <div key={d.id} className="p-3 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#17211C]">{d.name}</p>
                          <span className="text-[11px] font-medium text-[#A16207]">
                            {DISEASE_SEVERITY_LABEL[d.severity]} · {TREATMENT_OUTCOME_LABEL[d.treatmentOutcome]}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6C7B72] tabular-nums">
                          {formatDateId(d.detectedDate)} · HST {d.hst} · Area {d.affectedPercent}%
                        </p>
                        {d.medicineUsed && (
                          <p className="text-[11px] text-[#4B5951]">Obat: {d.medicineUsed}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#17211C]">
                  Hasil Panen ({pHarv.length})
                </h3>
                {pHarv.length === 0 ? (
                  <p className="text-xs text-[#6C7B72]">Belum ada catatan panen pada petak ini.</p>
                ) : (
                  <div className="divide-y divide-[#EEF1EC] border border-[#DDE3DB] rounded-lg">
                    {pHarv.map((h) => (
                      <div key={h.id} className="p-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold text-[#17211C] tabular-nums">
                            {formatNumberId(h.yieldGkpKg, 0)} kg GKP ({formatNumberId(calcProductivityTonHa(h.yieldGkpKg, selectedPlot.areaM2), 2)} ton/ha)
                          </p>
                          <p className="text-[11px] text-[#6C7B72] tabular-nums">
                            {formatDateId(h.harvestDate)} · HST {h.hst} · {h.qualityGrade}
                          </p>
                        </div>
                        <span className="text-xs font-mono font-medium text-[#1B5E3F] tabular-nums">
                          {formatCurrencyIdr(h.totalRevenueIdr)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </ModalForm>

      {/* Delete Confirmation Modal */}
      <ModalForm
        open={Boolean(confirmDeleteId)}
        title="Hapus Petak Sawah?"
        subtitle="Seluruh catatan kegiatan, penyakit, dan panen pada petak ini akan ikut terhapus permanen."
        onClose={() => setConfirmDeleteId(null)}
        maxWidthClass="max-w-md"
      >
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="px-4 py-2 text-sm font-medium text-[#4B5951] bg-[#EEF1EC] rounded-lg hover:bg-[#E2E7E1] min-h-[40px]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!confirmDeleteId) return;
              await onDeletePlot(confirmDeleteId);
              setConfirmDeleteId(null);
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] min-h-[40px]"
          >
            Ya, Hapus
          </button>
        </div>
      </ModalForm>

      {/* Create / Edit Plot Modal */}
      <ModalForm
        open={modalOpen}
        title={editingId ? 'Ubah Data Petak Sawah' : 'Tambah Petak Sawah'}
        subtitle="Catat identitas lahan, varietas benih, dan tanggal tanam untuk perhitungan HST otomatis."
        onClose={handleClose}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-xs text-[#B91C1C] bg-[#FDECEC] px-3 py-2 rounded-lg">{formError}</p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Nama Petak *</span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.name}
                placeholder="Contoh: Petak Utara — Blok A"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Label Musim Tanam *</span>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.seasonLabel}
                placeholder="Contoh: Musim Tanam I 2026"
                value={form.seasonLabel}
                onChange={(e) => setForm({ ...form, seasonLabel: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Lokasi Lahan</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.location}
                placeholder="Desa / Kecamatan"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Varietas Padi *</span>
              <input
                type="text"
                required
                list="rice-varieties"
                maxLength={FIELD_LIMITS.variety}
                placeholder="Contoh: Inpari 32 HDB"
                value={form.variety}
                onChange={(e) => setForm({ ...form, variety: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
              <datalist id="rice-varieties">
                {RICE_VARIETY_SUGGESTIONS.map((v) => (
                  <option key={v} value={v} />
                ))}
              </datalist>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Luas Lahan (m²) *</span>
              <input
                type="number"
                required
                min={1}
                max={10000000}
                step="any"
                value={form.areaM2}
                onChange={(e) => setForm({ ...form, areaM2: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
              <span className="text-[11px] text-[#6C7B72] tabular-nums">
                Setara {formatNumberId(form.areaM2 / 10000, 2)} ha
              </span>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Jumlah Benih (kg)</span>
              <input
                type="number"
                min={0}
                max={100000}
                step="any"
                value={form.seedAmountKg}
                onChange={(e) => setForm({ ...form, seedAmountKg: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Tanggal Tanam *</span>
              <input
                type="date"
                required
                value={form.plantingDate}
                onChange={(e) => {
                  const newDate = e.target.value;
                  setForm({
                    ...form,
                    plantingDate: newDate,
                    targetHarvestDate: form.targetHarvestDate || addDaysIso(newDate, 110),
                  });
                }}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Perkiraan Panen</span>
              <input
                type="date"
                value={form.targetHarvestDate}
                onChange={(e) => setForm({ ...form, targetHarvestDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Metode Tanam</span>
              <select
                value={form.plantingMethod}
                onChange={(e) => setForm({ ...form, plantingMethod: e.target.value as PlantingMethod })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              >
                {PLANTING_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Sumber Air</span>
              <select
                value={form.waterSource}
                onChange={(e) => setForm({ ...form, waterSource: e.target.value as WaterSource })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              >
                {WATER_SOURCES.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#17211C]">Catatan Awal Lahan</span>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.plotNotes}
              placeholder="Contoh: Riwayat tanah, kondisi saluran air, umur bibit pindah (HSS)."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C]"
            />
          </label>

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
              {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Petak'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}

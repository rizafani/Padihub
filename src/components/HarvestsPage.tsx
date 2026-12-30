import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download, Pencil, Plus, Trash2, Wheat } from 'lucide-react';
import {
  QUALITY_GRADES,
  type Activity,
  type Harvest,
  type Plot,
  type QualityGrade,
} from '../types/farming';
import {
  calcHst,
  calcProductivityTonHa,
  FIELD_LIMITS,
  formatArea,
  formatCurrencyIdr,
  formatDateId,
  formatNumberId,
  todayIso,
  validateHarvestInput,
  type HarvestInput,
} from '../lib/validation';
import { ModalForm } from './ModalForm';

const HARVEST_IMG = '/src/assets/images/golden_rice_harvest_1798643132464.jpg';

interface HarvestsPageProps {
  plots: Plot[];
  activities: Activity[];
  harvests: Harvest[];
  modalOpen: boolean;
  onOpenCreate: () => void;
  onCloseModal: () => void;
  onSaveHarvest: (id: string | null, input: HarvestInput) => Promise<void>;
  onDeleteHarvest: (id: string) => Promise<void>;
  onExportCsv: () => void;
  onNeedPlotFirst: () => void;
}

export function HarvestsPage({
  plots,
  activities,
  harvests,
  modalOpen,
  onOpenCreate,
  onCloseModal,
  onSaveHarvest,
  onDeleteHarvest,
  onExportCsv,
  onNeedPlotFirst,
}: HarvestsPageProps) {
  const defaultPlot = plots.find((p) => p.status !== 'selesai') || plots[0];

  const makeEmptyForm = (): HarvestInput => {
    const harvestDate = todayIso();
    return {
      plotId: defaultPlot?.id || '',
      plotName: defaultPlot?.name || '',
      harvestDate,
      hst: defaultPlot ? Math.max(1, calcHst(defaultPlot.plantingDate, harvestDate)) : 110,
      yieldGkpKg: 0,
      yieldGkgKg: 0,
      moisturePercent: 20,
      qualityGrade: 'Baik (Medium)',
      pricePerKgIdr: 6800,
      totalRevenueIdr: 0,
      harvestCostIdr: 0,
      soldTo: '',
      evaluation: '',
    };
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<HarvestInput>(makeEmptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [imgError, setImgError] = useState(false);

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

  const openEdit = (h: Harvest) => {
    setEditingId(h.id);
    setForm({
      plotId: h.plotId,
      plotName: h.plotName,
      harvestDate: h.harvestDate,
      hst: h.hst,
      yieldGkpKg: h.yieldGkpKg,
      yieldGkgKg: h.yieldGkgKg,
      moisturePercent: h.moisturePercent,
      qualityGrade: h.qualityGrade,
      pricePerKgIdr: h.pricePerKgIdr,
      totalRevenueIdr: h.totalRevenueIdr,
      harvestCostIdr: h.harvestCostIdr,
      soldTo: h.soldTo,
      evaluation: h.evaluation,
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
    const autoRevenue =
      form.totalRevenueIdr > 0
        ? form.totalRevenueIdr
        : Math.round(form.yieldGkpKg * form.pricePerKgIdr);
    const payload: HarvestInput = {
      ...form,
      plotName: plot?.name || form.plotName,
      totalRevenueIdr: autoRevenue,
    };
    const err = validateHarvestInput(payload);
    if (err) {
      setFormError(err);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await onSaveHarvest(editingId, payload);
      handleClose();
    } catch (errObj) {
      setFormError(errObj instanceof Error ? errObj.message : 'Gagal menyimpan hasil panen.');
    } finally {
      setSaving(false);
    }
  };

  const totalGkpKg = harvests.reduce((s, h) => s + h.yieldGkpKg, 0);
  const totalRevenue = harvests.reduce((s, h) => s + h.totalRevenueIdr, 0);
  const totalHarvestCost = harvests.reduce((s, h) => s + h.harvestCostIdr, 0);
  const harvestedPlotIds = new Set(harvests.map((h) => h.plotId));
  const totalInputCostForHarvestedPlots = activities
    .filter((a) => harvestedPlotIds.has(a.plotId))
    .reduce((s, a) => s + a.costIdr, 0);
  const netProfit = totalRevenue - totalHarvestCost - totalInputCostForHarvestedPlots;

  const chartData = harvests.map((h) => {
    const plot = plots.find((p) => p.id === h.plotId);
    const tonHa = plot ? calcProductivityTonHa(h.yieldGkpKg, plot.areaM2) : 0;
    return {
      name: h.plotName.length > 18 ? `${h.plotName.slice(0, 16)}…` : h.plotName,
      tonHa: Number(tonHa.toFixed(2)),
    };
  });

  return (
    <div className="space-y-6">
      {harvests.length === 0 ? (
        <div className="bg-white border border-[#DDE3DB] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#A16207]">Pencatatan panen</p>
              <h2 className="text-2xl font-bold text-[#17211C] tracking-tight">
                Belum ada hasil panen tercatat
              </h2>
              <p className="text-sm text-[#4B5951] leading-relaxed">
                Catat berat Gabah Kering Panen (GKP), kadar air, mutu, harga jual, dan biaya panen untuk melihat produktivitas dalam ton/ha serta estimasi keuntungan bersih setiap petak.
              </p>
            </div>
            <div>
              <button
                type="button"
                onClick={openNew}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] min-h-[42px]"
              >
                <Plus className="w-4 h-4" />
                Catat Hasil Panen
              </button>
            </div>
          </div>
          <div className="md:col-span-5 min-h-[200px] bg-[#FEF7E6] relative overflow-hidden">
            {!imgError ? (
              <img
                src={HARVEST_IMG}
                alt="Bulir padi menguning siap panen"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover md:absolute md:inset-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#A16207]">
                <Wheat className="w-12 h-12" />
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white border border-[#DDE3DB] rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-[#6C7B72]">Total Gabah (GKP)</p>
              <p className="text-2xl font-bold text-[#17211C] tabular-nums mt-1">
                {formatNumberId(totalGkpKg, 0)} kg
              </p>
            </div>
            <div className="bg-white border border-[#DDE3DB] rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-[#6C7B72]">Pendapatan Kotor</p>
              <p className="text-xl sm:text-2xl font-bold text-[#17211C] tabular-nums mt-1 truncate">
                {formatCurrencyIdr(totalRevenue)}
              </p>
            </div>
            <div className="bg-white border border-[#DDE3DB] rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-[#6C7B72]">Total Biaya Petak Panen</p>
              <p className="text-xl sm:text-2xl font-bold text-[#17211C] tabular-nums mt-1 truncate">
                {formatCurrencyIdr(totalHarvestCost + totalInputCostForHarvestedPlots)}
              </p>
            </div>
            <div className="bg-white border border-[#DDE3DB] rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-[#6C7B72]">Estimasi Laba Bersih</p>
              <p
                className={`text-xl sm:text-2xl font-bold tabular-nums mt-1 truncate ${
                  netProfit >= 0 ? 'text-[#1B5E3F]' : 'text-[#B91C1C]'
                }`}
              >
                {formatCurrencyIdr(netProfit)}
              </p>
            </div>
          </div>

          {/* Chart & Export bar */}
          <div className="bg-white border border-[#DDE3DB] rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-[#17211C]">
                  Perbandingan Produktivitas (ton/ha GKP)
                </h2>
                <p className="text-xs text-[#6C7B72] mt-0.5">
                  Dihitung otomatis dari berat gabah dibagi luas masing-masing petak
                </p>
              </div>
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#17211C] bg-[#EEF1EC] rounded-lg hover:bg-[#E2E7E1] whitespace-nowrap min-h-[38px]"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh CSV
              </button>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF1EC" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#4B5951' }}
                    axisLine={{ stroke: '#DDE3DB' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#6C7B72' }}
                    axisLine={false}
                    tickLine={false}
                    unit=" t"
                  />
                  <Tooltip
                    formatter={(val) => [`${val} ton/ha`, 'Produktivitas']}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #DDE3DB',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="tonHa" fill="#A16207" radius={[4, 4, 0, 0]} maxBarSize={52} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Harvest Records Table */}
          <div className="bg-white border border-[#DDE3DB] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DDE3DB] bg-[#F6F7F4] text-[11px] font-semibold text-[#4B5951]">
                    <th className="px-4 py-3 whitespace-nowrap">Petak & Tanggal</th>
                    <th className="px-4 py-3 whitespace-nowrap text-right">Hasil GKP</th>
                    <th className="px-4 py-3 whitespace-nowrap text-right">Produktivitas</th>
                    <th className="px-4 py-3 whitespace-nowrap">Mutu & KA</th>
                    <th className="px-4 py-3 whitespace-nowrap text-right">Pendapatan</th>
                    <th className="px-4 py-3 whitespace-nowrap text-right">Laba Bersih</th>
                    <th className="px-4 py-3 whitespace-nowrap text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1EC] text-xs">
                  {harvests.map((h) => {
                    const plot = plots.find((p) => p.id === h.plotId);
                    const tonHa = plot ? calcProductivityTonHa(h.yieldGkpKg, plot.areaM2) : 0;
                    const inputCost = activities
                      .filter((a) => a.plotId === h.plotId)
                      .reduce((s, a) => s + a.costIdr, 0);
                    const rowNet = h.totalRevenueIdr - h.harvestCostIdr - inputCost;

                    return (
                      <tr key={h.id} className="hover:bg-[#F6F7F4]/70 align-top">
                        <td className="px-4 py-3.5 min-w-[200px]">
                          <p className="font-semibold text-[#17211C]">{h.plotName}</p>
                          <p className="text-[11px] text-[#6C7B72] tabular-nums mt-0.5">
                            {formatDateId(h.harvestDate)} · HST {h.hst}
                            {plot ? ` · ${formatArea(plot.areaM2)}` : ''}
                          </p>
                          {h.evaluation && (
                            <p className="text-[11px] text-[#4B5951] mt-1 max-w-xs leading-relaxed">
                              {h.evaluation}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
                          <p className="font-mono font-semibold text-[#17211C]">
                            {formatNumberId(h.yieldGkpKg, 0)} kg
                          </p>
                          {h.yieldGkgKg > 0 && (
                            <p className="text-[11px] text-[#6C7B72]">
                              GKG {formatNumberId(h.yieldGkgKg, 0)} kg
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap font-mono font-medium text-[#17211C] tabular-nums">
                          {plot ? `${formatNumberId(tonHa, 2)} t/ha` : '—'}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                          <p className="text-[#17211C]">{h.qualityGrade}</p>
                          <p className="text-[11px] text-[#6C7B72]">
                            KA {h.moisturePercent}%{h.soldTo ? ` · ${h.soldTo}` : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap font-mono text-[#17211C] tabular-nums">
                          <p className="font-medium">{formatCurrencyIdr(h.totalRevenueIdr)}</p>
                          <p className="text-[11px] text-[#6C7B72]">
                            {formatCurrencyIdr(h.pricePerKgIdr)}/kg
                          </p>
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right whitespace-nowrap font-mono font-semibold tabular-nums ${
                            rowNet >= 0 ? 'text-[#1B5E3F]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {formatCurrencyIdr(rowNet)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEdit(h)}
                              aria-label={`Ubah panen ${h.plotName}`}
                              className="p-2 text-[#4B5951] hover:text-[#17211C] hover:bg-[#EEF1EC] rounded-lg min-w-[34px] min-h-[34px] flex items-center justify-center"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteHarvest(h.id)}
                              aria-label={`Hapus panen ${h.plotName}`}
                              className="p-2 text-[#4B5951] hover:text-[#B91C1C] hover:bg-[#FDECEC] rounded-lg min-w-[34px] min-h-[34px] flex items-center justify-center"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Harvest Form Modal */}
      <ModalForm
        open={modalOpen}
        title={editingId ? 'Ubah Catatan Panen' : 'Catat Hasil Panen'}
        subtitle="Masukkan hasil gabah, kadar air, harga jual, serta evaluasi musim tanam."
        onClose={handleClose}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-xs text-[#B91C1C] bg-[#FDECEC] px-3 py-2 rounded-lg">{formError}</p>
          )}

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
                    hst: p ? Math.max(1, calcHst(p.plantingDate, prev.harvestDate)) : prev.hst,
                  }));
                }}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] disabled:bg-[#F6F7F4] min-h-[42px]"
              >
                <option value="">Pilih petak...</option>
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatNumberId(p.areaM2 / 10000, 2)} ha)
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="block col-span-2 space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Tanggal Panen *</span>
                <input
                  type="date"
                  required
                  value={form.harvestDate}
                  onChange={(e) => {
                    const dt = e.target.value;
                    const p = plots.find((item) => item.id === form.plotId);
                    setForm((prev) => ({
                      ...prev,
                      harvestDate: dt,
                      hst: p ? Math.max(1, calcHst(p.plantingDate, dt)) : prev.hst,
                    }));
                  }}
                  className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#17211C]">HST</span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={form.hst}
                  onChange={(e) => setForm({ ...form, hst: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] font-mono tabular-nums min-h-[42px]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Berat Gabah Kering Panen / GKP (kg) *</span>
              <input
                type="number"
                required
                min={0.1}
                max={1000000}
                step="any"
                value={form.yieldGkpKg || ''}
                onChange={(e) => {
                  const gkp = Number(e.target.value);
                  setForm((prev) => ({
                    ...prev,
                    yieldGkpKg: gkp,
                    totalRevenueIdr: Math.round(gkp * prev.pricePerKgIdr),
                  }));
                }}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Berat Gabah Kering Giling / GKG (kg)</span>
              <input
                type="number"
                min={0}
                max={1000000}
                step="any"
                value={form.yieldGkgKg}
                onChange={(e) => setForm({ ...form, yieldGkgKg: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Kadar Air (%)</span>
              <input
                type="number"
                min={0}
                max={45}
                step="any"
                value={form.moisturePercent}
                onChange={(e) => setForm({ ...form, moisturePercent: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Mutu Gabah</span>
              <select
                value={form.qualityGrade}
                onChange={(e) => setForm({ ...form, qualityGrade: e.target.value as QualityGrade })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              >
                {QUALITY_GRADES.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Harga Jual per kg (Rp)</span>
              <input
                type="number"
                min={0}
                max={1000000}
                step="any"
                value={form.pricePerKgIdr}
                onChange={(e) => {
                  const price = Number(e.target.value);
                  setForm((prev) => ({
                    ...prev,
                    pricePerKgIdr: price,
                    totalRevenueIdr: Math.round(prev.yieldGkpKg * price),
                  }));
                }}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Total Penjualan (Rp)</span>
              <input
                type="number"
                min={0}
                max={10000000000}
                step="any"
                value={form.totalRevenueIdr}
                onChange={(e) => setForm({ ...form, totalRevenueIdr: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Biaya Panen & Angkut (Rp)</span>
              <input
                type="number"
                min={0}
                max={1000000000}
                step="any"
                value={form.harvestCostIdr}
                onChange={(e) => setForm({ ...form, harvestCostIdr: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Pembeli / Tempat Jual</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.soldTo}
                placeholder="Contoh: KUD Tani Makmur / Tengkulak"
                value={form.soldTo}
                onChange={(e) => setForm({ ...form, soldTo: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#17211C]">Evaluasi Musim Tanam</span>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.evaluation}
              placeholder="Catatan perbandingan hasil, efektivitas pupuk/obat, dan rencana musim berikutnya."
              value={form.evaluation}
              onChange={(e) => setForm({ ...form, evaluation: e.target.value })}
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
              {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Panen'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}

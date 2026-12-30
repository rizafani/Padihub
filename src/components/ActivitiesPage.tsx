import React, { useEffect, useMemo, useState } from 'react';
import { Pencil, Search, Trash2, Plus } from 'lucide-react';
import {
  ACTIVITY_TYPE_LABEL,
  DOSAGE_UNITS,
  type Activity,
  type ActivityType,
  type DosageUnit,
  type Plot,
} from '../types/farming';
import {
  calcHst,
  FERTILIZER_SUGGESTIONS,
  FIELD_LIMITS,
  formatCurrencyIdr,
  formatDateId,
  PESTICIDE_SUGGESTIONS,
  todayIso,
  validateActivityInput,
  type ActivityInput,
} from '../lib/validation';
import { ModalForm } from './ModalForm';

interface ActivitiesPageProps {
  plots: Plot[];
  activities: Activity[];
  modalOpen: boolean;
  onOpenCreate: () => void;
  onCloseModal: () => void;
  onSaveActivity: (id: string | null, input: ActivityInput) => Promise<void>;
  onDeleteActivity: (id: string) => Promise<void>;
  onNeedPlotFirst: () => void;
}

export function ActivitiesPage({
  plots,
  activities,
  modalOpen,
  onOpenCreate,
  onCloseModal,
  onSaveActivity,
  onDeleteActivity,
  onNeedPlotFirst,
}: ActivitiesPageProps) {
  const defaultPlot = plots.find((p) => p.status !== 'selesai') || plots[0];

  const makeEmptyForm = (type: ActivityType = 'pemupukan'): ActivityInput => {
    const date = todayIso();
    return {
      plotId: defaultPlot?.id || '',
      plotName: defaultPlot?.name || '',
      type,
      date,
      hst: defaultPlot ? calcHst(defaultPlot.plantingDate, date) : 0,
      title: '',
      productName: '',
      productCategory: type === 'pemupukan' ? 'Pupuk Majemuk' : type === 'penyemprotan' ? 'Insektisida' : '',
      activeIngredient: '',
      dosage: 0,
      dosageUnit: type === 'penyemprotan' ? 'ml' : 'kg',
      waterVolumeL: type === 'penyemprotan' ? 160 : 0,
      method: '',
      target: '',
      costIdr: 0,
      weather: '',
      notes: '',
    };
  };

  const [typeFilter, setTypeFilter] = useState<'semua' | ActivityType>('semua');
  const [plotFilter, setPlotFilter] = useState<string>('semua');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ActivityInput>(() => makeEmptyForm('pemupukan'));
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activities.filter((a) => {
      if (typeFilter !== 'semua' && a.type !== typeFilter) return false;
      if (plotFilter !== 'semua' && a.plotId !== plotFilter) return false;
      if (q) {
        const hay = `${a.title} ${a.productName} ${a.activeIngredient} ${a.target} ${a.plotName} ${a.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, typeFilter, plotFilter, search]);

  const filteredTotalCost = filtered.reduce((sum, a) => sum + (a.costIdr || 0), 0);

  const openNew = () => {
    if (plots.length === 0) {
      onNeedPlotFirst();
      return;
    }
    setEditingId(null);
    setForm(makeEmptyForm(typeFilter === 'semua' ? 'pemupukan' : typeFilter));
    setFormError(null);
    onOpenCreate();
  };

  const openEdit = (act: Activity) => {
    setEditingId(act.id);
    setForm({
      plotId: act.plotId,
      plotName: act.plotName,
      type: act.type,
      date: act.date,
      hst: act.hst,
      title: act.title,
      productName: act.productName,
      productCategory: act.productCategory,
      activeIngredient: act.activeIngredient,
      dosage: act.dosage,
      dosageUnit: act.dosageUnit,
      waterVolumeL: act.waterVolumeL,
      method: act.method,
      target: act.target,
      costIdr: act.costIdr,
      weather: act.weather,
      notes: act.notes,
    });
    setFormError(null);
    onOpenCreate();
  };

  useEffect(() => {
    if (modalOpen && !editingId && (!form.plotId || !plots.some((p) => p.id === form.plotId)) && defaultPlot) {
      setForm(makeEmptyForm(typeFilter === 'semua' ? 'pemupukan' : typeFilter));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen, editingId, defaultPlot?.id, plots.length]);

  const handleClose = () => {
    setEditingId(null);
    setForm(makeEmptyForm(typeFilter === 'semua' ? 'pemupukan' : typeFilter));
    setFormError(null);
    onCloseModal();
  };

  const handleSelectPreset = (name: string, category: string, active = '') => {
    setForm((prev) => ({
      ...prev,
      productName: name,
      productCategory: category,
      activeIngredient: active || prev.activeIngredient,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const plot = plots.find((p) => p.id === form.plotId);
    const payload: ActivityInput = {
      ...form,
      plotName: plot?.name || form.plotName,
    };
    const err = validateActivityInput(payload);
    if (err) {
      setFormError(err);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await onSaveActivity(editingId, payload);
      handleClose();
    } catch (errObj) {
      setFormError(errObj instanceof Error ? errObj.message : 'Gagal menyimpan catatan kegiatan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#EEF1EC] rounded-lg overflow-x-auto max-w-full">
          {(['semua', 'penanaman', 'pemupukan', 'penyemprotan', 'perawatan'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                typeFilter === t
                  ? 'bg-white text-[#17211C] shadow-xs'
                  : 'text-[#4B5951] hover:text-[#17211C]'
              }`}
            >
              {t === 'semua' ? 'Semua' : t === 'penyemprotan' ? 'Penyemprotan' : t === 'perawatan' ? 'Perawatan' : ACTIVITY_TYPE_LABEL[t]}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {plots.length > 0 && (
            <select
              aria-label="Filter petak sawah"
              value={plotFilter}
              onChange={(e) => setPlotFilter(e.target.value)}
              className="px-3 py-2 text-xs border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[40px]"
            >
              <option value="semua">Semua Petak</option>
              {plots.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          <div className="relative">
            <Search className="w-4 h-4 text-[#6C7B72] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="Cari pupuk, obat, sasaran..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full sm:w-56 pl-9 pr-3 py-2 text-xs border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[40px]"
            />
          </div>
        </div>
      </div>

      {/* Summary line */}
      <div className="flex items-center justify-between text-xs text-[#6C7B72] tabular-nums">
        <span>{filtered.length} catatan ditampilkan</span>
        <span>Total biaya terfilter: {formatCurrencyIdr(filteredTotalCost)}</span>
      </div>

      {/* Table / List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#DDE3DB] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#17211C]">Belum ada catatan kegiatan yang sesuai.</p>
          <p className="text-xs text-[#6C7B72]">
            Catat aktivitas penanaman, pemupukan Urea/NPK, hingga penyemprotan insektisida atau fungisida lengkap dengan dosisnya.
          </p>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] min-h-[40px]"
          >
            <Plus className="w-4 h-4" />
            Catat Kegiatan
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#DDE3DB] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DDE3DB] bg-[#F6F7F4] text-[11px] font-semibold text-[#4B5951]">
                  <th className="px-4 py-3 whitespace-nowrap">Tanggal / HST</th>
                  <th className="px-4 py-3 whitespace-nowrap">Kegiatan & Petak</th>
                  <th className="px-4 py-3 whitespace-nowrap">Pupuk / Obat Digunakan</th>
                  <th className="px-4 py-3 whitespace-nowrap">Dosis & Cara</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Biaya</th>
                  <th className="px-4 py-3 whitespace-nowrap text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1EC] text-xs">
                {filtered.map((act) => (
                  <tr key={act.id} className="hover:bg-[#F6F7F4]/70 transition-colors align-top">
                    <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                      <p className="font-medium text-[#17211C]">{formatDateId(act.date)}</p>
                      <p className="text-[11px] text-[#6C7B72] font-mono">HST {act.hst}</p>
                    </td>
                    <td className="px-4 py-3.5 min-w-[200px]">
                      <p className="font-semibold text-[#17211C]">{act.title}</p>
                      <p className="text-[11px] text-[#6C7B72] mt-0.5">
                        {ACTIVITY_TYPE_LABEL[act.type]} · {act.plotName}
                      </p>
                      {act.notes && (
                        <p className="text-[11px] text-[#4B5951] mt-1 line-clamp-2 max-w-xs">
                          {act.notes}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 min-w-[170px]">
                      <p className="font-medium text-[#17211C]">
                        {act.productName || '—'}
                      </p>
                      {(act.productCategory || act.activeIngredient) && (
                        <p className="text-[11px] text-[#6C7B72] mt-0.5">
                          {[act.productCategory, act.activeIngredient].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 min-w-[150px] tabular-nums">
                      <p className="font-medium text-[#17211C]">
                        {act.dosage > 0 ? `${act.dosage} ${act.dosageUnit}` : '—'}
                        {act.waterVolumeL > 0 ? ` / ${act.waterVolumeL} L air` : ''}
                      </p>
                      {(act.method || act.target) && (
                        <p className="text-[11px] text-[#6C7B72] mt-0.5">
                          {[act.method, act.target].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap font-mono font-medium text-[#17211C] tabular-nums">
                      {act.costIdr > 0 ? formatCurrencyIdr(act.costIdr) : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(act)}
                          aria-label={`Ubah ${act.title}`}
                          className="p-2 text-[#4B5951] hover:text-[#17211C] hover:bg-[#EEF1EC] rounded-lg min-w-[34px] min-h-[34px] flex items-center justify-center"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteActivity(act.id)}
                          aria-label={`Hapus ${act.title}`}
                          className="p-2 text-[#4B5951] hover:text-[#B91C1C] hover:bg-[#FDECEC] rounded-lg min-w-[34px] min-h-[34px] flex items-center justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Activity Form Modal */}
      <ModalForm
        open={modalOpen}
        title={editingId ? 'Ubah Catatan Kegiatan' : 'Catat Kegiatan Pertanian'}
        subtitle="Simpan detail penanaman, dosis pupuk, atau obat semprot beserta bahan aktif dan biaya."
        onClose={handleClose}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <p className="text-xs text-[#B91C1C] bg-[#FDECEC] px-3 py-2 rounded-lg">{formError}</p>
          )}

          {/* Type selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#EEF1EC] rounded-lg">
            {(['penanaman', 'pemupukan', 'penyemprotan', 'perawatan'] as ActivityType[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    type: t,
                    dosageUnit: t === 'penyemprotan' ? 'ml' : 'kg',
                    productCategory:
                      t === 'pemupukan'
                        ? 'Pupuk Majemuk'
                        : t === 'penyemprotan'
                        ? 'Insektisida'
                        : t === 'penanaman'
                        ? 'Benih'
                        : '',
                  }))
                }
                className={`px-2 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[36px] ${
                  form.type === t
                    ? 'bg-white text-[#1B5E3F] shadow-xs font-semibold'
                    : 'text-[#4B5951] hover:text-[#17211C]'
                }`}
              >
                {t === 'penyemprotan' ? 'Semprot Obat' : t === 'perawatan' ? 'Perawatan' : ACTIVITY_TYPE_LABEL[t]}
              </button>
            ))}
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
                    hst: p ? calcHst(p.plantingDate, prev.date) : prev.hst,
                  }));
                }}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] disabled:bg-[#F6F7F4] min-h-[42px]"
              >
                <option value="">Pilih petak...</option>
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.variety})
                  </option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-3 gap-2">
              <label className="block col-span-2 space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Tanggal *</span>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => {
                    const newDate = e.target.value;
                    const p = plots.find((item) => item.id === form.plotId);
                    setForm((prev) => ({
                      ...prev,
                      date: newDate,
                      hst: p ? calcHst(p.plantingDate, newDate) : prev.hst,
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
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#17211C]">Judul Kegiatan *</span>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.title}
              placeholder={
                form.type === 'pemupukan'
                  ? 'Contoh: Pemupukan Susulan I'
                  : form.type === 'penyemprotan'
                  ? 'Contoh: Penyemprotan Preventif Wereng & Jamur'
                  : 'Contoh: Tanam Pindah Jajar Legowo / Penyiangan Gulma'
              }
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
            />
          </label>

          {/* Quick presets for fertilizers & pesticides */}
          {(form.type === 'pemupukan' || form.type === 'penyemprotan') && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-[#6C7B72]">
                Pilihan cepat {form.type === 'pemupukan' ? 'pupuk umum' : 'obat / pestisida umum'}:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {form.type === 'pemupukan'
                  ? FERTILIZER_SUGGESTIONS.slice(0, 6).map((s) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => handleSelectPreset(s.name, s.category)}
                        className="px-2.5 py-1 text-[11px] text-[#4B5951] bg-[#EEF1EC] hover:bg-[#E2E7E1] rounded-md transition-colors whitespace-nowrap"
                      >
                        {s.name}
                      </button>
                    ))
                  : PESTICIDE_SUGGESTIONS.slice(0, 6).map((s) => (
                      <button
                        key={s.name}
                        type="button"
                        onClick={() => handleSelectPreset(s.name, s.category, s.active)}
                        className="px-2.5 py-1 text-[11px] text-[#4B5951] bg-[#EEF1EC] hover:bg-[#E2E7E1] rounded-md transition-colors whitespace-nowrap"
                      >
                        {s.name}
                      </button>
                    ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">
                {form.type === 'pemupukan'
                  ? 'Nama Pupuk'
                  : form.type === 'penyemprotan'
                  ? 'Merek / Nama Obat'
                  : 'Bahan / Benih'}
              </span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.productName}
                placeholder="Contoh: NPK Phonska / Score 250 EC"
                value={form.productName}
                onChange={(e) => setForm({ ...form, productName: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Kategori / Golongan</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.productCategory}
                placeholder="Insektisida, Fungisida, Pupuk Majemuk..."
                value={form.productCategory}
                onChange={(e) => setForm({ ...form, productCategory: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            {form.type === 'penyemprotan' && (
              <label className="block sm:col-span-2 space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Bahan Aktif</span>
                <input
                  type="text"
                  maxLength={FIELD_LIMITS.activeIngredient}
                  placeholder="Contoh: Difenokonazol 250 g/l"
                  value={form.activeIngredient}
                  onChange={(e) => setForm({ ...form, activeIngredient: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
                />
              </label>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Dosis / Jumlah</span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  step="any"
                  value={form.dosage}
                  onChange={(e) => setForm({ ...form, dosage: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Satuan</span>
                <select
                  value={form.dosageUnit}
                  onChange={(e) => setForm({ ...form, dosageUnit: e.target.value as DosageUnit })}
                  className="w-full px-2.5 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
                >
                  {DOSAGE_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {form.type === 'penyemprotan' ? (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Volume Air Semprot (liter)</span>
                <input
                  type="number"
                  min={0}
                  max={100000}
                  step="any"
                  value={form.waterVolumeL}
                  onChange={(e) => setForm({ ...form, waterVolumeL: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
                />
              </label>
            ) : (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Biaya (Rp)</span>
                <input
                  type="number"
                  min={0}
                  max={1000000000}
                  step="any"
                  value={form.costIdr}
                  onChange={(e) => setForm({ ...form, costIdr: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Metode Aplikasi</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.method}
                placeholder="Tabur merata / Semprot kabut"
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Sasaran / Tujuan</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.target}
                placeholder="Contoh: Wereng, Pengisian bulir"
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>

            {form.type === 'penyemprotan' && (
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#17211C]">Biaya (Rp)</span>
                <input
                  type="number"
                  min={0}
                  max={1000000000}
                  step="any"
                  value={form.costIdr}
                  onChange={(e) => setForm({ ...form, costIdr: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] tabular-nums min-h-[42px]"
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#17211C]">Kondisi Cuaca</span>
              <input
                type="text"
                maxLength={FIELD_LIMITS.weather}
                placeholder="Pagi cerah, berawan, gerimis..."
                value={form.weather}
                onChange={(e) => setForm({ ...form, weather: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#DDE3DB] rounded-lg bg-white text-[#17211C] min-h-[42px]"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#17211C]">Catatan Hasil / Evaluasi Aplikasi</span>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.activityNotes}
              placeholder="Contoh: Dosis per tangki 16 L, kondisi air sawah macak-macak, jumlah tenaga kerja."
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
              {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Kegiatan'}
            </button>
          </div>
        </form>
      </ModalForm>
    </div>
  );
}

import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { ArrowRight, Plus, Sprout } from 'lucide-react';
import {
  ACTIVITY_TYPE_LABEL,
  DISEASE_SEVERITY_LABEL,
  PLOT_STATUS_LABEL,
  TREATMENT_OUTCOME_LABEL,
  type Activity,
  type AppTab,
  type Disease,
  type Harvest,
  type Plot,
} from '../types/farming';
import {
  calcHst,
  calcProductivityTonHa,
  formatArea,
  formatCurrencyIdr,
  formatDateId,
  formatNumberId,
  getGrowthStage,
} from '../lib/validation';

const PLANTING_IMG = '/src/assets/images/rice_planting_hands_1798643132898.jpg';

interface OverviewPageProps {
  plots: Plot[];
  activities: Activity[];
  diseases: Disease[];
  harvests: Harvest[];
  onNavigate: (tab: AppTab) => void;
  onAddPlot: () => void;
  onAddActivity: () => void;
  onLoadSample: () => Promise<void>;
  seeding: boolean;
}

export function OverviewPage({
  plots,
  activities,
  diseases,
  harvests,
  onNavigate,
  onAddPlot,
  onAddActivity,
  onLoadSample,
  seeding,
}: OverviewPageProps) {
  const [imgError, setImgError] = useState(false);

  if (plots.length === 0) {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-[#DDE3DB] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#1B5E3F]">Mulai musim tanam</p>
              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#17211C] leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Belum ada petak sawah tercatat
              </h2>
              <p className="text-sm text-[#4B5951] leading-relaxed">
                Tambahkan petak sawah pertama Anda lengkap dengan tanggal tanam dan varietas padi. Setelah itu, aplikasi akan otomatis menghitung umur tanaman (HST) untuk setiap pemupukan, penyemprotan obat, kendala penyakit, hingga panen.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onAddPlot}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] transition-colors whitespace-nowrap min-h-[42px]"
              >
                <Plus className="w-4 h-4" />
                Tambah Petak Pertama
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#17211C] bg-[#EEF1EC] rounded-lg hover:bg-[#E2E7E1] disabled:opacity-60 transition-colors whitespace-nowrap min-h-[42px]"
              >
                {seeding ? 'Memuat contoh...' : 'Muat Contoh Data Musim Tanam'}
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[220px] bg-[#E8F2EC] relative overflow-hidden">
            {!imgError ? (
              <img
                src={PLANTING_IMG}
                alt="Barisan bibit padi muda yang baru ditanam di sawah"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[#1B5E3F] p-8">
                <Sprout className="w-12 h-12" />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const activePlots = plots.filter((p) => p.status !== 'selesai');
  const totalActiveAreaM2 = activePlots.reduce((sum, p) => sum + p.areaM2, 0);
  const totalActivityCost = activities.reduce((sum, a) => sum + (a.costIdr || 0), 0);
  const openDiseases = diseases.filter(
    (d) => d.treatmentOutcome === 'belum_ditangani' || d.treatmentOutcome === 'tidak_efektif' || d.treatmentOutcome === 'membaik'
  );
  const severeOpenCount = openDiseases.filter((d) => d.severity === 'berat').length;
  const totalHarvestGkpKg = harvests.reduce((sum, h) => sum + h.yieldGkpKg, 0);
  const totalRevenueIdr = harvests.reduce((sum, h) => sum + h.totalRevenueIdr, 0);

  // Cost breakdown by activity type for chart
  const costByType = [
    {
      name: 'Penanaman',
      biaya: activities
        .filter((a) => a.type === 'penanaman')
        .reduce((s, a) => s + a.costIdr, 0),
    },
    {
      name: 'Pemupukan',
      biaya: activities
        .filter((a) => a.type === 'pemupukan')
        .reduce((s, a) => s + a.costIdr, 0),
    },
    {
      name: 'Penyemprotan',
      biaya: activities
        .filter((a) => a.type === 'penyemprotan')
        .reduce((s, a) => s + a.costIdr, 0),
    },
    {
      name: 'Perawatan',
      biaya: activities
        .filter((a) => a.type === 'perawatan')
        .reduce((s, a) => s + a.costIdr, 0),
    },
  ];

  const hasChartCost = costByType.some((d) => d.biaya > 0);
  const recentActivities = activities.slice(0, 5);
  const priorityDiseases = openDiseases.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* KPI Row — flat single elevation with clean hairline dividers */}
      <section aria-label="Ringkasan angka utama" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#DDE3DB] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#6C7B72]">Luas Lahan Aktif</p>
          <p className="text-2xl font-bold text-[#17211C] tabular-nums mt-1.5">
            {formatNumberId(totalActiveAreaM2 / 10000, 2)} ha
          </p>
          <p className="text-xs text-[#6C7B72] mt-1 tabular-nums">
            {activePlots.length} petak · {formatNumberId(totalActiveAreaM2, 0)} m²
          </p>
        </div>

        <div className="bg-white border border-[#DDE3DB] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#6C7B72]">Biaya Sarana & Kerja</p>
          <p className="text-xl sm:text-2xl font-bold text-[#17211C] tabular-nums mt-1.5 truncate">
            {formatCurrencyIdr(totalActivityCost)}
          </p>
          <p className="text-xs text-[#6C7B72] mt-1 tabular-nums">
            {activities.length} catatan kegiatan
          </p>
        </div>

        <div className="bg-white border border-[#DDE3DB] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#6C7B72]">Kendala Dipantau</p>
          <p
            className={`text-2xl font-bold tabular-nums mt-1.5 ${
              severeOpenCount > 0 ? 'text-[#B91C1C]' : openDiseases.length > 0 ? 'text-[#A16207]' : 'text-[#1B5E3F]'
            }`}
          >
            {openDiseases.length} kasus
          </p>
          <p className="text-xs text-[#6C7B72] mt-1 tabular-nums">
            {severeOpenCount > 0
              ? `${severeOpenCount} tingkat berat`
              : openDiseases.length > 0
              ? 'Dalam penanganan'
              : 'Lahan terpantau aman'}
          </p>
        </div>

        <div className="bg-white border border-[#DDE3DB] rounded-xl p-4 sm:p-5">
          <p className="text-xs font-medium text-[#6C7B72]">Total Panen (GKP)</p>
          <p className="text-2xl font-bold text-[#17211C] tabular-nums mt-1.5">
            {formatNumberId(totalHarvestGkpKg, 0)} kg
          </p>
          <p className="text-xs text-[#6C7B72] mt-1 tabular-nums truncate">
            {harvests.length > 0
              ? formatCurrencyIdr(totalRevenueIdr)
              : 'Belum ada catatan panen'}
          </p>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Plots & Growth Stage */}
        <section className="lg:col-span-7 bg-white border border-[#DDE3DB] rounded-xl">
          <div className="px-5 py-4 border-b border-[#DDE3DB] flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-[#17211C]">Perkembangan Petak Sawah</h2>
            <button
              type="button"
              onClick={() => onNavigate('petak')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B5E3F] hover:text-[#144A31] whitespace-nowrap"
            >
              Lihat semua
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-[#EEF1EC]">
            {plots.slice(0, 5).map((plot) => {
              const hst = calcHst(plot.plantingDate);
              const stage = getGrowthStage(hst, plot.status);
              const pct = plot.status === 'selesai' ? 100 : Math.min(100, Math.max(4, Math.round((hst / 112) * 100)));
              const plotHarvest = harvests.find((h) => h.plotId === plot.id);
              const tonHa = plotHarvest
                ? calcProductivityTonHa(plotHarvest.yieldGkpKg, plot.areaM2)
                : null;

              return (
                <div key={plot.id} className="px-5 py-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#17211C] truncate">{plot.name}</p>
                      <p className="text-xs text-[#6C7B72] mt-0.5 tabular-nums">
                        {plot.variety} · {formatArea(plot.areaM2)} · {PLOT_STATUS_LABEL[plot.status]}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-mono font-semibold text-[#17211C] tabular-nums">
                        HST {hst >= 0 ? hst : 0}
                      </p>
                      <p className="text-[11px] text-[#6C7B72]">{stage}</p>
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-[#EEF1EC] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        plot.status === 'selesai'
                          ? 'bg-[#6C7B72]'
                          : plot.status === 'panen'
                          ? 'bg-[#A16207]'
                          : 'bg-[#1B5E3F]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#6C7B72] tabular-nums">
                    <span>Tanam {formatDateId(plot.plantingDate)}</span>
                    <span>
                      {tonHa !== null
                        ? `Hasil ${formatNumberId(tonHa, 2)} ton/ha GKP`
                        : plot.targetHarvestDate
                        ? `Target panen ${formatDateId(plot.targetHarvestDate)}`
                        : plot.seasonLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Cost Distribution Chart */}
        <section className="lg:col-span-5 bg-white border border-[#DDE3DB] rounded-xl">
          <div className="px-5 py-4 border-b border-[#DDE3DB]">
            <h2 className="text-sm font-semibold text-[#17211C]">Sebaran Biaya per Kegiatan</h2>
            <p className="text-xs text-[#6C7B72] mt-0.5">
              Akumulasi seluruh biaya tanam, pupuk, obat, dan perawatan
            </p>
          </div>
          <div className="p-5">
            {hasChartCost ? (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={costByType} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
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
                      tickFormatter={(v) =>
                        v >= 1000000 ? `${(v / 1000000).toFixed(1)}jt` : v >= 1000 ? `${Math.round(v / 1000)}rb` : String(v)
                      }
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrencyIdr(Number(val)), 'Biaya']}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #DDE3DB',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="biaya" fill="#1B5E3F" radius={[4, 4, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-56 flex flex-col items-center justify-center text-center gap-3">
                <p className="text-xs text-[#6C7B72] max-w-[220px]">
                  Catat biaya pupuk, obat, atau upah tanam untuk melihat sebaran pengeluaran Anda.
                </p>
                <button
                  type="button"
                  onClick={onAddActivity}
                  className="text-xs font-medium text-[#1B5E3F] hover:text-[#144A31]"
                >
                  + Catat kegiatan pertama
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Bottom 2-column row: Recent Activities & Active Disease Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-[#DDE3DB] rounded-xl">
          <div className="px-5 py-4 border-b border-[#DDE3DB] flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-[#17211C]">Kegiatan Terbaru</h2>
            <button
              type="button"
              onClick={() => onNavigate('kegiatan')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B5E3F] hover:text-[#144A31] whitespace-nowrap"
            >
              Semua log
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentActivities.length === 0 ? (
            <div className="p-6 text-center space-y-2">
              <p className="text-sm text-[#4B5951]">Belum ada catatan kegiatan.</p>
              <button
                type="button"
                onClick={onAddActivity}
                className="text-xs font-medium text-[#1B5E3F] hover:underline"
              >
                Catat pemupukan atau penyemprotan
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#EEF1EC]">
              {recentActivities.map((act) => (
                <div key={act.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#17211C] truncate">{act.title}</p>
                    <p className="text-xs text-[#6C7B72] mt-0.5 truncate tabular-nums">
                      {ACTIVITY_TYPE_LABEL[act.type]} · {act.plotName} · HST {act.hst}
                      {act.productName ? ` · ${act.productName}` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-xs font-medium text-[#17211C]">
                      {act.costIdr > 0 ? formatCurrencyIdr(act.costIdr) : '—'}
                    </p>
                    <p className="text-[11px] text-[#6C7B72]">{formatDateId(act.date)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-[#DDE3DB] rounded-xl">
          <div className="px-5 py-4 border-b border-[#DDE3DB] flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-[#17211C]">Kendala Hama & Penyakit</h2>
            <button
              type="button"
              onClick={() => onNavigate('penyakit')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B5E3F] hover:text-[#144A31] whitespace-nowrap"
            >
              Kelola
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {priorityDiseases.length === 0 ? (
            <div className="p-6 text-center">
              <p className="text-sm text-[#4B5951]">Tidak ada kendala aktif yang belum tuntas.</p>
              <p className="text-xs text-[#6C7B72] mt-1">
                Catat segera bila ditemukan gejala hama, jamur, atau kresek di sawah.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EEF1EC]">
              {priorityDiseases.map((dis) => (
                <div key={dis.id} className="px-5 py-3.5 space-y-1">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-medium text-[#17211C]">{dis.name}</p>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        dis.severity === 'berat'
                          ? 'text-[#B91C1C]'
                          : dis.severity === 'sedang'
                          ? 'text-[#A16207]'
                          : 'text-[#4B5951]'
                      }`}
                    >
                      {DISEASE_SEVERITY_LABEL[dis.severity]}
                    </span>
                  </div>
                  <p className="text-xs text-[#6C7B72] tabular-nums">
                    {dis.plotName} · HST {dis.hst} · {TREATMENT_OUTCOME_LABEL[dis.treatmentOutcome]}
                  </p>
                  {dis.medicineUsed && (
                    <p className="text-xs text-[#4B5951] truncate">
                      Penanganan: {dis.medicineUsed}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

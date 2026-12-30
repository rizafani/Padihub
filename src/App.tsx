import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import {
  advancePlotStatus,
  createActivity,
  createDisease,
  createHarvest,
  createPlot,
  deleteActivity,
  deleteDisease,
  deleteHarvest,
  deletePlotAndChildren,
  exportRecordsCsv,
  fetchAllFarmData,
  quickUpdateDiseaseOutcome,
  seedSampleFarmData,
  updateActivity,
  updateDisease,
  updateHarvest,
  updatePlotDetails,
} from './lib/localStore';
import type {
  ActivityInput,
  DiseaseInput,
  HarvestInput,
  PlotInput,
} from './lib/validation';
import type {
  Activity,
  AppTab,
  Disease,
  Harvest,
  Plot,
  PlotStatus,
  TreatmentOutcome,
} from './types/farming';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { OverviewPage } from './components/OverviewPage';
import { PlotsPage } from './components/PlotsPage';
import { ActivitiesPage } from './components/ActivitiesPage';
import { DiseasesPage } from './components/DiseasesPage';
import { HarvestsPage } from './components/HarvestsPage';

interface ToastState {
  type: 'success' | 'error';
  message: string;
}

function FarmApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('ringkasan');
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [plots, setPlots] = useState<Plot[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [diseases, setDiseases] = useState<Disease[]>([]);
  const [harvests, setHarvests] = useState<Harvest[]>([]);

  const [plotModalOpen, setPlotModalOpen] = useState(false);
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [diseaseModalOpen, setDiseaseModalOpen] = useState(false);
  const [harvestModalOpen, setHarvestModalOpen] = useState(false);

  const showToast = useCallback((type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const refreshData = useCallback(() => {
    const data = fetchAllFarmData();
    setPlots(data.plots);
    setActivities(data.activities);
    setDiseases(data.diseases);
    setHarvests(data.harvests);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const handlePrimaryAction = () => {
    if (activeTab === 'petak') {
      setPlotModalOpen(true);
    } else if (activeTab === 'kegiatan') {
      if (plots.length === 0) {
        setActiveTab('petak');
        setPlotModalOpen(true);
        showToast('error', 'Tambahkan petak sawah terlebih dahulu sebelum mencatat kegiatan.');
        return;
      }
      setActivityModalOpen(true);
    } else if (activeTab === 'penyakit') {
      if (plots.length === 0) {
        setActiveTab('petak');
        setPlotModalOpen(true);
        showToast('error', 'Tambahkan petak sawah terlebih dahulu sebelum mencatat kendala.');
        return;
      }
      setDiseaseModalOpen(true);
    } else if (activeTab === 'panen') {
      if (plots.length === 0) {
        setActiveTab('petak');
        setPlotModalOpen(true);
        showToast('error', 'Tambahkan petak sawah terlebih dahulu sebelum mencatat panen.');
        return;
      }
      setHarvestModalOpen(true);
    } else {
      if (plots.length === 0) {
        setActiveTab('petak');
        setPlotModalOpen(true);
      } else {
        setActiveTab('kegiatan');
        setActivityModalOpen(true);
      }
    }
  };

  const primaryActionLabel =
    activeTab === 'petak'
      ? 'Tambah Petak'
      : activeTab === 'penyakit'
      ? 'Catat Kendala'
      : activeTab === 'panen'
      ? 'Catat Panen'
      : plots.length === 0
      ? 'Tambah Petak'
      : 'Catat Kegiatan';

  const handleSavePlot = async (id: string | null, input: PlotInput) => {
    if (id) {
      updatePlotDetails(id, input);
      showToast('success', 'Data petak sawah berhasil diperbarui.');
    } else {
      createPlot(input);
      showToast('success', 'Petak sawah baru berhasil ditambahkan.');
    }
    refreshData();
  };

  const handleAdvanceStatus = async (id: string, status: PlotStatus) => {
    try {
      advancePlotStatus(id, status);
      showToast(
        'success',
        status === 'panen'
          ? 'Petak ditandai masuk masa panen.'
          : 'Musim tanam selesai dan diarsipkan.'
      );
      refreshData();
    } catch {
      showToast('error', 'Tidak dapat memperbarui status petak.');
    }
  };

  const handleDeletePlot = async (id: string) => {
    try {
      deletePlotAndChildren(id);
      showToast('success', 'Petak sawah dan seluruh catatannya berhasil dihapus.');
      refreshData();
    } catch {
      showToast('error', 'Gagal menghapus petak sawah.');
    }
  };

  const handleSaveActivity = async (id: string | null, input: ActivityInput) => {
    if (id) {
      updateActivity(id, input);
      showToast('success', 'Catatan kegiatan berhasil diperbarui.');
    } else {
      createActivity(input);
      showToast('success', 'Catatan kegiatan berhasil disimpan.');
    }
    refreshData();
  };

  const handleDeleteActivity = async (id: string) => {
    try {
      deleteActivity(id);
      showToast('success', 'Catatan kegiatan dihapus.');
      refreshData();
    } catch {
      showToast('error', 'Gagal menghapus catatan kegiatan.');
    }
  };

  const handleSaveDisease = async (id: string | null, input: DiseaseInput) => {
    if (id) {
      updateDisease(id, input);
      showToast('success', 'Laporan kendala berhasil diperbarui.');
    } else {
      createDisease(input);
      showToast('success', 'Laporan hama/penyakit berhasil disimpan.');
    }
    refreshData();
  };

  const handleQuickOutcome = async (
    id: string,
    outcome: TreatmentOutcome,
    resolvedDate: string
  ) => {
    try {
      quickUpdateDiseaseOutcome(id, outcome, resolvedDate);
      showToast('success', 'Status penanganan berhasil diperbarui.');
      refreshData();
    } catch {
      showToast('error', 'Gagal memperbarui status penanganan.');
    }
  };

  const handleDeleteDisease = async (id: string) => {
    try {
      deleteDisease(id);
      showToast('success', 'Laporan kendala dihapus.');
      refreshData();
    } catch {
      showToast('error', 'Gagal menghapus laporan kendala.');
    }
  };

  const handleSaveHarvest = async (id: string | null, input: HarvestInput) => {
    if (id) {
      updateHarvest(id, input);
      showToast('success', 'Catatan hasil panen berhasil diperbarui.');
    } else {
      createHarvest(input);
      showToast('success', 'Hasil panen berhasil dicatat.');
    }
    refreshData();
  };

  const handleDeleteHarvest = async (id: string) => {
    try {
      deleteHarvest(id);
      showToast('success', 'Catatan hasil panen dihapus.');
      refreshData();
    } catch {
      showToast('error', 'Gagal menghapus catatan panen.');
    }
  };

  const handleLoadSample = async () => {
    setSeeding(true);
    try {
      seedSampleFarmData();
      showToast('success', 'Contoh data musim tanam berhasil dimuat.');
      refreshData();
    } catch {
      showToast('error', 'Gagal memuat contoh data.');
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = () => {
    exportRecordsCsv(plots, activities, diseases, harvests);
    showToast('success', 'Laporan CSV sedang diunduh.');
  };

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onPrimaryAction={handlePrimaryAction}
      primaryActionLabel={primaryActionLabel}
      onExportCsv={handleExportCsv}
      hasData={plots.length > 0}
    >
      {toast && (
        <div
          role="status"
          className={`mb-4 flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-xs font-medium ${
            toast.type === 'success'
              ? 'bg-[#E8F2EC] border-[#C5DFD0] text-[#144A31]'
              : 'bg-[#FDECEC] border-[#F6CCCC] text-[#991B1B]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup pemberitahuan"
            className="p-0.5 hover:opacity-70 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {activeTab === 'ringkasan' && (
        <OverviewPage
          plots={plots}
          activities={activities}
          diseases={diseases}
          harvests={harvests}
          onNavigate={setActiveTab}
          onAddPlot={() => {
            setActiveTab('petak');
            setPlotModalOpen(true);
          }}
          onAddActivity={() => {
            setActiveTab('kegiatan');
            setActivityModalOpen(true);
          }}
          onLoadSample={handleLoadSample}
          seeding={seeding}
        />
      )}

      {activeTab === 'petak' && (
        <PlotsPage
          plots={plots}
          activities={activities}
          diseases={diseases}
          harvests={harvests}
          modalOpen={plotModalOpen}
          onOpenCreate={() => setPlotModalOpen(true)}
          onCloseModal={() => setPlotModalOpen(false)}
          onSavePlot={handleSavePlot}
          onAdvanceStatus={handleAdvanceStatus}
          onDeletePlot={handleDeletePlot}
        />
      )}

      {activeTab === 'kegiatan' && (
        <ActivitiesPage
          plots={plots}
          activities={activities}
          modalOpen={activityModalOpen}
          onOpenCreate={() => setActivityModalOpen(true)}
          onCloseModal={() => setActivityModalOpen(false)}
          onSaveActivity={handleSaveActivity}
          onDeleteActivity={handleDeleteActivity}
          onNeedPlotFirst={() => {
            setActiveTab('petak');
            setPlotModalOpen(true);
            showToast('error', 'Tambahkan petak sawah terlebih dahulu.');
          }}
        />
      )}

      {activeTab === 'penyakit' && (
        <DiseasesPage
          plots={plots}
          diseases={diseases}
          modalOpen={diseaseModalOpen}
          onOpenCreate={() => setDiseaseModalOpen(true)}
          onCloseModal={() => setDiseaseModalOpen(false)}
          onSaveDisease={handleSaveDisease}
          onQuickOutcome={handleQuickOutcome}
          onDeleteDisease={handleDeleteDisease}
          onNeedPlotFirst={() => {
            setActiveTab('petak');
            setPlotModalOpen(true);
            showToast('error', 'Tambahkan petak sawah terlebih dahulu.');
          }}
        />
      )}

      {activeTab === 'panen' && (
        <HarvestsPage
          plots={plots}
          activities={activities}
          harvests={harvests}
          modalOpen={harvestModalOpen}
          onOpenCreate={() => setHarvestModalOpen(true)}
          onCloseModal={() => setHarvestModalOpen(false)}
          onSaveHarvest={handleSaveHarvest}
          onDeleteHarvest={handleDeleteHarvest}
          onExportCsv={handleExportCsv}
          onNeedPlotFirst={() => {
            setActiveTab('petak');
            setPlotModalOpen(true);
            showToast('error', 'Tambahkan petak sawah terlebih dahulu.');
          }}
        />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <FarmApp />
    </ErrorBoundary>
  );
}

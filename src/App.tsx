import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { auth } from './lib/firebase';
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
} from './lib/firestoreService';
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
import { AuthGate } from './components/AuthGate';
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
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('ringkasan');
  const [loadingData, setLoadingData] = useState(false);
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

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const refreshData = useCallback(
    async (uid: string) => {
      setLoadingData(true);
      try {
        const data = await fetchAllFarmData(uid);
        setPlots(data.plots);
        setActivities(data.activities);
        setDiseases(data.diseases);
        setHarvests(data.harvests);
      } catch (err) {
        let msg = 'Gagal memuat catatan dari server.';
        if (err instanceof Error) {
          try {
            const parsed = JSON.parse(err.message);
            if (parsed.error && parsed.error.toLowerCase().includes('quota exceeded')) {
              msg = 'Kuota harian basis data tercapai. Silakan coba kembali besok.';
            }
          } catch {
            // keep default message
          }
        }
        showToast('error', msg);
      } finally {
        setLoadingData(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setPlots([]);
      setActivities([]);
      setDiseases([]);
      setHarvests([]);
      return;
    }
    void refreshData(user.uid);
  }, [authReady, user, refreshData]);

  const handleSignOut = async () => {
    await signOut(auth);
  };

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
      // ringkasan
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

  const uid = user?.uid || '';

  const handleSavePlot = async (id: string | null, input: PlotInput) => {
    if (!uid) return;
    if (id) {
      await updatePlotDetails(id, input);
      showToast('success', 'Data petak sawah berhasil diperbarui.');
    } else {
      await createPlot(uid, input);
      showToast('success', 'Petak sawah baru berhasil ditambahkan.');
    }
    await refreshData(uid);
  };

  const handleAdvanceStatus = async (id: string, status: PlotStatus) => {
    if (!uid) return;
    try {
      await advancePlotStatus(id, status);
      showToast(
        'success',
        status === 'panen'
          ? 'Petak ditandai masuk masa panen.'
          : 'Musim tanam selesai dan diarsipkan.'
      );
      await refreshData(uid);
    } catch {
      showToast('error', 'Tidak dapat memperbarui status petak.');
    }
  };

  const handleDeletePlot = async (id: string) => {
    if (!uid) return;
    try {
      await deletePlotAndChildren(uid, id, activities, diseases, harvests);
      showToast('success', 'Petak sawah dan seluruh catatannya berhasil dihapus.');
      await refreshData(uid);
    } catch {
      showToast('error', 'Gagal menghapus petak sawah.');
    }
  };

  const handleSaveActivity = async (id: string | null, input: ActivityInput) => {
    if (!uid) return;
    if (id) {
      await updateActivity(id, input);
      showToast('success', 'Catatan kegiatan berhasil diperbarui.');
    } else {
      await createActivity(uid, input);
      showToast('success', 'Catatan kegiatan berhasil disimpan.');
    }
    await refreshData(uid);
  };

  const handleDeleteActivity = async (id: string) => {
    if (!uid) return;
    try {
      await deleteActivity(id);
      showToast('success', 'Catatan kegiatan dihapus.');
      await refreshData(uid);
    } catch {
      showToast('error', 'Gagal menghapus catatan kegiatan.');
    }
  };

  const handleSaveDisease = async (id: string | null, input: DiseaseInput) => {
    if (!uid) return;
    if (id) {
      await updateDisease(id, input);
      showToast('success', 'Laporan kendala berhasil diperbarui.');
    } else {
      await createDisease(uid, input);
      showToast('success', 'Laporan hama/penyakit berhasil disimpan.');
    }
    await refreshData(uid);
  };

  const handleQuickOutcome = async (
    id: string,
    outcome: TreatmentOutcome,
    resolvedDate: string
  ) => {
    if (!uid) return;
    try {
      await quickUpdateDiseaseOutcome(id, outcome, resolvedDate);
      showToast('success', 'Status penanganan berhasil diperbarui.');
      await refreshData(uid);
    } catch {
      showToast('error', 'Gagal memperbarui status penanganan.');
    }
  };

  const handleDeleteDisease = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDisease(id);
      showToast('success', 'Laporan kendala dihapus.');
      await refreshData(uid);
    } catch {
      showToast('error', 'Gagal menghapus laporan kendala.');
    }
  };

  const handleSaveHarvest = async (id: string | null, input: HarvestInput) => {
    if (!uid) return;
    if (id) {
      await updateHarvest(id, input);
      showToast('success', 'Catatan hasil panen berhasil diperbarui.');
    } else {
      await createHarvest(uid, input);
      showToast('success', 'Hasil panen berhasil dicatat.');
    }
    await refreshData(uid);
  };

  const handleDeleteHarvest = async (id: string) => {
    if (!uid) return;
    try {
      await deleteHarvest(id);
      showToast('success', 'Catatan hasil panen dihapus.');
      await refreshData(uid);
    } catch {
      showToast('error', 'Gagal menghapus catatan panen.');
    }
  };

  const handleLoadSample = async () => {
    if (!uid) return;
    setSeeding(true);
    try {
      await seedSampleFarmData(uid);
      showToast('success', 'Contoh data musim tanam berhasil dimuat.');
      await refreshData(uid);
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

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F4] flex items-center justify-center p-6">
        <p className="text-sm text-[#4B5951]">Memuat aplikasi...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      user={user}
      onSignOut={handleSignOut}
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

      {loadingData ? (
        <div className="space-y-4" aria-busy="true" aria-label="Memuat data sawah">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 bg-white border border-[#DDE3DB] rounded-xl animate-pulse"
              />
            ))}
          </div>
          <div className="h-64 bg-white border border-[#DDE3DB] rounded-xl animate-pulse" />
        </div>
      ) : (
        <>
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
        </>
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

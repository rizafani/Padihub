import React from 'react';
import {
  LayoutGrid,
  Map as MapIcon,
  ClipboardList,
  Bug,
  Wheat,
  Plus,
  LogOut,
  Download,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppTab } from '../types/farming';

interface LayoutProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  user: User;
  onSignOut: () => void;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
  onExportCsv: () => void;
  hasData: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppTab; label: string; shortLabel: string; icon: typeof LayoutGrid }[] = [
  { id: 'ringkasan', label: 'Ringkasan', shortLabel: 'Ringkas', icon: LayoutGrid },
  { id: 'petak', label: 'Petak Sawah', shortLabel: 'Petak', icon: MapIcon },
  { id: 'kegiatan', label: 'Kegiatan & Obat', shortLabel: 'Kegiatan', icon: ClipboardList },
  { id: 'penyakit', label: 'Kendala Penyakit', shortLabel: 'Penyakit', icon: Bug },
  { id: 'panen', label: 'Hasil Panen', shortLabel: 'Panen', icon: Wheat },
];

const TAB_TITLES: Record<AppTab, string> = {
  ringkasan: 'Ringkasan Pertanian',
  petak: 'Petak Sawah & Penanaman',
  kegiatan: 'Kegiatan, Pemupukan & Obat',
  penyakit: 'Kendala Hama & Penyakit',
  panen: 'Hasil Panen & Evaluasi',
};

export function Layout({
  activeTab,
  onSelectTab,
  user,
  onSignOut,
  onPrimaryAction,
  primaryActionLabel,
  onExportCsv,
  hasData,
  children,
}: LayoutProps) {
  return (
    <div className="min-h-screen bg-[#F6F7F4] text-[#17211C] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 bg-white border-r border-[#DDE3DB] z-20">
        <div className="h-16 px-5 flex items-center border-b border-[#DDE3DB] shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('ringkasan')}
            className="text-lg font-bold tracking-tight text-[#17211C] whitespace-nowrap shrink-0"
          >
            PadiNote
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Menu utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap min-h-[40px] ${
                  active
                    ? 'bg-[#E8F2EC] text-[#1B5E3F] font-semibold'
                    : 'text-[#4B5951] hover:bg-[#F6F7F4] hover:text-[#17211C] font-medium'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#DDE3DB] space-y-2 shrink-0">
          {hasData && (
            <button
              type="button"
              onClick={onExportCsv}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#4B5951] hover:text-[#17211C] hover:bg-[#F6F7F4] rounded-lg transition-colors whitespace-nowrap min-h-[40px]"
            >
              <Download className="w-4 h-4 shrink-0" />
              Unduh Laporan CSV
            </button>
          )}
          <div className="px-3 py-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#17211C] truncate">
                {user.displayName || 'Petani'}
              </p>
              <p className="text-[11px] text-[#6C7B72] truncate">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              title="Keluar akun"
              aria-label="Keluar akun"
              className="p-2 text-[#4B5951] hover:text-[#B91C1C] hover:bg-[#FDECEC] rounded-lg transition-colors shrink-0 min-w-[36px] min-h-[36px] flex items-center justify-center"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-60 min-w-0">
        {/* Top Bar Contract: Context title left, single primary action right */}
        <header className="sticky top-0 z-10 h-14 lg:h-16 bg-white/95 backdrop-blur-sm border-b border-[#DDE3DB] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden text-base font-bold tracking-tight text-[#17211C] whitespace-nowrap shrink-0">
              PadiNote
            </span>
            <span className="hidden lg:inline text-sm font-medium text-[#6C7B72] whitespace-nowrap shrink-0">
              Catatan Padi
            </span>
            <span className="hidden lg:inline text-[#C5CEC2]" aria-hidden="true">
              /
            </span>
            <h1 className="hidden sm:block text-sm lg:text-base font-semibold text-[#17211C] truncate">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{primaryActionLabel}</span>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Keluar akun"
              className="lg:hidden p-2 text-[#4B5951] hover:text-[#B91C1C] hover:bg-[#FDECEC] rounded-lg transition-colors shrink-0 min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (56px height, well under 15% cap) */}
      <nav
        aria-label="Navigasi bawah"
        className="lg:hidden fixed inset-x-0 bottom-0 z-20 h-14 bg-white border-t border-[#DDE3DB] grid grid-cols-5"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors min-h-[44px] ${
                active ? 'text-[#1B5E3F] font-semibold' : 'text-[#6C7B72] font-medium'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

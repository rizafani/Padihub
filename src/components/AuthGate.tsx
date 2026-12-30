import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { Sprout, AlertCircle } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

const HERO_IMG = '/src/assets/images/paddy_field_morning_1798643131158.jpg';

export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (message.includes('popup-closed-by-user')) {
        setError('Proses masuk dibatalkan. Silakan coba lagi.');
      } else if (message.includes('popup-blocked')) {
        setError('Jendela masuk diblokir oleh peramban. Izinkan pop-up lalu ulangi.');
      } else {
        setError('Tidak dapat masuk saat ini. Periksa koneksi internet dan coba kembali.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F4] flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-8">
        <span className="text-lg font-bold tracking-tight text-[#17211C] whitespace-nowrap shrink-0">
          PadiNote
        </span>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
        >
          {loading ? 'Memproses...' : 'Masuk'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 pb-12 pt-4 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:py-6 gap-8">
            <div className="space-y-5">
              <p className="text-xs font-medium text-[#1B5E3F] tracking-wide">
                Buku catatan pertanian padi
              </p>
              <h1
                className="text-3xl sm:text-4xl font-bold tracking-tight text-[#17211C] leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                Catat setiap musim tanam, dari tandur hingga panen.
              </h1>
              <p className="text-[15px] text-[#4B5951] leading-relaxed max-w-md">
                Simpan riwayat petak sawah, dosis pupuk, penyemprotan obat dan bahan aktif, kendala hama penyakit, serta evaluasi hasil panen gabah dalam satu tempat yang rapi dan tersimpan aman.
              </p>

              <div className="pt-2 space-y-3">
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={loading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#1B5E3F] rounded-lg hover:bg-[#144A31] disabled:opacity-60 transition-colors whitespace-nowrap min-h-[44px]"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#fff"
                      d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.6Z"
                    />
                    <path
                      fill="#fff"
                      fillOpacity=".85"
                      d="M12 22c2.8 0 5.1-.9 6.8-2.5l-3.3-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.8v2.7A10 10 0 0 0 12 22Z"
                    />
                    <path
                      fill="#fff"
                      fillOpacity=".75"
                      d="M6.2 13.6a6 6 0 0 1 0-3.2V7.7H2.8a10 10 0 0 0 0 8.6l3.4-2.7Z"
                    />
                    <path
                      fill="#fff"
                      fillOpacity=".9"
                      d="M12 6.1c1.5 0 2.9.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.8 7.7l3.4 2.7C7 7.9 9.3 6.1 12 6.1Z"
                    />
                  </svg>
                  {loading ? 'Menghubungkan akun...' : 'Masuk dengan Google'}
                </button>

                {error && (
                  <div className="flex items-start gap-2 text-xs text-[#B91C1C] pt-1">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-[#DDE3DB]">
              <div>
                <p className="text-sm font-semibold text-[#17211C]">Hitung HST</p>
                <p className="text-xs text-[#6C7B72] mt-1">Otomatis dari tanggal tanam</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#17211C]">Dosis & Obat</p>
                <p className="text-xs text-[#6C7B72] mt-1">Pupuk, pestisida & biaya</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#17211C]">Hasil GKP</p>
                <p className="text-xs text-[#6C7B72] mt-1">Ton/ha & laba bersih</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[280px] sm:min-h-[380px] lg:min-h-[480px] rounded-xl overflow-hidden border border-[#DDE3DB] bg-[#E8F2EC] relative">
            {!imgError ? (
              <img
                src={HERO_IMG}
                alt="Hamparan sawah terasering hijau padi di pagi hari"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-[#1B5E3F] gap-3 bg-gradient-to-br from-[#E8F2EC] to-[#D6E6DC]">
                <Sprout className="w-12 h-12" />
                <p className="text-sm font-medium text-center">
                  Catatan terpadu musim tanam padi
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-6">
              <p className="text-sm font-medium text-white">
                Pantau siklus vegetatif hingga panen berdasarkan usia tanaman (HST)
              </p>
              <p className="text-xs text-white/80 mt-1">
                Data pribadi terisolasi per akun · Bisa diekspor ke CSV kapan saja
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

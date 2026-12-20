import { CheckSquare, Square, ArrowRight } from 'lucide-react';
import { RENTAL_DATABASE } from '../data/rentalDataset';
import { ASSIGNMENT_CHECKLIST, REPO_GAPS_FIXED } from '../data/reportContent';
import type { ChapterId } from '../types/database';

interface OverviewChapterProps {
  checkedIds: string[];
  onToggleCheck: (id: string) => void;
  onNavigate: (chapter: ChapterId) => void;
}

export function OverviewChapter({
  checkedIds,
  onToggleCheck,
  onNavigate,
}: OverviewChapterProps) {
  const doneCount = checkedIds.length;
  const totalCount = ASSIGNMENT_CHECKLIST.length;

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <p className="text-xs font-medium text-slate-500">
          Bab 1 · Sektor Industri: Tourism · Repositori: Mumeg/RentalHub
        </p>
        <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 max-w-3xl [text-wrap:balance]">
          Perancangan Basis Data Relasional untuk RentalHub
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600 max-w-3xl">
          Seluruh komponen tugas yang sebelumnya belum tersedia di repositori
          RentalHub telah dilengkapi secara terpadu—mulai dari dataset mentah
          (UNF), analisis anomali dan ketergantungan fungsional, normalisasi
          bertahap hingga 3NF/BCNF, diagram ERD Crow&apos;s Foot, skrip SQL
          PostgreSQL yang tersinkronisasi dengan Drizzle ORM, justifikasi
          arsitektur database, hingga draf laporan Bab 1–7.
        </p>

        <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-slate-500">Tabel Ternormalisasi</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              11
            </p>
            <p className="mt-0.5 text-xs text-slate-500">3NF &amp; BCNF</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Cabang &amp; Armada</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {RENTAL_DATABASE.branches.length} / {RENTAL_DATABASE.vehicles.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">4 kota wisata utama</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Transaksi Sampel</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              {RENTAL_DATABASE.rentals.length}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {RENTAL_DATABASE.payments.length} pembayaran · {RENTAL_DATABASE.inspections.length} inspeksi
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Query Kompleks</p>
            <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
              4
            </p>
            <p className="mt-0.5 text-xs text-slate-500">JOIN, CTE &amp; Window</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-900">
            Mengapa RentalHub Membutuhkan Database
          </h3>
          <p className="mt-1 text-sm text-slate-600 max-w-3xl">
            Operasional penyewaan mobil dan motor lintas kota (Jakarta, Bandung,
            Bali, Yogyakarta) tidak dapat mengandalkan spreadsheet datar karena
            empat risiko utama:
          </p>
          <ol className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm text-slate-700 pt-5 border-t border-slate-100">
            <li>
              <span className="font-semibold text-slate-900">01. Risiko Double-Booking</span>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Unit kendaraan atau driver yang sama bisa tercatat aktif pada dua
                pemesanan sekaligus jika tidak ada transaksi atomik.
              </p>
            </li>
            <li>
              <span className="font-semibold text-slate-900">02. Akurasi Pembayaran &amp; Denda</span>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Pembayaran sewa awal, denda terlambat, kekurangan BBM, dan biaya
                kerusakan perlu dipisahkan agar rekonsiliasi keuangan akurat.
              </p>
            </li>
            <li>
              <span className="font-semibold text-slate-900">03. Duplikasi Data KYC</span>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                NIK KTP, nomor SIM, dan WhatsApp pelanggan yang berulang di tiap
                transaksi memicu ketidakkonsistenan saat pembaruan data.
              </p>
            </li>
            <li>
              <span className="font-semibold text-slate-900">04. Pelacakan Perawatan Armada</span>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Biaya servis berkala harus terhubung ke kendaraan agar
                profitabilitas bersih setiap unit bisa dihitung.
              </p>
            </li>
          </ol>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Audit Kekurangan Repo yang Telah Diperbaiki
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan kondisi awal Mumeg/RentalHub dengan paket ini
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sql')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Lihat SQL</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-6 py-3 w-[24%]">Komponen</th>
                  <th className="px-4 py-3 w-[38%]">Kondisi Awal</th>
                  <th className="px-6 py-3 w-[38%]">Perbaikan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {REPO_GAPS_FIXED.map((row) => (
                  <tr key={row.item} className="align-top hover:bg-slate-50/70">
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {row.item}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{row.before}</td>
                    <td className="px-6 py-3.5 text-slate-800">{row.after}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Checklist Pemenuhan Instruksi Tugas (Poin 1–15)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik baris untuk menandai poin yang sudah siap dikumpulkan (tersimpan lokal)
            </p>
          </div>
          <p className="text-sm font-medium text-slate-700 font-mono tabular-nums whitespace-nowrap">
            {doneCount} / {totalCount} siap
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
              <tr>
                <th className="px-6 py-3 w-12">Cek</th>
                <th className="px-4 py-3 w-20">Poin</th>
                <th className="px-4 py-3">Ketentuan Tugas</th>
                <th className="px-4 py-3 w-36">Status Awal</th>
                <th className="px-6 py-3">Lokasi di Aplikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ASSIGNMENT_CHECKLIST.map((item) => {
                const isChecked = checkedIds.includes(item.id);
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="px-6 py-3">
                      <button
                        type="button"
                        onClick={() => onToggleCheck(item.id)}
                        aria-label={`Tandai poin ${item.number}: ${item.requirement}`}
                        aria-pressed={isChecked}
                        className="text-slate-600 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-600 rounded cursor-pointer p-1"
                      >
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-blue-700" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-xs text-slate-600">
                      {item.number}
                    </td>
                    <td
                      className={`px-4 py-3 ${isChecked ? 'text-slate-900 font-medium' : 'text-slate-600'}`}
                    >
                      {item.requirement}
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <span
                        className={
                          item.statusInRepo === 'Ada'
                            ? 'text-emerald-700 font-medium'
                            : item.statusInRepo === 'Parsial'
                              ? 'text-amber-700 font-medium'
                              : 'text-blue-700 font-medium'
                        }
                      >
                        {item.statusInRepo}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {item.whereToFind}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

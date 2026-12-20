import { useState } from 'react';
import { BCNF_AUDIT_ROWS, NORMALIZATION_STAGES } from '../data/reportContent';

type StageTab = 'UNF' | '1NF' | '2NF' | '3NF' | 'BCNF';

export function NormalizationChapter() {
  const [activeStage, setActiveStage] = useState<StageTab>('UNF');

  const stageData =
    activeStage !== 'BCNF'
      ? NORMALIZATION_STAGES.find((s) => s.id === activeStage) ?? NORMALIZATION_STAGES[0]
      : null;

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Bab 3 · Step-by-Step Normalization &amp; Boyce-Codd Normal Form
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Transformasi Skema: UNF → 1NF → 2NF → 3NF → BCNF
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              Telusuri setiap tahap normalisasi mulai dari pemecahan repeating
              groups hingga bukti matematis mengapa skema 3NF akhir sudah
              sepenuhnya memenuhi BCNF.
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Tahapan normalisasi"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
          >
            {(['UNF', '1NF', '2NF', '3NF', 'BCNF'] as StageTab[]).map((stage) => {
              const active = activeStage === stage;
              return (
                <button
                  key={stage}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveStage(stage)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/70'
                  }`}
                >
                  {stage}
                </button>
              );
            })}
          </div>
        </div>

        {activeStage !== 'BCNF' && stageData ? (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <h3 className="text-xl font-semibold text-slate-900">
                  {stageData.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 max-w-4xl">
                  {stageData.summary}
                </p>
              </div>
              <p className="text-sm font-mono tabular-nums text-slate-700 whitespace-nowrap">
                {stageData.tables.length} tabel pada tahap ini
              </p>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-700">
                Aturan &amp; Perubahan Utama
              </p>
              <ul className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 text-sm text-slate-700 list-disc list-inside">
                {stageData.actions.map((action) => (
                  <li key={action} className="leading-relaxed">
                    {action}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                    <tr>
                      <th className="px-5 py-3 w-48">Nama Relasi</th>
                      <th className="px-4 py-3 w-48">Primary Key</th>
                      <th className="px-5 py-3">Daftar Atribut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 align-top">
                    {stageData.tables.map((t) => (
                      <tr key={t.name} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {t.name}
                        </td>
                        <td className="px-4 py-3 font-mono text-blue-700 whitespace-nowrap">
                          {t.pk}
                        </td>
                        <td className="px-5 py-3 font-mono text-slate-700 leading-relaxed">
                          {t.columns}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                Evaluasi Boyce-Codd Normal Form (BCNF)
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 max-w-4xl">
                Sebuah tabel memenuhi <strong className="text-slate-900">BCNF</strong> apabila
                untuk setiap functional dependency non-trivial{' '}
                <code className="font-mono text-slate-800">X → Y</code>, maka{' '}
                <code className="font-mono text-slate-800">X</code> merupakan{' '}
                <strong className="text-slate-900">candidate key / superkey</strong>. Berikut
                audit seluruh 11 tabel hasil 3NF:
              </p>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                    <tr>
                      <th className="px-5 py-3">Tabel</th>
                      <th className="px-4 py-3">Candidate Key(s)</th>
                      <th className="px-4 py-3">Determinant Non-Trivial</th>
                      <th className="px-4 py-3 w-36">Hasil BCNF</th>
                      <th className="px-5 py-3">Alasan &amp; Catatan Desain</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 align-top">
                    {BCNF_AUDIT_ROWS.map((row) => (
                      <tr key={row.table} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono font-semibold text-slate-900 whitespace-nowrap">
                          {row.table}
                        </td>
                        <td className="px-4 py-3 font-mono text-blue-700 whitespace-nowrap">
                          {row.candidateKeys}
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                          {row.determinants}
                        </td>
                        <td className="px-4 py-3 font-medium text-emerald-700 whitespace-nowrap">
                          {row.isBcnf ? 'Memenuhi BCNF' : 'Belum Memenuhi'}
                        </td>
                        <td className="px-5 py-3 text-slate-600 min-w-[260px]">
                          {row.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5">
              <h4 className="text-sm font-semibold text-slate-900">
                Keputusan Desain: Tidak Perlu Dekomposisi Tambahan Setelah 3NF
              </h4>
              <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">
                Seluruh 11 tabel pada hasil akhir 3NF RentalHub sudah memenuhi
                BCNF karena tidak ada atribut non-kunci yang menentukan bagian
                dari candidate key. Dua kolom yang sering dipertanyakan dosen—
                <code className="font-mono text-xs text-slate-900">rental_addons.unit_price_at_booking</code>{' '}
                dan{' '}
                <code className="font-mono text-xs text-slate-900">rentals.total_amount</code>—secara
                sengaja dipertahankan sebagai <strong>historical snapshot</strong>{' '}
                nilai kontrak saat transaksi dibuat agar laporan keuangan masa
                lalu tidak ikut berubah ketika harga katalog diperbarui.
              </p>
            </div>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Perbaikan 1NF</p>
          <h3 className="mt-1 text-base font-semibold text-slate-900">
            Pemecahan brand_model
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Di repo awal kolom <code className="font-mono text-xs">brand_model</code>{' '}
            menggabungkan merek dan tipe. Pada skema final dipecah menjadi{' '}
            <code className="font-mono text-xs">brand</code> dan{' '}
            <code className="font-mono text-xs">model</code> agar memenuhi atomisitas 1NF
            serta mempermudah filter armada per merek.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Perbaikan 2NF</p>
          <h3 className="mt-1 text-base font-semibold text-slate-900">
            Tabel Asosiasi rental_addons
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Relasi banyak-ke-banyak antara transaksi dan add-on dipisahkan dari
            master <code className="font-mono text-xs">addons</code> untuk menghapus
            partial dependency serta mencegah duplikasi item dengan{' '}
            <code className="font-mono text-xs">UNIQUE(rental_id, addon_id)</code>.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Perbaikan 3NF</p>
          <h3 className="mt-1 text-base font-semibold text-slate-900">
            Pemisahan Master &amp; Transaksi
          </h3>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            Entitas <code className="font-mono text-xs">branches</code>,{' '}
            <code className="font-mono text-xs">vehicle_categories</code>,{' '}
            <code className="font-mono text-xs">vehicles</code>,{' '}
            <code className="font-mono text-xs">drivers</code>, dan{' '}
            <code className="font-mono text-xs">users</code> berdiri sendiri tanpa
            ketergantungan transitif.
          </p>
        </div>
      </section>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { FUNCTIONAL_DEPENDENCIES, UNF_RECORDS } from '../data/rentalDataset';
import { ANOMALY_SCENARIOS } from '../data/reportContent';
import { formatIDR } from '../lib/sqlQueries';

export function UnfAnomalyChapter() {
  const [activeAnomaly, setActiveAnomaly] = useState<'insert' | 'update' | 'delete'>('insert');
  const [fdFilter, setFdFilter] = useState<'Semua' | 'Candidate Key' | 'Full' | 'Partial' | 'Transitive'>('Semua');
  const [searchFd, setSearchFd] = useState('');

  const scenario =
    ANOMALY_SCENARIOS.find((a) => a.id === activeAnomaly) ?? ANOMALY_SCENARIOS[0];

  const filteredFds = useMemo(() => {
    const q = searchFd.trim().toLowerCase();
    return FUNCTIONAL_DEPENDENCIES.filter((fd) => {
      const matchType = fdFilter === 'Semua' || fd.type === fdFilter;
      const matchQuery =
        !q ||
        fd.determinant.toLowerCase().includes(q) ||
        fd.dependent.toLowerCase().includes(q) ||
        fd.table.toLowerCase().includes(q) ||
        fd.id.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [fdFilter, searchFd]);

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200">
          <p className="text-xs font-medium text-slate-500">
            Bab 2 · Dataset Awal · Un-Normalized Form (UNF)
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Dataset Operasional RentalHub Sebelum Normalisasi
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">
            Contoh 8 baris pertama dari spreadsheet operasional mentah. Perhatikan
            nilai gabungan dan <span className="font-medium text-slate-900">repeating groups</span>{' '}
            (dipisah titik koma) pada kolom <code className="font-mono text-xs text-slate-800">addons_list</code>,{' '}
            <code className="font-mono text-xs text-slate-800">payments_list</code>,{' '}
            <code className="font-mono text-xs text-slate-800">inspections_list</code>, dan{' '}
            <code className="font-mono text-xs text-slate-800">maintenance_history</code>.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[1180px]">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">booking_code</th>
                <th className="px-4 py-3 whitespace-nowrap">Pelanggan &amp; KYC</th>
                <th className="px-4 py-3 whitespace-nowrap">vehicle_info (non-atomik)</th>
                <th className="px-4 py-3 whitespace-nowrap">Rute Cabang</th>
                <th className="px-4 py-3 whitespace-nowrap">service_and_driver</th>
                <th className="px-4 py-3 whitespace-nowrap">addons_list (repeating)</th>
                <th className="px-4 py-3 whitespace-nowrap">payments_list (repeating)</th>
                <th className="px-4 py-3 whitespace-nowrap">inspections_list (repeating)</th>
                <th className="px-4 py-3 whitespace-nowrap text-right">total_amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {UNF_RECORDS.map((row) => (
                <tr key={row.booking_code} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                    {row.booking_code}
                    <div className="text-[11px] font-sans font-normal text-slate-500 mt-0.5">
                      {row.period}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 min-w-[170px]">
                    <div className="font-medium text-slate-900">{row.customer_name}</div>
                    <div className="text-[11px] font-mono text-slate-500">{row.nik_ktp}</div>
                    <div className="text-[11px] text-slate-500">{row.whatsapp}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 min-w-[200px]">
                    <div>{row.vehicle_info}</div>
                    <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                      {row.plate_number} · {row.category}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 min-w-[155px]">
                    <div>Ambil: {row.pickup_branch}</div>
                    <div className="text-slate-500 mt-0.5">Kembali: {row.return_branch}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 min-w-[165px]">
                    {row.service_and_driver}
                  </td>
                  <td className="px-4 py-3 text-amber-900 bg-amber-50/40 min-w-[175px]">
                    {row.addons_list}
                  </td>
                  <td className="px-4 py-3 text-amber-900 bg-amber-50/40 min-w-[175px]">
                    {row.payments_list}
                  </td>
                  <td className="px-4 py-3 text-amber-900 bg-amber-50/40 min-w-[205px]">
                    {row.inspections_list}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-right text-slate-900 whitespace-nowrap">
                    {formatIDR(row.total_amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Simulasi Anomali Data pada Tabel UNF
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih jenis anomali untuk melihat dampak nyata pada dataset RentalHub
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Jenis anomali basis data"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {ANOMALY_SCENARIOS.map((item) => {
              const active = item.id === activeAnomaly;
              const shortLabel =
                item.id === 'insert'
                  ? 'Insertion'
                  : item.id === 'update'
                    ? 'Update'
                    : 'Deletion';
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setActiveAnomaly(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {shortLabel} Anomaly
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h4 className="text-base font-semibold text-slate-900">
              {scenario.title}
            </h4>
            <p className="text-sm text-slate-600 leading-relaxed">
              {scenario.problemExample}
            </p>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-medium text-emerald-700">
                Penyelesaian pada Skema 3NF / BCNF
              </p>
              <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                {scenario.fixIn3NF}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 text-xs font-medium text-slate-600">
              Dampak pada Data Mentah
            </div>
            <dl className="divide-y divide-slate-200 text-xs">
              {scenario.impactBefore.map((row) => (
                <div key={row.field} className="px-4 py-3 grid grid-cols-1 gap-1">
                  <dt className="font-mono text-slate-500">{row.field}</dt>
                  <dd className="text-slate-900 font-medium">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Daftar Functional Dependencies (FD1–FD11)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Dasar matematis untuk pemisahan tabel pada tahap 1NF, 2NF, dan 3NF
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="fd-search" className="sr-only">
              Cari functional dependency
            </label>
            <input
              id="fd-search"
              type="search"
              value={searchFd}
              onChange={(e) => setSearchFd(e.target.value)}
              placeholder="Cari atribut atau tabel..."
              className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 w-52"
            />
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
              {(['Semua', 'Candidate Key', 'Full', 'Partial', 'Transitive'] as const).map(
                (type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setFdFilter(type)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      fdFilter === type
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {type}
                  </button>
                ),
              )}
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
              <tr>
                <th className="px-6 py-3 w-16">Kode</th>
                <th className="px-4 py-3">Determinant (X) → Dependent (Y)</th>
                <th className="px-4 py-3 w-32">Jenis FD</th>
                <th className="px-4 py-3 w-36">Tabel Tujuan</th>
                <th className="px-6 py-3">Penjelasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              {filteredFds.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    Tidak ada functional dependency yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filteredFds.map((fd) => (
                  <tr key={fd.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-mono font-semibold text-slate-900">
                      {fd.id}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-800 max-w-md">
                      <span className="font-semibold text-blue-700">{fd.determinant}</span>
                      <span className="mx-1.5 text-slate-400">→</span>
                      <span>{fd.dependent}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-700">
                      {fd.type}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                      {fd.table}
                    </td>
                    <td className="px-6 py-3 text-slate-600 min-w-[220px]">
                      {fd.explanation}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

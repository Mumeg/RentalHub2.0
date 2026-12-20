import { useMemo, useState } from 'react';
import { Copy, Check, Download, Play } from 'lucide-react';
import { RENTAL_DATABASE } from '../data/rentalDataset';
import {
  generateComplexQueriesSql,
  generateSchemaDdlSql,
  generateSeedDmlSql,
  triggerFileDownload,
} from '../lib/sqlGenerator';
import {
  COMPLEX_QUERIES,
  executeComplexQuery,
  formatIDR,
} from '../lib/sqlQueries';

type SqlTab = 'ddl' | 'dml' | 'queries';

export function SqlWorkbenchChapter() {
  const [activeTab, setActiveTab] = useState<SqlTab>('queries');
  const [selectedQueryId, setSelectedQueryId] = useState<string>(
    COMPLEX_QUERIES[0].id,
  );
  const [executedQueryId, setExecutedQueryId] = useState<string>(
    COMPLEX_QUERIES[0].id,
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const ddlSql = useMemo(() => generateSchemaDdlSql(), []);
  const dmlSql = useMemo(() => generateSeedDmlSql(), []);
  const allQueriesSql = useMemo(() => generateComplexQueriesSql(), []);

  const currentQuery =
    COMPLEX_QUERIES.find((q) => q.id === selectedQueryId) ?? COMPLEX_QUERIES[0];

  const resultTable = useMemo(
    () => executeComplexQuery(executedQueryId, RENTAL_DATABASE),
    [executedQueryId],
  );

  const executedQuery =
    COMPLEX_QUERIES.find((q) => q.id === executedQueryId) ?? COMPLEX_QUERIES[0];

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Bab 5 · Implementasi SQL PostgreSQL (DDL, DML &amp; Query Analitik)
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Skrip SQL Lengkap &amp; Demo Eksekusi Query Kompleks
            </h2>
            <p className="mt-1 text-sm text-slate-600 max-w-3xl">
              Seluruh skrip DDL telah disinkronkan dengan Drizzle ORM repo
              RentalHub, diisi data realistis pada DML, dan diuji dengan 4 query
              kompleks (JOIN, CTE/Subquery, Aggregate, dan Window Functions).
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Bagian skrip SQL"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {(
              [
                { id: 'ddl', label: '01_schema_ddl.sql' },
                { id: 'dml', label: '02_seed_dml.sql' },
                { id: 'queries', label: '03_complex_queries.sql' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {activeTab === 'ddl' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 font-mono">
                01_schema_ddl.sql
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                11 tabel CREATE TABLE · PK, FK, NOT NULL, UNIQUE, CHECK, DEFAULT, dan 5 indeks
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy('ddl', ddlSql)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === 'ddl' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'ddl' ? 'Disalin' : 'Salin'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload('01_schema_ddl.sql', ddlSql)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh DDL</span>
              </button>
            </div>
          </div>
          <pre className="p-6 text-xs font-mono text-slate-100 bg-slate-950 overflow-x-auto max-h-[600px] leading-relaxed">
            {ddlSql}
          </pre>
        </section>
      )}

      {activeTab === 'dml' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 font-mono">
                02_seed_dml.sql
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Populasi INSERT INTO untuk seluruh 11 tabel + sinkronisasi sequence PostgreSQL
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy('dml', dmlSql)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedKey === 'dml' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'dml' ? 'Disalin' : 'Salin'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerFileDownload('02_seed_dml.sql', dmlSql)
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh DML</span>
              </button>
            </div>
          </div>
          <pre className="p-6 text-xs font-mono text-slate-100 bg-slate-950 overflow-x-auto max-h-[600px] leading-relaxed">
            {dmlSql}
          </pre>
        </section>
      )}

      {activeTab === 'queries' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Pilih Query Analitik
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    triggerFileDownload(
                      '03_complex_queries.sql',
                      allQueriesSql,
                    )
                  }
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Unduh Semua
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {COMPLEX_QUERIES.map((q) => {
                  const selected = q.id === selectedQueryId;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setSelectedQueryId(q.id);
                        setExecutedQueryId(q.id);
                      }}
                      className={`w-full text-left px-5 py-3.5 transition-colors cursor-pointer ${
                        selected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <p
                        className={`text-sm font-semibold ${
                          selected ? 'text-blue-800' : 'text-slate-900'
                        }`}
                      >
                        {q.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {q.featuresUsed.join(' · ')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap sm:flex-nowrap items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-semibold text-slate-900">
                    {currentQuery.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 max-w-2xl">
                    {currentQuery.businessQuestion}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopy(currentQuery.id, currentQuery.sql)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedKey === currentQuery.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedKey === currentQuery.id ? 'Disalin' : 'Salin'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExecutedQueryId(currentQuery.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Jalankan Query</span>
                  </button>
                </div>
              </div>
              <pre className="p-5 text-xs font-mono text-slate-100 bg-slate-950 overflow-x-auto max-h-[380px] leading-relaxed">
                {currentQuery.sql}
              </pre>
            </div>
          </div>

          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Hasil Eksekusi: {executedQuery.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dihitung langsung dari dataset 02_seed_dml.sql ({resultTable.rows.length} baris hasil)
                </p>
              </div>
              <p className="text-xs font-mono text-slate-600">
                {executedQuery.featuresUsed.join(' · ')}
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <tr>
                    {resultTable.columns.map((col) => {
                      const isNum = resultTable.numericColumns.includes(col);
                      return (
                        <th
                          key={col}
                          className={`px-4 py-3 font-mono whitespace-nowrap ${
                            isNum ? 'text-right' : 'text-left'
                          }`}
                        >
                          {col}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resultTable.rows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      {resultTable.columns.map((col) => {
                        const val = row[col];
                        const isCurrency = resultTable.currencyColumns?.includes(col);
                        const isPercent = resultTable.percentColumns?.includes(col);
                        const isNum = resultTable.numericColumns.includes(col);
                        let formatted = String(val ?? 'NULL');
                        if (typeof val === 'number') {
                          if (isCurrency) formatted = formatIDR(val);
                          else if (isPercent) formatted = `${val}%`;
                          else formatted = val.toLocaleString('id-ID');
                        }
                        return (
                          <td
                            key={col}
                            className={`px-4 py-3 whitespace-nowrap ${
                              isNum
                                ? 'font-mono tabular-nums text-right text-slate-900'
                                : 'text-slate-800'
                            }`}
                          >
                            {formatted}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

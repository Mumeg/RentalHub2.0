import { useMemo, useState } from 'react';
import { Copy, Check, Download, FileArchive, FileText } from 'lucide-react';
import { PRESENTATION_SLIDES } from '../data/reportContent';
import { downloadReportPdf } from '../lib/pdfReport';
import {
  generateComplexQueriesSql,
  generateFullReportMarkdown,
  generateMermaidErd,
  generateReadmeMd,
  generateSchemaDdlSql,
  generateSeedDmlSql,
  triggerFileDownload,
} from '../lib/sqlGenerator';
import { downloadCompleteZip } from '../lib/zipBundle';

export function ReportExportChapter() {
  const [previewDoc, setPreviewDoc] = useState<'report' | 'readme'>('report');
  const [copied, setCopied] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const reportMd = useMemo(() => generateFullReportMarkdown(), []);
  const readmeMd = useMemo(() => generateReadmeMd(), []);

  const activeContent = previewDoc === 'report' ? reportMd : readmeMd;
  const activeFilename =
    previewDoc === 'report' ? 'Laporan_RentalHub_DB.md' : 'README.md';

  async function handleDownloadZip() {
    if (zipBusy) return;
    setZipBusy(true);
    setExportError(null);
    try {
      await downloadCompleteZip('RentalHub_Database_Package.zip');
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat berkas ZIP.',
      );
    } finally {
      setZipBusy(false);
    }
  }

  function handleDownloadPdf() {
    setExportError(null);
    try {
      downloadReportPdf('Laporan_RentalHub_DB.pdf');
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Gagal membuat berkas PDF.',
      );
    }
  }

  const downloadableFiles = [
    {
      name: 'RentalHub_Database_Package.zip',
      desc: 'Paket lengkap berisi PDF, seluruh SQL, ERD Mermaid, Markdown & README',
      onClick: () => void handleDownloadZip(),
    },
    {
      name: 'Laporan_RentalHub_DB.pdf',
      desc: 'Laporan akhir lengkap Bab 1–7 (A4 siap cetak) + ERD vektor & hasil query',
      onClick: handleDownloadPdf,
    },
    {
      name: '01_schema_ddl.sql',
      desc: 'Skema PostgreSQL 11 tabel + constraint ketat + indeks',
      onClick: () => triggerFileDownload('01_schema_ddl.sql', generateSchemaDdlSql()),
    },
    {
      name: '02_seed_dml.sql',
      desc: 'Data contoh lengkap (INSERT INTO) untuk seluruh 11 tabel',
      onClick: () => triggerFileDownload('02_seed_dml.sql', generateSeedDmlSql()),
    },
    {
      name: '03_complex_queries.sql',
      desc: '4 query analitik JOIN + CTE/Subquery + Window Function',
      onClick: () =>
        triggerFileDownload('03_complex_queries.sql', generateComplexQueriesSql()),
    },
    {
      name: 'erd_rentalhub.mmd',
      desc: "Diagram ERD notasi Crow's Foot format Mermaid",
      onClick: () => triggerFileDownload('erd_rentalhub.mmd', generateMermaidErd()),
    },
    {
      name: 'README.md',
      desc: 'Dokumentasi repositori siap di-commit ke Mumeg/RentalHub',
      onClick: () => triggerFileDownload('README.md', readmeMd),
    },
    {
      name: 'Laporan_RentalHub_DB.md',
      desc: 'Draf lengkap laporan Bab 1–7 format Markdown',
      onClick: () =>
        triggerFileDownload('Laporan_RentalHub_DB.md', reportMd),
    },
  ];

  async function handleCopyDoc() {
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs font-medium text-slate-500">
              Bab 7 · Kesimpulan, Outline Presentasi &amp; Unduhan Berkas
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Kesimpulan &amp; Paket Pengumpulan Final
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
              Perancangan ulang basis data <strong className="text-slate-900">RentalHub</strong>{' '}
              telah mentransformasi spreadsheet operasional mentah (UNF) yang sarat
              anomali menjadi <strong className="text-slate-900">11 tabel ternormalisasi 3NF sekaligus memenuhi BCNF</strong>.
              Seluruh berkas SQL, ERD, README, dan laporan PDF siap diunduh sekaligus
              dalam satu arsip ZIP.
            </p>
          </div>
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Unduh Laporan PDF</span>
            </button>
            <button
              type="button"
              disabled={zipBusy}
              onClick={() => void handleDownloadZip()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileArchive className="w-4 h-4" />
              <span>{zipBusy ? 'Menyiapkan ZIP...' : 'Unduh Semua (.ZIP)'}</span>
            </button>
          </div>
        </div>
        {exportError && (
          <p
            role="alert"
            className="mt-4 px-3 py-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
          >
            {exportError}
          </p>
        )}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Pusat Unduhan Berkas Tugas
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Semua berkas di-generate dari dataset yang sama agar 100% konsisten
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {downloadableFiles.map((file) => (
              <div
                key={file.name}
                className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <p className="text-sm font-mono font-semibold text-slate-900 truncate">
                    {file.name}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">{file.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={file.onClick}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh</span>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Outline Presentasi &amp; Live Demo (10 Slide)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Panduan alur presentasi dan rekaman demo sistem (poin 14)
            </p>
          </div>
          <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
            {PRESENTATION_SLIDES.map((s) => (
              <div key={s.slide} className="px-6 py-3 flex items-start gap-3">
                <span className="font-mono text-xs text-blue-700 font-semibold tabular-nums mt-0.5 shrink-0">
                  {s.slide}
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900">{s.title}</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {s.content}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Pratinjau dokumen Markdown"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              role="tab"
              type="button"
              aria-selected={previewDoc === 'report'}
              onClick={() => setPreviewDoc('report')}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewDoc === 'report'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Laporan_RentalHub_DB.md
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={previewDoc === 'readme'}
              onClick={() => setPreviewDoc('readme')}
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                previewDoc === 'readme'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              README.md
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyDoc()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? 'Disalin' : 'Salin Teks'}</span>
            </button>
            <button
              type="button"
              onClick={() => triggerFileDownload(activeFilename, activeContent)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh File</span>
            </button>
          </div>
        </div>
        <pre className="p-6 text-xs font-mono text-slate-800 bg-slate-50 overflow-x-auto max-h-[540px] leading-relaxed whitespace-pre-wrap">
          {activeContent}
        </pre>
      </section>
    </div>
  );
}

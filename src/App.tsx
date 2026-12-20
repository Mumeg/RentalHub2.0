/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  BookOpen,
  Database,
  Download,
  FileCode2,
  GitBranch,
  Layers,
  Menu,
  Scale,
  Table2,
  X,
} from 'lucide-react';
import { ErdSchemaChapter } from './components/ErdSchemaChapter';
import { JustificationChapter } from './components/JustificationChapter';
import { NormalizationChapter } from './components/NormalizationChapter';
import { OverviewChapter } from './components/OverviewChapter';
import { ReportExportChapter } from './components/ReportExportChapter';
import { SqlWorkbenchChapter } from './components/SqlWorkbenchChapter';
import { UnfAnomalyChapter } from './components/UnfAnomalyChapter';
import { ASSIGNMENT_CHECKLIST } from './data/reportContent';
import { downloadCompleteZip } from './lib/zipBundle';
import type { ChapterId } from './types/database';

const CHECKLIST_STORAGE_KEY = 'rentalhub_db_checklist_v1';

interface NavEntry {
  id: ChapterId;
  chapter: string;
  label: string;
  icon: typeof BookOpen;
}

const NAV_ENTRIES: NavEntry[] = [
  { id: 'overview', chapter: 'Bab 1', label: 'Kasus & Checklist', icon: BookOpen },
  { id: 'unf', chapter: 'Bab 2', label: 'Dataset UNF & Anomali', icon: Table2 },
  { id: 'normalization', chapter: 'Bab 3', label: 'Normalisasi & BCNF', icon: Layers },
  { id: 'erd', chapter: 'Bab 4', label: 'ERD & Skema Relasi', icon: GitBranch },
  { id: 'sql', chapter: 'Bab 5', label: 'SQL DDL, DML & Query', icon: FileCode2 },
  { id: 'justification', chapter: 'Bab 6', label: 'Justifikasi Database', icon: Scale },
  { id: 'report', chapter: 'Bab 7', label: 'Laporan & Unduhan', icon: Database },
];

export default function App() {
  const [activeChapter, setActiveChapter] = useState<ChapterId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return ASSIGNMENT_CHECKLIST.map((item) => item.id);
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CHECKLIST_STORAGE_KEY,
        JSON.stringify(checkedIds),
      );
    } catch {
      // ignore storage errors
    }
  }, [checkedIds]);

  const currentNav =
    NAV_ENTRIES.find((n) => n.id === activeChapter) ?? NAV_ENTRIES[0];

  function handleToggleCheck(id: string) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function handleSelectChapter(chapter: ChapterId) {
    setActiveChapter(chapter);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDownloadBundleZip() {
    if (zipBusy) return;
    setZipBusy(true);
    setZipError(null);
    try {
      await downloadCompleteZip('RentalHub_Database_Package.zip');
    } catch (err) {
      setZipError(
        err instanceof Error ? err.message : 'Gagal membuat paket ZIP.',
      );
    } finally {
      setZipBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-dvh">
        <div className="px-6 py-5 border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleSelectChapter('overview')}
            className="text-left cursor-pointer"
          >
            <span className="text-base font-bold tracking-tight text-slate-900 block whitespace-nowrap">
              RentalHub Database
            </span>
          </button>
        </div>

        <nav
          aria-label="Navigasi bab laporan"
          className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
        >
          {NAV_ENTRIES.map((entry) => {
            const Icon = entry.icon;
            const active = entry.id === activeChapter;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleSelectChapter(entry.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-blue-700' : 'text-slate-400'
                  }`}
                />
                <span className="min-w-0">
                  <span className="block text-[11px] font-medium text-slate-500 leading-tight">
                    {entry.chapter}
                  </span>
                  <span className="block text-sm font-medium truncate">
                    {entry.label}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-slate-200 text-xs text-slate-500">
          <p className="font-medium text-slate-700">Sektor: Tourism</p>
          <p className="mt-0.5 font-mono">
            {checkedIds.length}/{ASSIGNMENT_CHECKLIST.length} poin siap
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi bab"
        >
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <span className="text-base font-bold tracking-tight text-slate-900">
                RentalHub Database
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu navigasi"
                className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ENTRIES.map((entry) => {
                const Icon = entry.icon;
                const active = entry.id === activeChapter;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleSelectChapter(entry.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-blue-50 text-blue-800'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                    <span>
                      <span className="block text-[11px] font-medium text-slate-500">
                        {entry.chapter}
                      </span>
                      <span className="block text-sm font-medium">
                        {entry.label}
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap">
                RentalHub
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 truncate">
                {currentNav.chapter}: {currentNav.label}
              </h1>
            </div>
          </div>

          <button
            type="button"
            disabled={zipBusy}
            onClick={() => void handleDownloadBundleZip()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{zipBusy ? 'Menyiapkan ZIP...' : 'Unduh ZIP Lengkap'}</span>
          </button>
        </header>

        {zipError && (
          <div
            role="alert"
            className="mx-4 sm:mx-6 lg:mx-8 mt-4 px-4 py-2.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg"
          >
            {zipError}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeChapter === 'overview' && (
            <OverviewChapter
              checkedIds={checkedIds}
              onToggleCheck={handleToggleCheck}
              onNavigate={handleSelectChapter}
            />
          )}
          {activeChapter === 'unf' && <UnfAnomalyChapter />}
          {activeChapter === 'normalization' && <NormalizationChapter />}
          {activeChapter === 'erd' && <ErdSchemaChapter />}
          {activeChapter === 'sql' && <SqlWorkbenchChapter />}
          {activeChapter === 'justification' && <JustificationChapter />}
          {activeChapter === 'report' && <ReportExportChapter />}
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>RentalHub · Paket Tugas Akhir Basis Data (PostgreSQL · 3NF/BCNF)</span>
          <a
            href="https://github.com/Mumeg/RentalHub"
            target="_blank"
            rel="noreferrer"
            className="text-slate-600 hover:text-blue-700 transition-colors"
          >
            github.com/Mumeg/RentalHub
          </a>
        </footer>
      </div>
    </div>
  );
}

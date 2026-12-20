import { useMemo, useState } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { ERD_RELATIONSHIPS, SCHEMA_TABLES } from '../data/rentalDataset';
import { generateMermaidErd, triggerFileDownload } from '../lib/sqlGenerator';
import type { SchemaTableMeta } from '../types/database';

function getAnchor(from: SchemaTableMeta, to: SchemaTableMeta) {
  const fromCx = from.x + from.width / 2;
  const fromCy = from.y + from.height / 2;
  const toCx = to.x + to.width / 2;
  const toCy = to.y + to.height / 2;

  if (Math.abs(fromCx - toCx) > Math.abs(fromCy - toCy)) {
    if (toCx > fromCx) {
      return {
        x1: from.x + from.width,
        y1: fromCy,
        x2: to.x,
        y2: toCy,
      };
    }
    return {
      x1: from.x,
      y1: fromCy,
      x2: to.x + to.width,
      y2: toCy,
    };
  }
  if (toCy > fromCy) {
    return {
      x1: fromCx,
      y1: from.y + from.height,
      x2: toCx,
      y2: to.y,
    };
  }
  return {
    x1: fromCx,
    y1: from.y,
    x2: toCx,
    y2: to.y + to.height,
  };
}

export function ErdSchemaChapter() {
  const [viewMode, setViewMode] = useState<'diagram' | 'mermaid' | 'mapping'>('diagram');
  const [selectedTableName, setSelectedTableName] = useState<string>('rentals');
  const [copied, setCopied] = useState(false);

  const mermaidCode = useMemo(() => generateMermaidErd(), []);
  const tableMap = useMemo(
    () => new Map(SCHEMA_TABLES.map((t) => [t.name, t])),
    [],
  );
  const selectedTable =
    tableMap.get(selectedTableName) ?? SCHEMA_TABLES[0];

  const relatedIds = useMemo(() => {
    const s = new Set<string>();
    for (const r of ERD_RELATIONSHIPS) {
      if (r.fromTable === selectedTableName || r.toTable === selectedTableName) {
        s.add(r.id);
      }
    }
    return s;
  }, [selectedTableName]);

  async function handleCopyMermaid() {
    try {
      await navigator.clipboard.writeText(mermaidCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Bab 4 · Entity Relationship Diagram (Crow&apos;s Foot) &amp; Relational Mapping
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Diagram ERD &amp; Skema Relasional RentalHub (11 Entitas)
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Klik salah satu tabel pada diagram untuk memeriksa kolom, PK/FK,
              constraint, serta relasi terkait.
            </p>
          </div>
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-3 shrink-0">
            <div
              role="tablist"
              aria-label="Mode tampilan ERD"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
            >
              {(
                [
                  { id: 'diagram', label: "Crow's Foot SVG" },
                  { id: 'mapping', label: 'Mapping Tabel' },
                  { id: 'mermaid', label: 'Kode Mermaid' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={viewMode === tab.id}
                  onClick={() => setViewMode(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() =>
                triggerFileDownload('erd_rentalhub.mmd', mermaidCode)
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh .mmd</span>
            </button>
          </div>
        </div>
      </section>

      {viewMode === 'diagram' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-9 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Notasi Crow&apos;s Foot: || (Satu wajib) · |o (Nol/Satu) · o&lt; (Nol/Banyak)</span>
              <span>Klik entitas untuk inspeksi</span>
            </div>
            <div className="overflow-x-auto bg-slate-50/60 p-2">
              <svg
                viewBox="0 0 1300 870"
                className="w-full min-w-[700px] xl:min-w-0 h-auto select-none"
                role="img"
                aria-label="Diagram ERD Crow's Foot RentalHub dengan 11 entitas"
              >
                <defs>
                  <marker
                    id="crow-many"
                    viewBox="0 0 12 12"
                    refX="11"
                    refY="6"
                    markerWidth="10"
                    markerHeight="10"
                    orient="auto-start-reverse"
                  >
                    <path
                      d="M 1 1 L 11 6 L 1 11 M 11 1 L 11 11"
                      fill="none"
                      stroke="#64748b"
                      strokeWidth="1.4"
                    />
                  </marker>
                  <marker
                    id="crow-many-active"
                    viewBox="0 0 12 12"
                    refX="11"
                    refY="6"
                    markerWidth="10"
                    markerHeight="10"
                    orient="auto-start-reverse"
                  >
                    <path
                      d="M 1 1 L 11 6 L 1 11 M 11 1 L 11 11"
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth="1.8"
                    />
                  </marker>
                  <marker
                    id="crow-one"
                    viewBox="0 0 10 12"
                    refX="2"
                    refY="6"
                    markerWidth="9"
                    markerHeight="10"
                    orient="auto"
                  >
                    <path
                      d="M 3 1 L 3 11 M 7 1 L 7 11"
                      fill="none"
                      stroke="#64748b"
                      strokeWidth="1.4"
                    />
                  </marker>
                  <marker
                    id="crow-one-active"
                    viewBox="0 0 10 12"
                    refX="2"
                    refY="6"
                    markerWidth="9"
                    markerHeight="10"
                    orient="auto"
                  >
                    <path
                      d="M 3 1 L 3 11 M 7 1 L 7 11"
                      fill="none"
                      stroke="#1d4ed8"
                      strokeWidth="1.8"
                    />
                  </marker>
                </defs>

                {ERD_RELATIONSHIPS.map((rel, idx) => {
                  const from = tableMap.get(rel.fromTable);
                  const to = tableMap.get(rel.toTable);
                  if (!from || !to) return null;
                  const { x1, y1, x2, y2 } = getAnchor(from, to);
                  const active = relatedIds.has(rel.id);
                  const offset = rel.id === 'r8' ? -18 : (idx % 2 === 0 ? 0 : 6);
                  const mx = (x1 + x2) / 2 + offset;
                  const my = (y1 + y2) / 2 + offset;
                  const pathD = `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
                  return (
                    <g key={rel.id}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={active ? '#1d4ed8' : '#94a3b8'}
                        strokeWidth={active ? 2.2 : 1.25}
                        strokeOpacity={active ? 1 : 0.65}
                        markerStart={
                          active ? 'url(#crow-one-active)' : 'url(#crow-one)'
                        }
                        markerEnd={
                          active ? 'url(#crow-many-active)' : 'url(#crow-many)'
                        }
                      />
                    </g>
                  );
                })}

                {SCHEMA_TABLES.map((table) => {
                  const isSelected = table.name === selectedTableName;
                  const headerFill = isSelected
                    ? '#1d4ed8'
                    : table.group === 'Core Transaction'
                      ? '#0f172a'
                      : table.group === 'Operations'
                        ? '#334155'
                        : '#1e293b';
                  const visibleCols = table.columns.slice(0, 12);
                  return (
                    <g
                      key={table.name}
                      transform={`translate(${table.x}, ${table.y})`}
                      onClick={() => setSelectedTableName(table.name)}
                      className="cursor-pointer"
                      role="button"
                      tabIndex={0}
                      aria-label={`Pilih entitas ${table.name}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedTableName(table.name);
                        }
                      }}
                    >
                      <rect
                        width={table.width}
                        height={table.height}
                        rx="8"
                        fill="#ffffff"
                        stroke={isSelected ? '#1d4ed8' : '#cbd5e1'}
                        strokeWidth={isSelected ? 2.2 : 1.1}
                      />
                      <rect
                        width={table.width}
                        height="28"
                        rx="8"
                        fill={headerFill}
                      />
                      <rect
                        y="18"
                        width={table.width}
                        height="10"
                        fill={headerFill}
                      />
                      <text
                        x="10"
                        y="18"
                        fill="#ffffff"
                        fontSize="11.5"
                        fontWeight="600"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {table.name}
                      </text>
                      {visibleCols.map((col, cIdx) => {
                        const rowY = 44 + cIdx * 19;
                        if (rowY > table.height - 8) return null;
                        const prefix = col.pk
                          ? 'PK'
                          : col.fk
                            ? 'FK'
                            : col.unique
                              ? 'UQ'
                              : '';
                        return (
                          <g key={col.name}>
                            <text
                              x="10"
                              y={rowY}
                              fontSize="9.5"
                              fontWeight="600"
                              fontFamily="IBM Plex Mono, monospace"
                              fill={
                                col.pk
                                  ? '#1d4ed8'
                                  : col.fk
                                    ? '#0f766e'
                                    : '#64748b'
                              }
                            >
                              {prefix}
                            </text>
                            <text
                              x="32"
                              y={rowY}
                              fontSize="9.8"
                              fontFamily="IBM Plex Mono, monospace"
                              fill="#0f172a"
                            >
                              {col.name.length > 21 ? `${col.name.slice(0, 19)}..` : col.name}
                            </text>
                            <text
                              x={table.width - 8}
                              y={rowY}
                              textAnchor="end"
                              fontSize="8.5"
                              fontFamily="IBM Plex Mono, monospace"
                              fill="#64748b"
                            >
                              {col.type.replace('NUMERIC(12,2)', 'NUM').replace('VARCHAR', 'VC').replace('TIMESTAMP', 'TS')}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <aside className="xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <p className="text-xs font-medium text-slate-500">
                Inspektor Entitas · {selectedTable.group}
              </p>
              <h3 className="mt-1 text-lg font-bold font-mono text-slate-900">
                {selectedTable.name}
              </h3>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {selectedTable.description}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Candidate Key:{' '}
                <span className="font-mono text-blue-700 font-medium">
                  {selectedTable.candidateKeys.join(', ')}
                </span>
              </p>
              {selectedTable.syncNote && (
                <p className="mt-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
                  {selectedTable.syncNote}
                </p>
              )}
            </div>
            <div className="max-h-[430px] overflow-y-auto divide-y divide-slate-100">
              {selectedTable.columns.map((col) => (
                <div key={col.name} className="px-5 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-slate-900">
                      {col.name}
                    </span>
                    <span className="font-mono text-slate-500">{col.type}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                    {col.pk && <span className="text-blue-700 font-medium">PK</span>}
                    {col.fk && <span className="text-teal-700 font-medium">FK → {col.fk}</span>}
                    {col.unique && <span className="text-slate-700 font-medium">UNIQUE</span>}
                    <span>{col.nullable ? 'NULL' : 'NOT NULL'}</span>
                    {col.defaultValue && <span>DEFAULT {col.defaultValue}</span>}
                    {col.check && <span className="text-slate-700">CHECK {col.check}</span>}
                  </div>
                </div>
              ))}
            </div>
            {selectedTable.tableConstraints && (
              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 text-[11px] font-mono text-slate-700 space-y-1">
                <p className="font-sans font-semibold text-slate-600 text-xs">
                  Constraint Tingkat Tabel
                </p>
                {selectedTable.tableConstraints.map((c) => (
                  <p key={c}>{c}</p>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {viewMode === 'mapping' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Daftar Relasi &amp; Mapping ke Skema Relasional
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <tr>
                  <th className="px-6 py-3">Entitas Induk (1)</th>
                  <th className="px-4 py-3">Relasi</th>
                  <th className="px-4 py-3">Entitas Anak (N)</th>
                  <th className="px-4 py-3">Kardinalitas</th>
                  <th className="px-6 py-3">Implementasi Foreign Key</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ERD_RELATIONSHIPS.map((rel) => (
                  <tr key={rel.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3 font-mono font-medium text-slate-900">
                      {rel.fromTable}({rel.fromColumn})
                    </td>
                    <td className="px-4 py-3 text-slate-600">{rel.label}</td>
                    <td className="px-4 py-3 font-mono font-medium text-slate-900">
                      {rel.toTable}
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-700 whitespace-nowrap">
                      {rel.fromCard} : {rel.toCard}
                    </td>
                    <td className="px-6 py-3 font-mono text-slate-700">
                      {rel.toTable}.{rel.toColumn} → {rel.fromTable}.{rel.fromColumn}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {viewMode === 'mermaid' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Mermaid ER Diagram Source (erd_rentalhub.mmd)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Bisa langsung dirender di GitHub README, Notion, atau mermaid.live
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyMermaid()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Disalin' : 'Salin Kode'}</span>
            </button>
          </div>
          <pre className="p-6 text-xs font-mono text-slate-100 bg-slate-950 overflow-x-auto max-h-[560px] leading-relaxed">
            {mermaidCode}
          </pre>
        </section>
      )}
    </div>
  );
}

import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ERD_RELATIONSHIPS,
  FUNCTIONAL_DEPENDENCIES,
  RENTAL_DATABASE,
  SCHEMA_TABLES,
  UNF_RECORDS,
} from '../data/rentalDataset';
import {
  ANOMALY_SCENARIOS,
  BCNF_AUDIT_ROWS,
  NORMALIZATION_STAGES,
  PRESENTATION_SLIDES,
  REPO_GAPS_FIXED,
} from '../data/reportContent';
import {
  COMPLEX_QUERIES,
  executeComplexQuery,
  formatIDR,
} from './sqlQueries';

const COLORS = {
  navy: [15, 23, 42] as [number, number, number],
  blue: [29, 78, 216] as [number, number, number],
  slate: [71, 85, 105] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  border: [226, 232, 240] as [number, number, number],
  surface: [248, 250, 252] as [number, number, number],
  codeBg: [241, 245, 249] as [number, number, number],
};

function pdfSafe(input: string): string {
  return input
    .replace(/→/g, '->')
    .replace(/↔/g, '<->')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/[–—]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/·/g, '|')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
}

type DocWithTable = jsPDF & {
  lastAutoTable?: { finalY: number };
};

function getLastY(doc: DocWithTable, fallback: number): number {
  return doc.lastAutoTable?.finalY ?? fallback;
}

function addSectionHeader(
  doc: DocWithTable,
  kicker: string,
  title: string,
  y: number,
): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.blue);
  doc.text(pdfSafe(kicker.toUpperCase()), 14, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(...COLORS.navy);
  doc.text(pdfSafe(title), 14, y + 6.5);

  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.4);
  doc.line(14, y + 9.5, 196, y + 9.5);

  return y + 15;
}

function addParagraph(
  doc: DocWithTable,
  text: string,
  y: number,
  fontSize = 9.5,
  lineHeight = 4.6,
): number {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(...COLORS.slate);
  const lines = doc.splitTextToSize(pdfSafe(text), 182) as string[];
  doc.text(lines, 14, y);
  return y + lines.length * lineHeight + 2;
}

function drawVectorErd(doc: DocWithTable, startY: number): number {
  const boxX = 14;
  const boxW = 182;
  const boxH = 104;

  doc.setFillColor(...COLORS.surface);
  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.3);
  doc.roundedRect(boxX, startY, boxW, boxH, 2, 2, 'FD');

  const scaleX = (boxW - 8) / 1300;
  const scaleY = (boxH - 10) / 870;
  const ox = boxX + 4;
  const oy = startY + 5;

  const tableMap = new Map(SCHEMA_TABLES.map((t) => [t.name, t]));

  // Draw relationship connectors first
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  for (const rel of ERD_RELATIONSHIPS) {
    const from = tableMap.get(rel.fromTable);
    const to = tableMap.get(rel.toTable);
    if (!from || !to) continue;
    const x1 = ox + (from.x + from.width / 2) * scaleX;
    const y1 = oy + (from.y + from.height / 2) * scaleY;
    const x2 = ox + (to.x + to.width / 2) * scaleX;
    const y2 = oy + (to.y + to.height / 2) * scaleY;
    doc.line(x1, y1, x2, y2);
  }

  // Draw entity boxes
  for (const t of SCHEMA_TABLES) {
    const tx = ox + t.x * scaleX;
    const ty = oy + t.y * scaleY;
    const tw = t.width * scaleX;
    const th = t.height * scaleY;

    doc.setFillColor(255, 255, 255);
    const strokeRgb: [number, number, number] =
      t.group === 'Core Transaction' ? COLORS.blue : [148, 163, 184];
    doc.setDrawColor(...strokeRgb);
    doc.setLineWidth(t.group === 'Core Transaction' ? 0.45 : 0.25);
    doc.roundedRect(tx, ty, tw, th, 1, 1, 'FD');

    const hdrFill =
      t.group === 'Core Transaction' ? COLORS.blue : COLORS.navy;
    doc.setFillColor(...hdrFill);
    doc.rect(tx, ty, tw, 3.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.2);
    doc.setTextColor(255, 255, 255);
    doc.text(t.name, tx + 1.2, ty + 2.6);

    doc.setFont('courier', 'normal');
    doc.setFontSize(4.1);
    doc.setTextColor(...COLORS.navy);
    const maxCols = Math.min(t.columns.length, Math.floor((th - 5) / 2.2));
    for (let i = 0; i < maxCols; i++) {
      const col = t.columns[i];
      const tag = col.pk ? 'PK ' : col.fk ? 'FK ' : col.unique ? 'UQ ' : '   ';
      const label = `${tag}${col.name}`;
      doc.text(
        label.length > 23 ? `${label.slice(0, 21)}..` : label,
        tx + 1,
        ty + 6 + i * 2.15,
      );
    }
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...COLORS.muted);
  doc.text(
    "Gambar 4.1 Diagram ERD Crow's Foot RentalHub (11 Entitas). Detail kardinalitas tercantum pada Tabel 4.1 di bawah.",
    14,
    startY + boxH + 4.5,
  );
  return startY + boxH + 9;
}

export function buildReportPdfDocument(): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  }) as DocWithTable;

  // =========================================================================
  // COVER PAGE
  // =========================================================================
  doc.setFillColor(...COLORS.navy);
  doc.rect(0, 0, 210, 12, 'F');
  doc.setFillColor(...COLORS.blue);
  doc.rect(0, 12, 210, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.blue);
  doc.text('LAPORAN PROYEK AKHIR BASIS DATA', 20, 50);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(...COLORS.navy);
  doc.text('RentalHub', 20, 66);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(14);
  doc.setTextColor(...COLORS.slate);
  const subLines = doc.splitTextToSize(
    'Perancangan Basis Data Relasional, Normalisasi UNF hingga 3NF/BCNF, ERD Crow\'s Foot, Implementasi SQL PostgreSQL, dan Justifikasi Arsitektur Database',
    168,
  ) as string[];
  doc.text(subLines, 20, 76);

  doc.setDrawColor(...COLORS.border);
  doc.setLineWidth(0.5);
  doc.line(20, 98, 190, 98);

  // Key metadata grid on cover
  const metaRows = [
    ['Sektor Industri', 'Tourism (Layanan Sewa Mobil & Motor Multi-Cabang)'],
    ['Basis Data Utama', 'PostgreSQL (RDBMS - CP / ACID) + Firebase Auth'],
    ['Repositori Sistem', 'https://github.com/Mumeg/RentalHub'],
    ['Cakupan Skema', '11 Tabel Ternormalisasi (3NF & BCNF) | 4 Query Kompleks'],
    ['Jumlah Data Contoh', '4 Cabang | 8 Unit | 8 Pengguna | 10 Transaksi | 14 Inspeksi'],
  ];
  autoTable(doc, {
    startY: 108,
    margin: { left: 20, right: 20 },
    body: metaRows,
    theme: 'plain',
    styles: { fontSize: 10, cellPadding: 3, textColor: COLORS.navy },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 48, textColor: COLORS.muted },
      1: { cellWidth: 122 },
    },
  });

  // Group member box (ready to fill in)
  const boxY = getLastY(doc, 165) + 18;
  doc.setFillColor(...COLORS.surface);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(20, boxY, 170, 52, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('Disusun oleh Kelompok (Maks. 4 Anggota):', 26, boxY + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...COLORS.slate);
  doc.text('1. Nama / NIM : _______________________________________________', 26, boxY + 19);
  doc.text('2. Nama / NIM : _______________________________________________', 26, boxY + 27);
  doc.text('3. Nama / NIM : _______________________________________________', 26, boxY + 35);
  doc.text('4. Nama / NIM : _______________________________________________', 26, boxY + 43);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text('Dokumen dihasilkan otomatis dari dataset terverifikasi RentalHub | 2026', 20, 276);

  // =========================================================================
  // BAB 1 — DESKRIPSI KASUS & RUMUSAN MASALAH
  // =========================================================================
  doc.addPage();
  let y = addSectionHeader(
    doc,
    'Bab 1 | Sektor Industri: Tourism',
    'Deskripsi Kasus & Rumusan Masalah',
    22,
  );

  y = addParagraph(
    doc,
    'RentalHub adalah platform operasional dan pemesanan penyewaan kendaraan (mobil dan motor) yang melayani empat kota tujuan wisata utama di Indonesia: Jakarta (Sudirman), Bandung (Dago), Bali (Sunset Road), dan Yogyakarta (Malioboro). Pelanggan dapat memilih layanan Self-Drive maupun With Driver, menambahkan fasilitas ekstra (GPS, Child Seat, Asuransi All-Risk, Helm, Antar-Jemput Bandara), serta melakukan pengembalian antar-cabang (one-way rental).',
    y,
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('1.1 Mengapa RentalHub Membutuhkan Basis Data', 14, y + 3);
  y += 7;

  autoTable(doc, {
    startY: y,
    head: [['No', 'Permasalahan Operasional', 'Dampak Tanpa Basis Data Relasional']],
    body: [
      ['01', 'Konflik Jadwal & Double-Booking', 'Unit kendaraan atau driver yang sama berisiko dipesan oleh dua pelanggan secara bersamaan tanpa mekanisme transaksi atomik.'],
      ['02', 'Akurasi Pembayaran & Denda', 'Pembayaran sewa awal, denda keterlambatan, kekurangan BBM, dan biaya kerusakan tercampur sehingga rekonsiliasi keuangan rawan selisih.'],
      ['03', 'Duplikasi & Inkonsistensi KYC', 'Data NIK KTP, nomor SIM, dan nomor WhatsApp diulang pada setiap transaksi sehingga perubahan data mudah tidak sinkron.'],
      ['04', 'Keterputusan Riwayat Perawatan', 'Biaya servis armada tidak terhubung ke transaksi sewa sehingga laba bersih per unit kendaraan tidak dapat dihitung.'],
    ],
    headStyles: { fillColor: COLORS.navy, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.3, textColor: COLORS.slate },
    columnStyles: { 0: { cellWidth: 12, fontStyle: 'bold' }, 1: { cellWidth: 52, fontStyle: 'bold', textColor: COLORS.navy } },
    margin: { left: 14, right: 14 },
  });
  y = getLastY(doc, y + 40) + 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('1.2 Ringkasan Perbaikan dari Repositori Awal', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Komponen', 'Kondisi Awal (Mumeg/RentalHub)', 'Perbaikan pada Paket Final']],
    body: REPO_GAPS_FIXED.map((r) => [
      pdfSafe(r.item),
      pdfSafe(r.before),
      pdfSafe(r.after),
    ]),
    headStyles: { fillColor: COLORS.blue, fontSize: 8.5 },
    bodyStyles: { fontSize: 8, textColor: COLORS.slate },
    columnStyles: { 0: { cellWidth: 44, fontStyle: 'bold', textColor: COLORS.navy } },
    margin: { left: 14, right: 14 },
  });

  // =========================================================================
  // BAB 2 — DATASET UNF, ANOMALI & FUNCTIONAL DEPENDENCIES
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    'Bab 2 | Dataset Mentah & Analisis Ketergantungan',
    'Dataset UNF, Anomali & Functional Dependencies',
    22,
  );

  y = addParagraph(
    doc,
    'Dataset awal dikumpulkan dalam bentuk Un-Normalized Form (UNF) sebagaimana spreadsheet operasional penyewaan kendaraan. Terdapat repeating groups (nilai majemuk dipisah tanda titik koma) pada addons_list, payments_list, inspections_list, dan maintenance_history, serta atribut gabungan non-atomik pada vehicle_info dan service_and_driver.',
    y,
  );

  autoTable(doc, {
    startY: y,
    head: [['Booking', 'Pelanggan', 'Kendaraan (Non-Atomik)', 'Add-ons (Repeating)', 'Pembayaran (Repeating)', 'Total']],
    body: UNF_RECORDS.slice(0, 6).map((r) => [
      r.booking_code,
      pdfSafe(`${r.customer_name}\n${r.nik_ktp}`),
      pdfSafe(`${r.vehicle_info}\n${r.plate_number}`),
      pdfSafe(r.addons_list),
      pdfSafe(r.payments_list),
      formatIDR(r.total_amount),
    ]),
    headStyles: { fillColor: COLORS.navy, fontSize: 7.5 },
    bodyStyles: { fontSize: 6.8, textColor: COLORS.slate, cellPadding: 2 },
    columnStyles: { 0: { cellWidth: 22, fontStyle: 'bold' }, 5: { halign: 'right', cellWidth: 22 } },
    margin: { left: 14, right: 14 },
  });
  y = getLastY(doc, y + 60) + 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('2.1 Daftar Anomali pada Bentuk UNF', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Jenis Anomali', 'Contoh Masalah di Dataset UNF', 'Penyelesaian di 3NF/BCNF']],
    body: ANOMALY_SCENARIOS.map((a) => [
      pdfSafe(a.title),
      pdfSafe(a.problemExample),
      pdfSafe(a.fixIn3NF),
    ]),
    headStyles: { fillColor: COLORS.blue, fontSize: 8.2 },
    bodyStyles: { fontSize: 7.8, textColor: COLORS.slate },
    columnStyles: { 0: { cellWidth: 38, fontStyle: 'bold', textColor: COLORS.navy } },
    margin: { left: 14, right: 14 },
  });

  // FD table on next page for breathing room
  doc.addPage();
  y = addSectionHeader(
    doc,
    'Bab 2 (Lanjutan)',
    'Daftar Functional Dependencies (FD1 - FD11)',
    22,
  );
  autoTable(doc, {
    startY: y,
    head: [['Kode', 'Determinant (X) -> Dependent (Y)', 'Jenis', 'Tabel Tujuan', 'Keterangan']],
    body: FUNCTIONAL_DEPENDENCIES.map((fd) => [
      fd.id,
      pdfSafe(`${fd.determinant} -> ${fd.dependent}`),
      fd.type,
      fd.table,
      pdfSafe(fd.explanation),
    ]),
    headStyles: { fillColor: COLORS.navy, fontSize: 8 },
    bodyStyles: { fontSize: 7.3, textColor: COLORS.slate, cellPadding: 2.3 },
    columnStyles: {
      0: { cellWidth: 11, fontStyle: 'bold', textColor: COLORS.navy },
      1: { cellWidth: 56, font: 'courier', fontSize: 6.5 },
      2: { cellWidth: 20 },
      3: { cellWidth: 33, font: 'courier', fontSize: 6.6 },
    },
    margin: { left: 14, right: 14 },
  });

  // =========================================================================
  // BAB 3 — NORMALISASI UNF -> 3NF & BCNF
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    'Bab 3 | Step-by-Step Normalization',
    'Normalisasi UNF -> 1NF -> 2NF -> 3NF',
    22,
  );

  for (const stage of NORMALIZATION_STAGES) {
    if (y > 225) {
      doc.addPage();
      y = 22;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(pdfSafe(stage.title), 14, y);
    y += 4.5;
    y = addParagraph(doc, stage.summary, y, 8.6, 4);

    autoTable(doc, {
      startY: y,
      head: [['Nama Relasi', 'Primary Key', 'Daftar Atribut']],
      body: stage.tables.map((t) => [t.name, pdfSafe(t.pk), pdfSafe(t.columns)]),
      headStyles: { fillColor: COLORS.navy, fontSize: 7.5 },
      bodyStyles: { fontSize: 6.8, textColor: COLORS.slate, cellPadding: 2 },
      columnStyles: {
        0: { cellWidth: 38, font: 'courier', fontStyle: 'bold', textColor: COLORS.navy },
        1: { cellWidth: 32, font: 'courier', textColor: COLORS.blue },
        2: { font: 'courier', fontSize: 6.5 },
      },
      margin: { left: 14, right: 14 },
    });
    y = getLastY(doc, y + 25) + 7;
  }

  doc.addPage();
  y = addSectionHeader(
    doc,
    'Bab 3 (Lanjutan)',
    'Evaluasi Boyce-Codd Normal Form (BCNF)',
    22,
  );
  y = addParagraph(
    doc,
    'Suatu relasi memenuhi BCNF apabila untuk setiap functional dependency non-trivial X -> Y, maka X merupakan superkey atau candidate key. Tabel berikut membuktikan audit seluruh 11 tabel hasil akhir 3NF:',
    y,
  );

  autoTable(doc, {
    startY: y,
    head: [['Tabel', 'Candidate Key(s)', 'Determinant', 'Status', 'Catatan Desain']],
    body: BCNF_AUDIT_ROWS.map((r) => [
      r.table,
      pdfSafe(r.candidateKeys),
      pdfSafe(r.determinants),
      r.isBcnf ? 'Memenuhi BCNF' : 'Belum',
      pdfSafe(r.note),
    ]),
    headStyles: { fillColor: COLORS.blue, fontSize: 8 },
    bodyStyles: { fontSize: 7.4, textColor: COLORS.slate, cellPadding: 2.3 },
    columnStyles: {
      0: { cellWidth: 36, font: 'courier', fontStyle: 'bold', textColor: COLORS.navy },
      1: { cellWidth: 33, font: 'courier', fontSize: 6.5 },
      2: { cellWidth: 33, font: 'courier', fontSize: 6.5 },
      3: { cellWidth: 24, fontStyle: 'bold', textColor: [21, 128, 61] },
    },
    margin: { left: 14, right: 14 },
  });
  y = getLastY(doc, y + 80) + 8;

  doc.setFillColor(...COLORS.surface);
  doc.setDrawColor(...COLORS.border);
  doc.roundedRect(14, y, 182, 26, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.navy);
  doc.text('Keputusan Desain BCNF:', 18, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.setTextColor(...COLORS.slate);
  const bcnfConclusion = doc.splitTextToSize(
    pdfSafe(
      'Skema 3NF RentalHub (11 tabel) SUDAH MEMENUHI BCNF secara penuh sehingga tidak diperlukan dekomposisi tambahan. Kolom rental_addons.unit_price_at_booking dan rentals.total_amount sengaja disimpan sebagai historical snapshot kontrak saat checkout agar riwayat keuangan masa lalu tetap akurat ketika tarif katalog berubah.',
    ),
    174,
  ) as string[];
  doc.text(bcnfConclusion, 18, y + 13);

  // =========================================================================
  // BAB 4 — ERD & MAPPING SKEMA RELASIONAL
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    "Bab 4 | Crow's Foot ERD & Relational Schema",
    'Diagram ERD Final & Pemetaan Relasional',
    22,
  );
  y = drawVectorErd(doc, y);

  autoTable(doc, {
    startY: y,
    head: [['Entitas Induk (1)', 'Relasi', 'Entitas Anak (N)', 'Kardinalitas', 'Mapping Foreign Key']],
    body: ERD_RELATIONSHIPS.map((rel) => [
      `${rel.fromTable}(${rel.fromColumn})`,
      pdfSafe(rel.label),
      rel.toTable,
      `${rel.fromCard} : ${rel.toCard}`,
      `${rel.toTable}.${rel.toColumn} -> ${rel.fromTable}.${rel.fromColumn}`,
    ]),
    headStyles: { fillColor: COLORS.navy, fontSize: 7.5 },
    bodyStyles: { fontSize: 6.9, textColor: COLORS.slate, cellPadding: 2 },
    columnStyles: {
      0: { font: 'courier', cellWidth: 46 },
      3: { font: 'courier', halign: 'center', cellWidth: 20 },
      4: { font: 'courier', cellWidth: 62 },
    },
    margin: { left: 14, right: 14 },
  });

  // =========================================================================
  // BAB 5 — IMPLEMENTASI SQL (DDL, DML & QUERY KOMPLEKS)
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    'Bab 5 | PostgreSQL DDL, DML & Complex Queries',
    'Implementasi SQL & Hasil Eksekusi Query',
    22,
  );

  y = addParagraph(
    doc,
    'Skrip lengkap DDL (01_schema_ddl.sql), DML (02_seed_dml.sql), dan 4 Query Kompleks (03_complex_queries.sql) disertakan di dalam folder sql/ pada paket ZIP. Tabel di bawah merangkum struktur 11 tabel beserta jumlah baris sampel yang telah diverifikasi:',
    y,
  );

  autoTable(doc, {
    startY: y,
    head: [['Nama Tabel', 'Baris Data', 'Primary / Unique Key', 'Integrity Constraints Utama']],
    body: [
      ['branches', String(RENTAL_DATABASE.branches.length), 'PK: branch_id', 'NOT NULL branch_name, city'],
      ['users', String(RENTAL_DATABASE.users.length), 'PK: user_id | UQ: uid, email, nik_ktp', "CHECK role, verification_status, nik_ktp 16 digit"],
      ['vehicle_categories', String(RENTAL_DATABASE.vehicle_categories.length), 'PK: category_id | UQ: category_name', "CHECK vehicle_type IN ('Mobil','Motor')"],
      ['vehicles', String(RENTAL_DATABASE.vehicles.length), 'PK: vehicle_id | UQ: plate_number', 'FK NOT NULL, CHECK rate > 0, year, seat > 0'],
      ['drivers', String(RENTAL_DATABASE.drivers.length), 'PK: driver_id', 'FK NOT NULL, CHECK license_type, fee >= 0'],
      ['addons', String(RENTAL_DATABASE.addons.length), 'PK: addon_id | UQ: addon_name', "CHECK pricing_type, price >= 0"],
      ['rentals', String(RENTAL_DATABASE.rentals.length), 'PK: rental_id | UQ: booking_code', 'CHECK end > start, service_type <-> driver_id'],
      ['rental_addons', String(RENTAL_DATABASE.rental_addons.length), 'PK: rental_addon_id | UQ(rental_id, addon_id)', 'ON DELETE CASCADE, CHECK quantity > 0'],
      ['payments', String(RENTAL_DATABASE.payments.length), 'PK: payment_id', 'CHECK channel, amount_paid > 0, penalty >= 0'],
      ['inspections', String(RENTAL_DATABASE.inspections.length), 'PK: inspection_id | UQ(rental_id, stage)', 'CHECK fuel 0..100, late_hours >= 0, damage >= 0'],
      ['maintenance_logs', String(RENTAL_DATABASE.maintenance_logs.length), 'PK: log_id', 'FK NOT NULL, CHECK cost >= 0, target_odo >= 0'],
    ],
    headStyles: { fillColor: COLORS.navy, fontSize: 7.7 },
    bodyStyles: { fontSize: 7.1, textColor: COLORS.slate, cellPadding: 2.1 },
    columnStyles: {
      0: { font: 'courier', fontStyle: 'bold', textColor: COLORS.navy, cellWidth: 34 },
      1: { halign: 'right', cellWidth: 16, font: 'courier' },
      2: { cellWidth: 56, font: 'courier', fontSize: 6.5 },
    },
    margin: { left: 14, right: 14 },
  });

  // Render all 4 Complex Queries + Actual Verified Results
  for (const q of COMPLEX_QUERIES) {
    doc.addPage();
    y = addSectionHeader(doc, 'Bab 5 (Lanjutan) | Query Kompleks', q.title, 22);
    y = addParagraph(doc, `Pertanyaan Bisnis: ${q.businessQuestion}`, y, 8.8, 4.2);

    const sqlLines = pdfSafe(q.sql).split('\n');
    const codeHeight = Math.min(sqlLines.length * 3.1 + 6, 130);
    doc.setFillColor(...COLORS.codeBg);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(14, y, 182, codeHeight, 1.5, 1.5, 'FD');

    doc.setFont('courier', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(...COLORS.navy);
    doc.text(sqlLines.slice(0, Math.floor((codeHeight - 4) / 3.1)), 17, y + 4.5);
    y += codeHeight + 7;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLORS.navy);
    doc.text('Hasil Eksekusi Terverifikasi:', 14, y);
    y += 3;

    const result = executeComplexQuery(q.id, RENTAL_DATABASE);
    autoTable(doc, {
      startY: y,
      head: [result.columns],
      body: result.rows.map((row) =>
        result.columns.map((col) => {
          const val = row[col];
          if (typeof val === 'number') {
            if (result.currencyColumns?.includes(col)) return formatIDR(val);
            if (result.percentColumns?.includes(col)) return `${val}%`;
            return val.toLocaleString('id-ID');
          }
          return pdfSafe(String(val ?? 'NULL'));
        }),
      ),
      headStyles: { fillColor: COLORS.blue, fontSize: 5.8, cellPadding: 1.5, overflow: 'visible' },
      bodyStyles: { fontSize: 6.0, textColor: COLORS.navy, font: 'courier', cellPadding: 1.5 },
      margin: { left: 12, right: 12 },
    });
  }

  // =========================================================================
  // BAB 6 — JUSTIFIKASI TIPE DATABASE
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    'Bab 6 | CAP Theorem, ACID vs BASE & Selection Framework',
    'Justifikasi Pemilihan Tipe Database',
    22,
  );

  y = addParagraph(
    doc,
    'RentalHub memilih PostgreSQL (RDBMS) sebagai basis data transaksional utama (source of truth), dikombinasikan secara minimal dengan Firebase Authentication untuk layanan identitas/OAuth (arsitektur hybrid ringan). Pemilihan ini didasarkan pada kebutuhan konsistensi kuat (CP pada CAP Theorem) dan transaksi ACID penuh guna mencegah double-booking serta menjaga keakuratan catatan pembayaran dan denda.',
    y,
  );

  autoTable(doc, {
    startY: y,
    head: [['Kriteria', 'PostgreSQL (Dipilih)', 'Document NoSQL (MongoDB)', 'Key-Value (Redis)', 'Vector DB']],
    body: [
      ['Struktur Data', 'Relasi 11 entitas terstruktur & FK ketat', 'Dokumen JSON fleksibel', 'Key-value in-memory', 'Embedding vektor AI'],
      ['Transaksi', 'ACID penuh & rollback otomatis', 'Multi-dokumen lebih berat', 'Atomik per key', 'Eventual consistency'],
      ['Anti Double-Booking', 'Sangat baik (lock, UNIQUE, CHECK)', 'Perlu locking aplikasi', 'Lock sementara saja', 'Tidak mendukung'],
      ['Query Analitik', 'SQL: JOIN, CTE, Window Functions', 'Aggregation pipeline', 'Sangat terbatas', 'Fokus similarity k-NN'],
      ['Skalabilitas', 'Vertical + indeks + read replica', 'Sharding horizontal mudah', 'Sub-ms cache/session', 'Jutaan vektor'],
    ],
    headStyles: { fillColor: COLORS.navy, fontSize: 7.7 },
    bodyStyles: { fontSize: 7.4, textColor: COLORS.slate },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: COLORS.navy, cellWidth: 30 },
      1: { fontStyle: 'bold', textColor: COLORS.blue, cellWidth: 42 },
    },
    margin: { left: 14, right: 14 },
  });
  y = getLastY(doc, y + 60) + 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('6.1 Database Selection Framework & Trade-Off ACID vs BASE', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Langkah', 'Dimensi Evaluasi', 'Analisis pada RentalHub', 'Keputusan']],
    body: [
      ['01', 'Stabilitas Skema', 'Struktur cabang, kendaraan, KYC, sewa, pembayaran & inspeksi terdefinisi jelas.', 'RDBMS'],
      ['02', 'CAP Theorem', 'Mencegah double-booking (Consistency) lebih krusial daripada menulis saat partisi.', 'CP (Strong Consistency)'],
      ['03', 'Model Transaksi', 'Checkout mengubah rentals, rental_addons, vehicles, dan drivers sekaligus.', 'ACID (Bukan BASE)'],
      ['04', 'Pola Query', 'Laporan laba rugi unit & peringkat cabang memerlukan multi-table JOIN dan window.', 'SQL + Window'],
      ['05', 'Polyglot Minimal', 'Autentikasi OAuth Google didelegasikan ke layanan terkelola agar aman & cepat.', 'PostgreSQL + Firebase Auth'],
    ],
    headStyles: { fillColor: COLORS.blue, fontSize: 8 },
    bodyStyles: { fontSize: 7.8, textColor: COLORS.slate },
    columnStyles: { 0: { cellWidth: 16, fontStyle: 'bold' }, 3: { cellWidth: 38, fontStyle: 'bold', textColor: COLORS.navy } },
    margin: { left: 14, right: 14 },
  });

  // =========================================================================
  // BAB 7 — KESIMPULAN & OUTLINE PRESENTASI
  // =========================================================================
  doc.addPage();
  y = addSectionHeader(
    doc,
    'Bab 7 | Penutup & Lampiran',
    'Kesimpulan & Outline Presentasi (10 Slide)',
    22,
  );

  y = addParagraph(
    doc,
    'Perancangan basis data RentalHub berhasil mentransformasi data spreadsheet operasional mentah (UNF) yang sarat redundansi dan anomali menjadi skema relasional 11 tabel yang memenuhi 3NF sekaligus BCNF. Penambahan sinkronisasi kolom uid dan tabel maintenance_logs, pemecahan kolom brand/model, pencatatan unit_price_at_booking sebagai historical snapshot, penerapan CHECK constraints domain, populasi data contoh terukur, serta demonstrasi 4 query analitik kompleks memastikan sistem siap mendukung operasional penyewaan kendaraan multi-cabang secara konsisten, akurat, dan dapat diaudit.',
    y,
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...COLORS.navy);
  doc.text('Lampiran: Outline Presentasi & Demo Sistem', 14, y + 4);
  y += 8;

  autoTable(doc, {
    startY: y,
    head: [['Slide', 'Judul Slide', 'Pokok Bahasan Utama']],
    body: PRESENTATION_SLIDES.map((s) => [
      s.slide,
      pdfSafe(s.title),
      pdfSafe(s.content),
    ]),
    headStyles: { fillColor: COLORS.navy, fontSize: 8.2 },
    bodyStyles: { fontSize: 8, textColor: COLORS.slate },
    columnStyles: {
      0: { cellWidth: 14, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: 52, fontStyle: 'bold', textColor: COLORS.navy },
    },
    margin: { left: 14, right: 14 },
  });

  // =========================================================================
  // RUNNING HEADERS & FOOTERS (SKIP COVER PAGE)
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text('RentalHub - Laporan Proyek Akhir Basis Data', 14, 11);
    doc.text('PostgreSQL | 3NF/BCNF', 196, 11, { align: 'right' });
    doc.setDrawColor(...COLORS.border);
    doc.setLineWidth(0.25);
    doc.line(14, 13.5, 196, 13.5);

    doc.line(14, 285, 196, 285);
    doc.text('Sektor Industri: Tourism | github.com/Mumeg/RentalHub', 14, 290);
    doc.text(`Halaman ${p} dari ${totalPages}`, 196, 290, { align: 'right' });
  }

  return doc;
}

export function generateReportPdfArrayBuffer(): ArrayBuffer {
  const doc = buildReportPdfDocument();
  return doc.output('arraybuffer');
}

export function downloadReportPdf(filename = 'Laporan_RentalHub_DB.pdf'): void {
  const doc = buildReportPdfDocument();
  doc.save(filename);
}

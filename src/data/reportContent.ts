export interface ChecklistItem {
  id: string;
  number: string;
  requirement: string;
  statusInRepo: 'Ada' | 'Parsial' | 'Baru Dilengkapi';
  whereToFind: string;
}

export const ASSIGNMENT_CHECKLIST: ChecklistItem[] = [
  {
    id: 'c1',
    number: '1-2',
    requirement: 'Kelompok maks. 4 orang & pemilihan studi kasus (RentalHub)',
    statusInRepo: 'Ada',
    whereToFind: 'Bab 1 & README.md',
  },
  {
    id: 'c3',
    number: '3',
    requirement: 'Keterkaitan sektor industri (Tourism — Sewa Kendaraan)',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 1: Kasus & Checklist',
  },
  {
    id: 'c4',
    number: '4-5',
    requirement: 'Penentuan dataset unik RentalHub (4 cabang, 8 unit, 10 transaksi)',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 2 & 02_seed_dml.sql',
  },
  {
    id: 'c6',
    number: '6',
    requirement: 'Dataset awal dalam bentuk Un-Normalized Form (UNF)',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 2: Dataset UNF & Anomali',
  },
  {
    id: 'c7',
    number: '7',
    requirement: 'Identifikasi anomali (Insert/Update/Delete) & Functional Dependencies',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 2: Dataset UNF & Anomali',
  },
  {
    id: 'c8',
    number: '8',
    requirement: 'Normalisasi bertahap dari UNF → 1NF → 2NF → 3NF',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 3: Normalisasi & BCNF',
  },
  {
    id: 'c9',
    number: '9',
    requirement: 'Evaluasi BCNF dan alasan keputusan desain',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 3: Evaluasi BCNF',
  },
  {
    id: 'c10',
    number: '10',
    requirement: "ERD (Crow's Foot) berdasarkan hasil akhir 3NF/BCNF",
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 4: ERD & Relational Schema',
  },
  {
    id: 'c11',
    number: '11',
    requirement: 'Mapping ke skema relasional & SQL CREATE TABLE + constraints',
    statusInRepo: 'Parsial',
    whereToFind: 'Bab 5: 01_schema_ddl.sql (sudah disinkronkan)',
  },
  {
    id: 'c12a',
    number: '12a',
    requirement: 'Populasi data contoh menggunakan SQL INSERT INTO',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 5: 02_seed_dml.sql',
  },
  {
    id: 'c12b',
    number: '12b',
    requirement: 'Query kompleks (JOIN + CTE/Subquery + Aggregate/Window)',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 5: 03_complex_queries.sql (4 query)',
  },
  {
    id: 'c13',
    number: '13',
    requirement: 'Justifikasi tipe database (CAP theorem, ACID vs BASE, framework)',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 6: Justifikasi Database',
  },
  {
    id: 'c14',
    number: '14-15',
    requirement: 'Draf laporan Bab 1–7, outline presentasi & README repo',
    statusInRepo: 'Baru Dilengkapi',
    whereToFind: 'Bab 7: Kesimpulan & Laporan',
  },
];

export const REPO_GAPS_FIXED = [
  {
    item: 'Sinkronisasi DDL & Drizzle schema.ts',
    before: 'Tabel maintenance_logs dan kolom users.uid hilang di file .sql awal; CHECK constraint hilang di schema.ts.',
    after: '01_schema_ddl.sql menyatukan seluruh 11 tabel beserta kolom uid dan constraint ketat.',
  },
  {
    item: 'Atomisitas 1NF & Historical Price Snapshot',
    before: 'Kolom brand_model digabung dan rental_addons belum menyimpan unit_price_at_booking.',
    after: 'brand & model dipisah untuk 1NF ketat; unit_price_at_booking ditambahkan agar harga transaksi lama tetap akurat.',
  },
  {
    item: 'Integrity Constraints Domain',
    before: 'FK di .sql tanpa NOT NULL; belum ada validasi rentang tanggal, BBM 0–100%, quantity > 0, dan aturan service_type ↔ driver_id.',
    after: 'Seluruh constraint domain dan UNIQUE komposit (rental_id, stage) & (rental_id, addon_id) telah diterapkan.',
  },
  {
    item: 'DML Seed Data & Query Kompleks',
    before: 'Tidak ada INSERT sample data dan tidak ada query SQL JOIN/CTE/Window (masih Map JS di repository.ts).',
    after: 'Tersedia 02_seed_dml.sql lengkap (11 tabel) dan 03_complex_queries.sql berisi 4 query analitik terverifikasi.',
  },
  {
    item: 'Dokumentasi Laporan & Presentasi',
    before: 'Tidak ada dataset UNF, analisis anomali, normalisasi, ERD, justifikasi database, maupun README.md.',
    after: 'Seluruh materi Bab 1–7, ERD Mermaid, README.md, dan outline presentasi siap diunduh.',
  },
];

export interface AnomalyScenario {
  id: 'insert' | 'update' | 'delete';
  title: string;
  shortDesc: string;
  problemExample: string;
  impactBefore: Array<{ field: string; value: string }>;
  fixIn3NF: string;
}

export const ANOMALY_SCENARIOS: AnomalyScenario[] = [
  {
    id: 'insert',
    title: 'Insertion Anomaly (Anomali Penyisipan)',
    shortDesc:
      'Data master tidak bisa ditambahkan tanpa harus membuat transaksi penyewaan terlebih dahulu.',
    problemExample:
      'Cabang baru di Surabaya atau armada baru "Toyota Raize GR" belum pernah disewa pelanggan. Pada tabel UNF yang berpusat pada booking_code (NOT NULL), unit atau cabang baru tidak dapat disimpan kecuali memalsukan baris booking fiktif.',
    impactBefore: [
      { field: 'booking_code', value: 'NULL (melanggar PK!)' },
      { field: 'vehicle_info', value: 'Toyota Raize GR 2025' },
      { field: 'pickup_branch', value: 'RentalHub Tunjungan, Surabaya' },
      { field: 'total_amount', value: 'Rp0 (transaksi tidak nyata)' },
    ],
    fixIn3NF:
      'Entitas branches, vehicles, drivers, dan addons dipisahkan menjadi tabel master mandiri. Cabang atau unit baru bisa di-INSERT kapan saja tanpa bergantung pada tabel rentals.',
  },
  {
    id: 'update',
    title: 'Update Anomaly (Anomali Pembaruan)',
    shortDesc:
      'Perubahan satu informasi harus diulang di banyak baris, rawan inkonsistensi data.',
    problemExample:
      'Tarif harian Yamaha NMAX (DK 4521 RHA) naik dari Rp160.000 menjadi Rp185.000, atau pelanggan Andi Wijaya mengganti nomor WhatsApp. Pada tabel UNF, perubahan harus dilakukan pada semua baris transaksi (RH-2026-001, RH-2026-004, RH-2026-010). Jika satu baris terlewat, muncul dua nomor telepon berbeda untuk orang yang sama.',
    impactBefore: [
      { field: 'RH-2026-001 (Andi Wijaya)', value: 'WA: 081299990000 (sudah diubah)' },
      { field: 'RH-2026-004 (Andi Wijaya)', value: 'WA: 081234567801 (terlewat — bentrok!)' },
      { field: 'Dampak bisnis', value: 'Inspektor menghubungi nomor lama saat penjemputan.' },
    ],
    fixIn3NF:
      'Nomor WhatsApp hanya disimpan satu kali pada tabel users (user_id = 4), dan tarif katalog hanya satu kali di vehicles (vehicle_id = 5). Harga transaksi lama tetap aman karena disimpan sebagai snapshot pada rentals.total_amount dan rental_addons.unit_price_at_booking.',
  },
  {
    id: 'delete',
    title: 'Deletion Anomaly (Anomali Penghapusan)',
    shortDesc:
      'Menghapus satu baris transaksi secara tidak sengaja ikut melenyapkan informasi penting lain.',
    problemExample:
      'Transaksi RH-2026-005 (satu-satunya transaksi Honda Beat Deluxe AB 5319 RHY) dibatalkan dan dihapus. Pada tabel UNF, seluruh catatan spesifikasi kendaraan Honda Beat Deluxe, tarif Rp95.000/hari, dan profil pelanggan Dimas Nugroho ikut hilang permanen dari sistem.',
    impactBefore: [
      { field: 'Aksi', value: 'DELETE FROM unf_rentals WHERE booking_code = \'RH-2026-005\'' },
      { field: 'Data yang ikut hilang', value: 'Spesifikasi Honda Beat Deluxe (AB 5319 RHY)' },
      { field: 'Data yang ikut hilang', value: 'Data KYC & SIM pelanggan Dimas Nugroho' },
    ],
    fixIn3NF:
      'Menghapus atau membatalkan baris pada tabel rentals tidak memengaruhi keberadaan data kendaraan di vehicles maupun data pelanggan di users (menggunakan status Cancelled untuk menjaga jejak audit).',
  },
];

export const NORMALIZATION_STAGES = [
  {
    id: 'UNF' as const,
    label: 'UNF',
    title: 'Un-Normalized Form (UNF)',
    summary:
      'Satu tabel datar menyerupai spreadsheet operasional. Masih mengandung repeating groups (banyak add-on, banyak pembayaran, dua tahap inspeksi, dan banyak log servis dalam satu sel) serta atribut non-atomik seperti vehicle_info dan service_and_driver.',
    actions: [
      'Terdapat sel multi-nilai dipisah tanda titik koma (;) pada addons_list, payments_list, inspections_list, dan maintenance_history.',
      'Data gabungan seperti "Toyota Innova Zenix 2.0 G (2024, Automatic, 7 kursi)" melanggar atomisitas atribut.',
      'Terjadi redundansi berat pada data cabang, pelanggan, kendaraan, dan driver.',
    ],
    tables: [
      {
        name: 'rental_spreadsheet_unf',
        pk: 'booking_code',
        columns:
          'booking_code, customer_name, customer_email, nik_ktp, sim_number, whatsapp, vehicle_info, plate_number, category, daily_rate, pickup_branch, return_branch, service_and_driver, period, {addons_list}, {payments_list}, {inspections_list}, {maintenance_history}, total_amount, rental_status',
      },
    ],
  },
  {
    id: '1NF' as const,
    label: '1NF',
    title: 'First Normal Form (1NF)',
    summary:
      'Menghilangkan seluruh repeating groups dan memastikan setiap sel hanya menyimpan satu nilai atomik. Atribut gabungan (vehicle_info, pickup_branch, category, period, service_and_driver) dipecah menjadi kolom tunggal yang jelas, termasuk memisahkan brand dan model.',
    actions: [
      'Setiap kombinasi transaksi dan add-on menjadi baris atomik dengan composite key (booking_code, addon_id).',
      'Data berulang pembayaran (payments), inspeksi (inspections), dan perawatan (maintenance_logs) dipisahkan menjadi relasi tersendiri agar tidak menghasilkan perkalian silang (Cartesian explosion).',
      'Memecah brand_model menjadi brand dan model agar memenuhi prinsip atomisitas 1NF.',
    ],
    tables: [
      {
        name: 'rentals_1nf',
        pk: 'booking_code, addon_id',
        columns:
          'booking_code (PK), addon_id (PK), addon_name, pricing_type, addon_price, quantity, unit_price_at_booking, subtotal, user_id, full_name, email, nik_ktp, sim_number, whatsapp_number, vehicle_id, branch_id, branch_name, city, address, category_id, category_name, vehicle_type, brand, model, plate_number, production_year, transmission, seat_capacity, daily_rate, driver_id, driver_name, license_type, daily_fee, service_type, start_datetime, end_datetime, total_amount, rental_status',
      },
      {
        name: 'payments_1nf',
        pk: 'payment_id',
        columns:
          'payment_id (PK), booking_code, payment_channel, amount_paid, penalty_amount, proof_file_url, payment_status, paid_at',
      },
      {
        name: 'inspections_1nf',
        pk: 'rental_id, stage',
        columns:
          'inspection_id, rental_id (PK), stage (PK), inspector_id, inspector_name, odometer_reading, fuel_percentage, condition_notes, late_hours, damage_fee, inspected_at',
      },
      {
        name: 'maintenance_logs_1nf',
        pk: 'log_id',
        columns:
          'log_id (PK), vehicle_id, plate_number, service_type, cost, target_odometer, notes, serviced_at',
      },
    ],
  },
  {
    id: '2NF' as const,
    label: '2NF',
    title: 'Second Normal Form (2NF)',
    summary:
      'Menghilangkan seluruh Partial Dependency (ketergantungan atribut non-kunci hanya pada sebagian dari composite primary key). Karena rentals_1nf memiliki PK komposit (booking_code, addon_id), semua atribut yang hanya bergantung pada booking_code atau hanya pada addon_id harus dipisahkan.',
    actions: [
      'FD7: addon_id → addon_name, pricing_type, price dipisahkan ke tabel addons.',
      'FD8: (rental_id, addon_id) → quantity, unit_price_at_booking, subtotal tetap di tabel asosiasi rental_addons.',
      'Atribut transaksi yang hanya bergantung pada booking_code dipindahkan ke tabel rentals_2nf.',
      'inspector_name yang hanya bergantung pada inspector_id (bukan kombinasi rental_id, stage) dihapus dari inspections dan dirujuk via FK.',
    ],
    tables: [
      {
        name: 'rentals_2nf',
        pk: 'rental_id',
        columns:
          'rental_id (PK), booking_code, user_id, full_name, email, nik_ktp, vehicle_id, branch_id, branch_name, city, category_id, category_name, vehicle_type, brand, model, plate_number, daily_rate, driver_id, driver_name, daily_fee, pickup_branch_id, return_branch_id, service_type, start_datetime, end_datetime, total_amount, rental_status',
      },
      {
        name: 'addons',
        pk: 'addon_id',
        columns: 'addon_id (PK), addon_name, pricing_type, price',
      },
      {
        name: 'rental_addons',
        pk: 'rental_addon_id',
        columns:
          'rental_addon_id (PK), rental_id (FK), addon_id (FK), quantity, unit_price_at_booking, subtotal [UNIQUE(rental_id, addon_id)]',
      },
      {
        name: 'payments',
        pk: 'payment_id',
        columns:
          'payment_id (PK), rental_id (FK), payment_channel, amount_paid, penalty_amount, proof_file_url, payment_status, paid_at',
      },
      {
        name: 'inspections',
        pk: 'inspection_id',
        columns:
          'inspection_id (PK), rental_id (FK), inspector_id (FK), stage, odometer_reading, fuel_percentage, condition_notes, late_hours, damage_fee, inspected_at [UNIQUE(rental_id, stage)]',
      },
      {
        name: 'maintenance_logs_2nf',
        pk: 'log_id',
        columns:
          'log_id (PK), vehicle_id, plate_number, service_type, cost, target_odometer, notes, serviced_at',
      },
    ],
  },
  {
    id: '3NF' as const,
    label: '3NF',
    title: 'Third Normal Form (3NF)',
    summary:
      'Menghilangkan seluruh Transitive Dependency (atribut non-kunci yang bergantung pada atribut non-kunci lain). Menghasilkan 11 tabel akhir yang bersih, bebas redundansi, dan saling terhubung menggunakan Foreign Key.',
    actions: [
      'rental_id → user_id → full_name, email, nik_ktp, ... dipisahkan ke tabel users.',
      'rental_id → vehicle_id → brand, model, daily_rate, ... dipisahkan ke tabel vehicles.',
      'vehicle_id → category_id → category_name, vehicle_type dipisahkan ke tabel vehicle_categories.',
      'branch_id → branch_name, city, address dipisahkan ke tabel branches (dirujuk oleh vehicles, drivers, dan pickup/return pada rentals).',
      'rental_id → driver_id → driver_name, license_type, daily_fee dipisahkan ke tabel drivers.',
      'plate_number dihapus dari maintenance_logs karena sudah terwakili oleh FK vehicle_id.',
    ],
    tables: [
      { name: 'branches', pk: 'branch_id', columns: 'branch_id (PK), branch_name, city, address' },
      { name: 'users', pk: 'user_id', columns: 'user_id (PK), uid (UQ), full_name, email (UQ), password_hash, whatsapp_number, nik_ktp (UQ), sim_number, role, verification_status, ktp_file_url, sim_file_url' },
      { name: 'vehicle_categories', pk: 'category_id', columns: 'category_id (PK), category_name (UQ), vehicle_type' },
      { name: 'vehicles', pk: 'vehicle_id', columns: 'vehicle_id (PK), branch_id (FK), category_id (FK), brand, model, plate_number (UQ), production_year, transmission, seat_capacity, current_odometer, daily_rate, deposit_amount, overtime_rate_per_hour, status' },
      { name: 'drivers', pk: 'driver_id', columns: 'driver_id (PK), branch_id (FK), driver_name, license_type, daily_fee, status' },
      { name: 'addons', pk: 'addon_id', columns: 'addon_id (PK), addon_name (UQ), pricing_type, price' },
      { name: 'rentals', pk: 'rental_id', columns: 'rental_id (PK), booking_code (UQ), user_id (FK), vehicle_id (FK), pickup_branch_id (FK), return_branch_id (FK), driver_id (FK NULL), service_type, start_datetime, end_datetime, total_amount, rental_status' },
      { name: 'rental_addons', pk: 'rental_addon_id', columns: 'rental_addon_id (PK), rental_id (FK), addon_id (FK), quantity, unit_price_at_booking, subtotal' },
      { name: 'payments', pk: 'payment_id', columns: 'payment_id (PK), rental_id (FK), payment_channel, amount_paid, penalty_amount, proof_file_url, payment_status, paid_at' },
      { name: 'inspections', pk: 'inspection_id', columns: 'inspection_id (PK), rental_id (FK), inspector_id (FK), stage, odometer_reading, fuel_percentage, condition_notes, late_hours, damage_fee, inspected_at' },
      { name: 'maintenance_logs', pk: 'log_id', columns: 'log_id (PK), vehicle_id (FK), service_type, cost, target_odometer, notes, serviced_at' },
    ],
  },
];

export const BCNF_AUDIT_ROWS = [
  { table: 'branches', candidateKeys: 'branch_id', determinants: 'branch_id', isBcnf: true, note: 'Satu-satunya determinant adalah PK.' },
  { table: 'users', candidateKeys: 'user_id, uid, email, nik_ktp', determinants: 'user_id, uid, email, nik_ktp', isBcnf: true, note: 'Seluruh atribut unik merupakan candidate key.' },
  { table: 'vehicle_categories', candidateKeys: 'category_id, category_name', determinants: 'category_id, category_name', isBcnf: true, note: 'Tidak ada determinant non-kunci.' },
  { table: 'vehicles', candidateKeys: 'vehicle_id, plate_number', determinants: 'vehicle_id, plate_number', isBcnf: true, note: 'Dengan asumsi tarif dan kapasitas bergantung pada konfigurasi/tahun masing-masing unit armada (model saja tidak menentukan daily_rate).' },
  { table: 'drivers', candidateKeys: 'driver_id', determinants: 'driver_id', isBcnf: true, note: 'Seluruh atribut bergantung langsung pada driver_id.' },
  { table: 'addons', candidateKeys: 'addon_id, addon_name', determinants: 'addon_id, addon_name', isBcnf: true, note: 'Kedua determinant adalah candidate key.' },
  { table: 'rentals', candidateKeys: 'rental_id, booking_code', determinants: 'rental_id, booking_code', isBcnf: true, note: 'total_amount adalah historical snapshot kontrak saat checkout, bukan FD dari tarif berjalan.' },
  { table: 'rental_addons', candidateKeys: 'rental_addon_id, (rental_id, addon_id)', determinants: 'rental_addon_id, (rental_id, addon_id)', isBcnf: true, note: 'unit_price_at_booking mengunci harga saat transaksi sehingga tidak melanggar BCNF terhadap addons.price.' },
  { table: 'payments', candidateKeys: 'payment_id', determinants: 'payment_id', isBcnf: true, note: 'Determinant tunggal adalah PK.' },
  { table: 'inspections', candidateKeys: 'inspection_id, (rental_id, stage)', determinants: 'inspection_id, (rental_id, stage)', isBcnf: true, note: 'UNIQUE(rental_id, stage) menjadikan kombinasi keduanya candidate key.' },
  { table: 'maintenance_logs', candidateKeys: 'log_id', determinants: 'log_id', isBcnf: true, note: 'Determinant tunggal adalah PK.' },
];

export const PRESENTATION_SLIDES = [
  { slide: '01', title: 'Sampul & Identitas Kelompok', content: 'RentalHub — Sistem Basis Data Penyewaan Kendaraan (Sektor Tourism), nama & NIM anggota (maks. 4 orang).' },
  { slide: '02', title: 'Studi Kasus & Masalah Bisnis', content: 'Mengapa spreadsheet manual gagal untuk operasional multi-cabang: risiko double-booking, kehilangan riwayat denda, dan inkonsistensi KYC.' },
  { slide: '03', title: 'Dataset UNF & Anomali', content: 'Cuplikan tabel UNF (repeating groups), demonstrasi nyata Insertion/Update/Deletion Anomaly, dan ringkasan 11 Functional Dependencies.' },
  { slide: '04', title: 'Proses Normalisasi (UNF → 3NF)', content: 'Tahap 1NF (atomisitas brand/model), 2NF (pemisahan partial dependency rental_addons), 3NF (11 tabel bersih tanpa transitive dependency).' },
  { slide: '05', title: 'Evaluasi BCNF', content: 'Bukti bahwa seluruh determinant pada ke-11 tabel adalah candidate key, plus catatan desain historical snapshot harga.' },
  { slide: '06', title: "ERD (Crow's Foot) & Mapping", content: 'Diagram relasi 11 tabel termasuk self-branch pickup/return, relasi M:N rental_addons, dan konversi ke skema relasional.' },
  { slide: '07', title: 'Implementasi SQL (DDL & DML)', content: 'CREATE TABLE dengan PK, FK, UNIQUE, CHECK, DEFAULT, serta populasi data realistis 4 cabang.' },
  { slide: '08', title: 'Demonstrasi Query Kompleks', content: 'Demo 4 query PostgreSQL (JOIN + CTE + Aggregate & Window Functions: RANK, SUM OVER, DENSE_RANK).' },
  { slide: '09', title: 'Justifikasi Database (CAP & ACID)', content: 'Alasan memilih PostgreSQL (RDBMS, CP/ACID) dibanding NoSQL/Vector, serta kombinasi hybrid dengan Firebase Auth.' },
  { slide: '10', title: 'Live Demo Aplikasi & Kesimpulan', content: 'Alur end-to-end: Katalog → Booking → Pembayaran → Inspeksi Pengembalian → Rekap Operasional.' },
];

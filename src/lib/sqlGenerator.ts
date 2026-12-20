import { RENTAL_DATABASE } from '../data/rentalDataset';
import {
  ANOMALY_SCENARIOS,
  BCNF_AUDIT_ROWS,
  NORMALIZATION_STAGES,
  PRESENTATION_SLIDES,
} from '../data/reportContent';
import type { RentalDatabase } from '../types/database';
import { COMPLEX_QUERIES } from './sqlQueries';

function sqlStr(val: string | null): string {
  if (val === null) return 'NULL';
  return `'${val.replace(/'/g, "''")}'`;
}

export function generateSchemaDdlSql(): string {
  return `-- =============================================================================
-- RentalHub — PostgreSQL DDL (Synchronized & Hardened 3NF/BCNF Schema)
-- Sektor Industri: Tourism (Layanan Sewa Mobil & Motor Multi-Cabang)
-- Perbaikan dari RentalHub_FINPRO_DB_0cdcee51.sql & src/db/schema.ts:
--   1. Menambahkan tabel maintenance_logs & kolom users.uid (sinkron Drizzle ORM)
--   2. Memecah brand_model menjadi brand & model (atomisitas 1NF ketat)
--   3. Menambahkan unit_price_at_booking pada rental_addons (snapshot historis)
--   4. Memperketat NOT NULL pada FK wajib, UNIQUE komposit, dan domain CHECK
-- =============================================================================

DROP TABLE IF EXISTS maintenance_logs CASCADE;
DROP TABLE IF EXISTS inspections CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS rental_addons CASCADE;
DROP TABLE IF EXISTS rentals CASCADE;
DROP TABLE IF EXISTS addons CASCADE;
DROP TABLE IF EXISTS drivers CASCADE;
DROP TABLE IF EXISTS vehicles CASCADE;
DROP TABLE IF EXISTS vehicle_categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS branches CASCADE;

CREATE TABLE branches (
    branch_id   SERIAL PRIMARY KEY,
    branch_name VARCHAR(100) NOT NULL,
    city        VARCHAR(50)  NOT NULL,
    address     TEXT
);

CREATE TABLE users (
    user_id             SERIAL PRIMARY KEY,
    uid                 TEXT UNIQUE,
    full_name           VARCHAR(100) NOT NULL,
    email               VARCHAR(100) UNIQUE NOT NULL,
    password_hash       VARCHAR(255) NOT NULL,
    whatsapp_number     VARCHAR(20)  NOT NULL DEFAULT '',
    nik_ktp             VARCHAR(16)  UNIQUE CHECK (nik_ktp IS NULL OR nik_ktp ~ '^[0-9]{16}$'),
    sim_number          VARCHAR(20),
    role                VARCHAR(20)  NOT NULL DEFAULT 'Customer'
                        CHECK (role IN ('Customer', 'Admin', 'Inspector')),
    verification_status VARCHAR(20)  NOT NULL DEFAULT 'Pending'
                        CHECK (verification_status IN ('Pending', 'Verified', 'Rejected')),
    ktp_file_url        TEXT,
    sim_file_url        TEXT
);

CREATE TABLE vehicle_categories (
    category_id   SERIAL PRIMARY KEY,
    category_name VARCHAR(50) UNIQUE NOT NULL,
    vehicle_type  VARCHAR(20) NOT NULL CHECK (vehicle_type IN ('Mobil', 'Motor'))
);

CREATE TABLE vehicles (
    vehicle_id             SERIAL PRIMARY KEY,
    branch_id              INT NOT NULL REFERENCES branches(branch_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    category_id            INT NOT NULL REFERENCES vehicle_categories(category_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    brand                  VARCHAR(50) NOT NULL,
    model                  VARCHAR(80) NOT NULL,
    plate_number           VARCHAR(20) UNIQUE NOT NULL,
    production_year        INT NOT NULL CHECK (production_year BETWEEN 2000 AND 2030),
    transmission           VARCHAR(20) NOT NULL CHECK (transmission IN ('Manual', 'Automatic')),
    seat_capacity          INT NOT NULL CHECK (seat_capacity > 0),
    current_odometer       INT NOT NULL CHECK (current_odometer >= 0),
    daily_rate             NUMERIC(12, 2) NOT NULL CHECK (daily_rate > 0),
    deposit_amount         NUMERIC(12, 2) NOT NULL CHECK (deposit_amount >= 0),
    overtime_rate_per_hour NUMERIC(12, 2) NOT NULL CHECK (overtime_rate_per_hour >= 0),
    status                 VARCHAR(20) NOT NULL DEFAULT 'Available'
                           CHECK (status IN ('Available', 'Rented', 'Maintenance'))
);

CREATE TABLE drivers (
    driver_id    SERIAL PRIMARY KEY,
    branch_id    INT NOT NULL REFERENCES branches(branch_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    driver_name  VARCHAR(100) NOT NULL,
    license_type VARCHAR(30)  NOT NULL CHECK (license_type IN ('SIM A', 'SIM A Umum', 'SIM B1')),
    daily_fee    NUMERIC(12, 2) NOT NULL CHECK (daily_fee >= 0),
    status       VARCHAR(20)  NOT NULL DEFAULT 'Available'
                 CHECK (status IN ('Available', 'On Duty'))
);

CREATE TABLE addons (
    addon_id     SERIAL PRIMARY KEY,
    addon_name   VARCHAR(100) UNIQUE NOT NULL,
    pricing_type VARCHAR(20)  NOT NULL CHECK (pricing_type IN ('per_rental', 'per_day')),
    price        NUMERIC(12, 2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE rentals (
    rental_id        SERIAL PRIMARY KEY,
    booking_code     VARCHAR(30) UNIQUE NOT NULL,
    user_id          INT NOT NULL REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    vehicle_id       INT NOT NULL REFERENCES vehicles(vehicle_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    pickup_branch_id INT NOT NULL REFERENCES branches(branch_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    return_branch_id INT NOT NULL REFERENCES branches(branch_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    driver_id        INT REFERENCES drivers(driver_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    service_type     VARCHAR(20) NOT NULL CHECK (service_type IN ('Self-Drive', 'With Driver')),
    start_datetime   TIMESTAMP NOT NULL,
    end_datetime     TIMESTAMP NOT NULL,
    total_amount     NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    rental_status    VARCHAR(20) NOT NULL DEFAULT 'Pending Payment'
                     CHECK (rental_status IN ('Pending Payment', 'Active', 'Completed', 'Cancelled')),
    CONSTRAINT chk_rentals_valid_period CHECK (end_datetime > start_datetime),
    CONSTRAINT chk_rentals_driver_consistency CHECK (
        (service_type = 'Self-Drive' AND driver_id IS NULL)
        OR (service_type = 'With Driver' AND driver_id IS NOT NULL)
    )
);

CREATE TABLE rental_addons (
    rental_addon_id       SERIAL PRIMARY KEY,
    rental_id             INT NOT NULL REFERENCES rentals(rental_id) ON UPDATE CASCADE ON DELETE CASCADE,
    addon_id              INT NOT NULL REFERENCES addons(addon_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    quantity              INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price_at_booking NUMERIC(12, 2) NOT NULL CHECK (unit_price_at_booking >= 0),
    subtotal              NUMERIC(12, 2) NOT NULL CHECK (subtotal >= 0),
    CONSTRAINT uq_rental_addons_pair UNIQUE (rental_id, addon_id)
);

CREATE TABLE payments (
    payment_id      SERIAL PRIMARY KEY,
    rental_id       INT NOT NULL REFERENCES rentals(rental_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    payment_channel VARCHAR(30) NOT NULL
                    CHECK (payment_channel IN ('QRIS', 'Transfer Bank', 'E-Wallet', 'Cash')),
    amount_paid     NUMERIC(12, 2) NOT NULL CHECK (amount_paid > 0),
    penalty_amount  NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (penalty_amount >= 0),
    proof_file_url  TEXT,
    payment_status  VARCHAR(20) NOT NULL DEFAULT 'Pending'
                    CHECK (payment_status IN ('Pending', 'Verified', 'Rejected')),
    paid_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inspections (
    inspection_id    SERIAL PRIMARY KEY,
    rental_id        INT NOT NULL REFERENCES rentals(rental_id) ON UPDATE CASCADE ON DELETE CASCADE,
    inspector_id     INT NOT NULL REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    stage            VARCHAR(20) NOT NULL CHECK (stage IN ('Pickup', 'Return')),
    odometer_reading INT NOT NULL CHECK (odometer_reading >= 0),
    fuel_percentage  INT NOT NULL CHECK (fuel_percentage BETWEEN 0 AND 100),
    condition_notes  TEXT,
    late_hours       INT NOT NULL DEFAULT 0 CHECK (late_hours >= 0),
    damage_fee       NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (damage_fee >= 0),
    inspected_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_inspections_rental_stage UNIQUE (rental_id, stage)
);

CREATE TABLE maintenance_logs (
    log_id          SERIAL PRIMARY KEY,
    vehicle_id      INT NOT NULL REFERENCES vehicles(vehicle_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    service_type    VARCHAR(100) NOT NULL,
    cost            NUMERIC(12, 2) NOT NULL CHECK (cost >= 0),
    target_odometer INT NOT NULL CHECK (target_odometer >= 0),
    notes           TEXT,
    serviced_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indeks untuk mempercepat JOIN & filter operasional
CREATE INDEX idx_vehicles_branch_status ON vehicles(branch_id, status);
CREATE INDEX idx_rentals_user_status    ON rentals(user_id, rental_status);
CREATE INDEX idx_rentals_vehicle_dates  ON rentals(vehicle_id, start_datetime, end_datetime);
CREATE INDEX idx_payments_rental_status ON payments(rental_id, payment_status);
CREATE INDEX idx_maint_vehicle_date     ON maintenance_logs(vehicle_id, serviced_at);
`;
}

export function generateSeedDmlSql(db: RentalDatabase = RENTAL_DATABASE): string {
  const lines: string[] = [
    '-- =============================================================================',
    '-- RentalHub — PostgreSQL DML Seed Script (Sample Data)',
    '-- Konsisten 100% dengan dataset UNF & hasil evaluasi Query Kompleks.',
    '-- =============================================================================',
    '',
    'BEGIN;',
    '',
    '-- 1. branches (4 cabang)',
    'INSERT INTO branches (branch_id, branch_name, city, address) VALUES',
    db.branches
      .map(
        (b, i) =>
          `  (${b.branch_id}, ${sqlStr(b.branch_name)}, ${sqlStr(b.city)}, ${sqlStr(b.address)})${i === db.branches.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 2. users (1 Admin, 2 Inspector, 5 Customer)',
    'INSERT INTO users (user_id, uid, full_name, email, password_hash, whatsapp_number, nik_ktp, sim_number, role, verification_status, ktp_file_url, sim_file_url) VALUES',
    db.users
      .map(
        (u, i) =>
          `  (${u.user_id}, ${sqlStr(u.uid)}, ${sqlStr(u.full_name)}, ${sqlStr(u.email)}, ${sqlStr(u.password_hash)}, ${sqlStr(u.whatsapp_number)}, ${sqlStr(u.nik_ktp)}, ${sqlStr(u.sim_number)}, ${sqlStr(u.role)}, ${sqlStr(u.verification_status)}, ${sqlStr(u.ktp_file_url)}, ${sqlStr(u.sim_file_url)})${i === db.users.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 3. vehicle_categories (5 kategori)',
    'INSERT INTO vehicle_categories (category_id, category_name, vehicle_type) VALUES',
    db.vehicle_categories
      .map(
        (c, i) =>
          `  (${c.category_id}, ${sqlStr(c.category_name)}, ${sqlStr(c.vehicle_type)})${i === db.vehicle_categories.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 4. vehicles (8 unit mobil & motor)',
    'INSERT INTO vehicles (vehicle_id, branch_id, category_id, brand, model, plate_number, production_year, transmission, seat_capacity, current_odometer, daily_rate, deposit_amount, overtime_rate_per_hour, status) VALUES',
    db.vehicles
      .map(
        (v, i) =>
          `  (${v.vehicle_id}, ${v.branch_id}, ${v.category_id}, ${sqlStr(v.brand)}, ${sqlStr(v.model)}, ${sqlStr(v.plate_number)}, ${v.production_year}, ${sqlStr(v.transmission)}, ${v.seat_capacity}, ${v.current_odometer}, ${v.daily_rate.toFixed(2)}, ${v.deposit_amount.toFixed(2)}, ${v.overtime_rate_per_hour.toFixed(2)}, ${sqlStr(v.status)})${i === db.vehicles.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 5. drivers (4 pengemudi)',
    'INSERT INTO drivers (driver_id, branch_id, driver_name, license_type, daily_fee, status) VALUES',
    db.drivers
      .map(
        (d, i) =>
          `  (${d.driver_id}, ${d.branch_id}, ${sqlStr(d.driver_name)}, ${sqlStr(d.license_type)}, ${d.daily_fee.toFixed(2)}, ${sqlStr(d.status)})${i === db.drivers.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 6. addons (5 fasilitas tambahan)',
    'INSERT INTO addons (addon_id, addon_name, pricing_type, price) VALUES',
    db.addons
      .map(
        (a, i) =>
          `  (${a.addon_id}, ${sqlStr(a.addon_name)}, ${sqlStr(a.pricing_type)}, ${a.price.toFixed(2)})${i === db.addons.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 7. rentals (10 transaksi: 6 Completed, 2 Active, 1 Pending Payment, 1 Cancelled)',
    'INSERT INTO rentals (rental_id, booking_code, user_id, vehicle_id, pickup_branch_id, return_branch_id, driver_id, service_type, start_datetime, end_datetime, total_amount, rental_status) VALUES',
    db.rentals
      .map(
        (r, i) =>
          `  (${r.rental_id}, ${sqlStr(r.booking_code)}, ${r.user_id}, ${r.vehicle_id}, ${r.pickup_branch_id}, ${r.return_branch_id}, ${r.driver_id === null ? 'NULL' : r.driver_id}, ${sqlStr(r.service_type)}, ${sqlStr(r.start_datetime)}, ${sqlStr(r.end_datetime)}, ${r.total_amount.toFixed(2)}, ${sqlStr(r.rental_status)})${i === db.rentals.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 8. rental_addons (12 baris relasi M:N dengan snapshot harga)',
    'INSERT INTO rental_addons (rental_addon_id, rental_id, addon_id, quantity, unit_price_at_booking, subtotal) VALUES',
    db.rental_addons
      .map(
        (ra, i) =>
          `  (${ra.rental_addon_id}, ${ra.rental_id}, ${ra.addon_id}, ${ra.quantity}, ${ra.unit_price_at_booking.toFixed(2)}, ${ra.subtotal.toFixed(2)})${i === db.rental_addons.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 9. payments (11 pembayaran termasuk 2 denda)',
    'INSERT INTO payments (payment_id, rental_id, payment_channel, amount_paid, penalty_amount, proof_file_url, payment_status, paid_at) VALUES',
    db.payments
      .map(
        (p, i) =>
          `  (${p.payment_id}, ${p.rental_id}, ${sqlStr(p.payment_channel)}, ${p.amount_paid.toFixed(2)}, ${p.penalty_amount.toFixed(2)}, ${sqlStr(p.proof_file_url)}, ${sqlStr(p.payment_status)}, ${sqlStr(p.paid_at)})${i === db.payments.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 10. inspections (14 berita acara Pickup & Return)',
    'INSERT INTO inspections (inspection_id, rental_id, inspector_id, stage, odometer_reading, fuel_percentage, condition_notes, late_hours, damage_fee, inspected_at) VALUES',
    db.inspections
      .map(
        (ins, i) =>
          `  (${ins.inspection_id}, ${ins.rental_id}, ${ins.inspector_id}, ${sqlStr(ins.stage)}, ${ins.odometer_reading}, ${ins.fuel_percentage}, ${sqlStr(ins.condition_notes)}, ${ins.late_hours}, ${ins.damage_fee.toFixed(2)}, ${sqlStr(ins.inspected_at)})${i === db.inspections.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- 11. maintenance_logs (5 catatan servis armada)',
    'INSERT INTO maintenance_logs (log_id, vehicle_id, service_type, cost, target_odometer, notes, serviced_at) VALUES',
    db.maintenance_logs
      .map(
        (m, i) =>
          `  (${m.log_id}, ${m.vehicle_id}, ${sqlStr(m.service_type)}, ${m.cost.toFixed(2)}, ${m.target_odometer}, ${sqlStr(m.notes)}, ${sqlStr(m.serviced_at)})${i === db.maintenance_logs.length - 1 ? ';' : ','}`,
      )
      .join('\n'),
    '',
    '-- Sinkronisasi sequence SERIAL PostgreSQL',
    "SELECT setval('branches_branch_id_seq', (SELECT MAX(branch_id) FROM branches));",
    "SELECT setval('users_user_id_seq', (SELECT MAX(user_id) FROM users));",
    "SELECT setval('vehicle_categories_category_id_seq', (SELECT MAX(category_id) FROM vehicle_categories));",
    "SELECT setval('vehicles_vehicle_id_seq', (SELECT MAX(vehicle_id) FROM vehicles));",
    "SELECT setval('drivers_driver_id_seq', (SELECT MAX(driver_id) FROM drivers));",
    "SELECT setval('addons_addon_id_seq', (SELECT MAX(addon_id) FROM addons));",
    "SELECT setval('rentals_rental_id_seq', (SELECT MAX(rental_id) FROM rentals));",
    "SELECT setval('rental_addons_rental_addon_id_seq', (SELECT MAX(rental_addon_id) FROM rental_addons));",
    "SELECT setval('payments_payment_id_seq', (SELECT MAX(payment_id) FROM payments));",
    "SELECT setval('inspections_inspection_id_seq', (SELECT MAX(inspection_id) FROM inspections));",
    "SELECT setval('maintenance_logs_log_id_seq', (SELECT MAX(log_id) FROM maintenance_logs));",
    '',
    'COMMIT;',
    '',
  ];
  return lines.join('\n');
}

export function generateComplexQueriesSql(): string {
  const header = [
    '-- =============================================================================',
    '-- RentalHub — Complex Analytical SQL Queries (PostgreSQL)',
    '-- Setiap query menggabungkan JOIN, CTE/Subquery, serta Aggregate/Window Function.',
    '-- =============================================================================',
    '',
  ];
  const body = COMPLEX_QUERIES.map(
    (q) =>
      `-- ${q.title}\n-- Fitur: ${q.featuresUsed.join(' | ')}\n-- Pertanyaan Bisnis: ${q.businessQuestion}\n${q.sql}\n`,
  );
  return [...header, ...body].join('\n');
}

export function generateMermaidErd(): string {
  return `erDiagram
    branches ||--o{ vehicles : "menempatkan"
    branches ||--o{ drivers : "menugaskan"
    branches ||--o{ rentals : "pickup_branch"
    branches ||--o{ rentals : "return_branch"
    vehicle_categories ||--o{ vehicles : "mengklasifikasi"
    vehicles ||--o{ maintenance_logs : "memiliki log"
    vehicles ||--o{ rentals : "disewa pada"
    users ||--o{ rentals : "membuat"
    users ||--o{ inspections : "memeriksa"
    drivers |o--o{ rentals : "mengemudikan"
    rentals ||--o{ rental_addons : "menyertakan"
    addons ||--o{ rental_addons : "dipilih pada"
    rentals ||--o{ payments : "dibayar melalui"
    rentals ||--o{ inspections : "diperiksa pada"

    branches {
        int branch_id PK
        varchar branch_name
        varchar city
        text address
    }
    users {
        int user_id PK
        text uid UK
        varchar full_name
        varchar email UK
        varchar password_hash
        varchar whatsapp_number
        varchar nik_ktp UK
        varchar sim_number
        varchar role
        varchar verification_status
        text ktp_file_url
        text sim_file_url
    }
    vehicle_categories {
        int category_id PK
        varchar category_name UK
        varchar vehicle_type
    }
    vehicles {
        int vehicle_id PK
        int branch_id FK
        int category_id FK
        varchar brand
        varchar model
        varchar plate_number UK
        int production_year
        varchar transmission
        int seat_capacity
        int current_odometer
        numeric daily_rate
        numeric deposit_amount
        numeric overtime_rate_per_hour
        varchar status
    }
    drivers {
        int driver_id PK
        int branch_id FK
        varchar driver_name
        varchar license_type
        numeric daily_fee
        varchar status
    }
    addons {
        int addon_id PK
        varchar addon_name UK
        varchar pricing_type
        numeric price
    }
    rentals {
        int rental_id PK
        varchar booking_code UK
        int user_id FK
        int vehicle_id FK
        int pickup_branch_id FK
        int return_branch_id FK
        int driver_id FK
        varchar service_type
        timestamp start_datetime
        timestamp end_datetime
        numeric total_amount
        varchar rental_status
    }
    rental_addons {
        int rental_addon_id PK
        int rental_id FK
        int addon_id FK
        int quantity
        numeric unit_price_at_booking
        numeric subtotal
    }
    payments {
        int payment_id PK
        int rental_id FK
        varchar payment_channel
        numeric amount_paid
        numeric penalty_amount
        text proof_file_url
        varchar payment_status
        timestamp paid_at
    }
    inspections {
        int inspection_id PK
        int rental_id FK
        int inspector_id FK
        varchar stage
        int odometer_reading
        int fuel_percentage
        text condition_notes
        int late_hours
        numeric damage_fee
        timestamp inspected_at
    }
    maintenance_logs {
        int log_id PK
        int vehicle_id FK
        varchar service_type
        numeric cost
        int target_odometer
        text notes
        timestamp serviced_at
    }
`;
}

export function generateReadmeMd(): string {
  return `# RentalHub — Sistem Manajemen Penyewaan Kendaraan Multi-Cabang

Aplikasi web full-stack dan paket perancangan basis data relasional (PostgreSQL) untuk studi kasus **sektor industri Tourism** (layanan sewa mobil & motor antar cabang).

## Fitur Aplikasi
- **Katalog Armada**: Pencarian dan filter kendaraan per cabang, kategori, dan status ketersediaan.
- **Booking & Add-ons**: Pemesanan *Self-Drive* maupun *With Driver* beserta fasilitas tambahan (*GPS, Child Seat, Asuransi, Helm, Antar-Jemput Bandara*).
- **Pembayaran & Denda**: Unggah bukti pembayaran (*QRIS, Transfer Bank, E-Wallet, Cash*) dan pencatatan denda keterlambatan/BBM/kerusakan.
- **Operasional & Inspeksi**: Verifikasi KYC pelanggan, verifikasi pembayaran, log perawatan armada (*maintenance_logs*), dan berita acara serah terima (*Pickup* / *Return*).

## Arsitektur & Teknologi
- **Frontend**: React 19, Vite, Tailwind CSS v4, TypeScript
- **Backend**: Express.js, Drizzle ORM
- **Database Utama**: PostgreSQL (RDBMS — *CP/ACID* untuk konsistensi transaksi dan pencegahan *double-booking*)
- **Autentikasi**: Firebase Authentication (pendekatan *hybrid* minimal untuk SSO/OAuth)

## Struktur Berkas Basis Data
- \`sql/01_schema_ddl.sql\` — Skema DDL 11 tabel ternormalisasi 3NF/BCNF lengkap dengan PK, FK, \`NOT NULL\`, \`UNIQUE\`, \`CHECK\`, \`DEFAULT\`, dan indeks.
- \`sql/02_seed_dml.sql\` — Populasi data contoh realistis (4 cabang, 8 pengguna, 8 kendaraan, 4 driver, 5 add-on, 10 transaksi, 12 relasi add-on, 11 pembayaran, 14 inspeksi, 5 log servis).
- \`sql/03_complex_queries.sql\` — 4 query analitik PostgreSQL (JOIN + CTE/Subquery + Aggregate & Window Functions).
- \`docs/erd_rentalhub.mmd\` — Diagram ERD notasi *Crow's Foot* dalam format Mermaid.
- \`docs/Laporan_RentalHub_DB.md\` — Draf laporan lengkap Bab 1–7.

## Menjalankan Skrip SQL (PostgreSQL)
\`\`\`bash
psql -U postgres -d rentalhub -f sql/01_schema_ddl.sql
psql -U postgres -d rentalhub -f sql/02_seed_dml.sql
psql -U postgres -d rentalhub -f sql/03_complex_queries.sql
\`\`\`
`;
}

export function generateFullReportMarkdown(): string {
  const anomalyText = ANOMALY_SCENARIOS.map(
    (a) =>
      `### ${a.title}\n${a.shortDesc}\n\n- **Contoh Kasus**: ${a.problemExample}\n- **Solusi pada 3NF**: ${a.fixIn3NF}\n`,
  ).join('\n');

  const normText = NORMALIZATION_STAGES.map(
    (s) =>
      `### ${s.title}\n${s.summary}\n\n**Langkah yang dilakukan:**\n${s.actions.map((act) => `- ${act}`).join('\n')}\n\n**Relasi hasil:**\n${s.tables.map((t) => `- \`${t.name}\` (PK: \`${t.pk}\`): ${t.columns}`).join('\n')}\n`,
  ).join('\n');

  const bcnfText = [
    '| Tabel | Candidate Key | Determinant | Status BCNF | Keterangan |',
    '| --- | --- | --- | --- | --- |',
    ...BCNF_AUDIT_ROWS.map(
      (r) =>
        `| \`${r.table}\` | \`${r.candidateKeys}\` | \`${r.determinants}\` | ${r.isBcnf ? 'Memenuhi BCNF' : 'Belum'} | ${r.note} |`,
    ),
  ].join('\n');

  const slidesText = PRESENTATION_SLIDES.map(
    (s) => `- **Slide ${s.slide} — ${s.title}**: ${s.content}`,
  ).join('\n');

  return `# Laporan Proyek Akhir Basis Data: RentalHub

**Sektor Industri:** Tourism (Layanan Penyewaan Mobil & Motor Multi-Cabang)  
**Basis Data Utama:** PostgreSQL (RDBMS)  
**Repositori Aplikasi:** https://github.com/Mumeg/RentalHub

---

## Bab 1. Deskripsi Kasus & Rumusan Masalah

**RentalHub** adalah platform operasional dan pemesanan penyewaan kendaraan (mobil dan motor) yang beroperasi di empat kota tujuan wisata utama di Indonesia: Jakarta (Sudirman), Bandung (Dago), Bali (Sunset Road), dan Yogyakarta (Malioboro).

### Permasalahan yang Diidentifikasi
Pengelolaan operasional menggunakan spreadsheet manual menimbulkan berbagai risiko bisnis:
1. **Double-booking & konflik jadwal**: dua pelanggan dapat memesan unit kendaraan atau pengemudi yang sama pada rentang waktu yang tumpang tindih.
2. **Kehilangan akurasi finansial & denda**: pembayaran sewa awal, denda keterlambatan, denda kekurangan BBM, dan biaya kerusakan dicatat di kolom teks bebas.
3. **Duplikasi & inkonsistensi KYC**: nomor WhatsApp, NIK KTP, dan status verifikasi pelanggan diulang di setiap transaksi.
4. **Keterputusan riwayat perawatan armada**: biaya servis kendaraan sulit dibandingkan dengan pendapatan sewa unit tersebut.

Oleh karena itu, RentalHub membutuhkan **basis data relasional (RDBMS)** terstruktur dengan jaminan integritas referensial dan transaksi ACID.

---

## Bab 2. Deskripsi Dataset & Daftar Anomali

Dataset awal dikumpulkan dalam bentuk **Un-Normalized Form (UNF)** yang merepresentasikan lembar kerja operasional penyewaan kendaraan (mencakup 4 cabang, 8 pengguna, 5 kategori, 8 unit kendaraan, 4 pengemudi, 5 jenis add-on, 10 transaksi penyewaan, 12 relasi add-on, 11 transaksi pembayaran, 14 laporan inspeksi Pickup/Return, dan 5 log perawatan armada).

Pada bentuk UNF, terdapat *repeating groups* pada kolom \`addons_list\`, \`payments_list\`, \`inspections_list\`, dan \`maintenance_history\`, serta nilai gabungan non-atomik pada \`vehicle_info\` dan \`service_and_driver\`.

${anomalyText}

---

## Bab 3. Implementasi Normalisasi (UNF → 3NF & Evaluasi BCNF)

${normText}

### Evaluasi Boyce-Codd Normal Form (BCNF)
Sebuah relasi memenuhi **BCNF** apabila untuk setiap *functional dependency* non-trivial \`X → Y\`, maka \`X\` merupakan **superkey / candidate key**.

${bcnfText}

**Kesimpulan Keputusan BCNF:**  
Skema akhir 3NF RentalHub (11 tabel) **sudah memenuhi BCNF secara penuh** sehingga tidak diperlukan dekomposisi tabel tambahan. Pemecahan lebih lanjut justru akan menurunkan performa \`JOIN\` tanpa memberikan manfaat penghapusan anomali baru. Catatan desain penting: kolom \`rental_addons.unit_price_at_booking\` dan \`rentals.total_amount\` disimpan sebagai *historical snapshot* nilai kontrak saat transaksi agar laporan keuangan masa lalu tidak berubah ketika tarif katalog diperbarui.

---

## Bab 4. Diagram ERD Final & Mapping Skema Relasional

Notasi yang digunakan adalah **Crow's Foot** dalam format Mermaid:

\`\`\`mermaid
${generateMermaidErd()}\`\`\`

### Ringkasan Aturan Mapping
- Relasi **1:N** (mis. \`branches → vehicles\`, \`users → rentals\`, \`vehicles → maintenance_logs\`) dipetakan dengan menempatkan PK sisi "1" sebagai FK pada sisi "N".
- Relasi **M:N** antara \`rentals\` dan \`addons\` dipecah menjadi tabel asosiasi \`rental_addons\` dengan constraint \`UNIQUE(rental_id, addon_id)\`.
- Relasi **0..1:N** opsional pada \`drivers → rentals\` mengizinkan \`driver_id NULL\` untuk layanan \`Self-Drive\`.
- Relasi ganda cabang (\`pickup_branch_id\` dan \`return_branch_id\`) dipetakan sebagai dua Foreign Key terpisah menuju \`branches(branch_id)\` untuk mendukung skenario sewa antar-cabang (*one-way*).

---

## Bab 5. Implementasi SQL (DDL, DML & Query Kompleks)

Seluruh skrip telah disinkronkan dengan model Drizzle ORM di repositori RentalHub:
- **DDL (\`01_schema_ddl.sql\`)**: 11 pernyataan \`CREATE TABLE\` dengan \`PRIMARY KEY\`, \`FOREIGN KEY\`, \`NOT NULL\`, \`UNIQUE\`, \`CHECK\`, \`DEFAULT\`, dan indeks performa.
- **DML (\`02_seed_dml.sql\`)**: Populasi data contoh lengkap dan konsisten pada seluruh 11 tabel.
- **Query Kompleks (\`03_complex_queries.sql\`)**: 4 query PostgreSQL yang menggabungkan \`JOIN\`, \`CTE\`/subquery, agregasi, dan *window functions*.

### Daftar Query Kompleks
${COMPLEX_QUERIES.map((q) => `#### ${q.title}\n${q.businessQuestion}\n\n\`\`\`sql\n${q.sql}\n\`\`\`\n`).join('\n')}

---

## Bab 6. Justifikasi Pemilihan Tipe Database

RentalHub memilih **PostgreSQL (RDBMS)** sebagai basis data utama, dipadukan secara minimal dengan **Firebase Authentication** untuk manajemen sesi/OAuth (arsitektur *hybrid* ringan).

### Perbandingan Trade-off (CAP Theorem & ACID vs BASE)
- **CAP Theorem — Pilihan CP (Consistency & Partition Tolerance)**: Pada bisnis rental, mencegah *double-booking* dan menjaga saldo pembayaran lebih krusial daripada sekadar *eventual availability*. Sistem tidak boleh menerima dua transaksi berstatus \`Active\` untuk kendaraan yang sama meskipun terjadi lonjakan akses.
- **ACID vs BASE**: Transaksi checkout di RentalHub memperbarui \`rentals\`, \`rental_addons\`, \`vehicles.status\`, dan \`drivers.status\` sekaligus dalam satu transaksi atomik. Jika salah satu langkah gagal, seluruh perubahan harus di-*rollback* (ACID). Model *BASE / eventual consistency* pada NoSQL berisiko menimbulkan *overselling* unit.
- **RDBMS vs NoSQL (Document / Key-Value) & Vector DB**:
  - *Document NoSQL (mis. MongoDB)* fleksibel untuk katalog heterogen, namun kurang ideal untuk relasi kompleks antar 11 entitas, laporan keuangan lintas tabel, dan penegakan *integrity constraint* (\`CHECK\`, \`FOREIGN KEY\`).
  - *Vector DB* hanya relevan jika fitur pencarian semantik/rekomendasi AI menjadi inti produk.
  - *Pendekatan Polyglot di RentalHub*: PostgreSQL menangani data transaksional & keuangan (*source of truth*), sementara Firebase Auth menangani identitas login pengguna secara terkelola.

### Database Selection Framework
1. **Struktur Data**: Sangat terstruktur dan saling berelasi kuat → **RDBMS**.
2. **Kebutuhan Transaksi**: Wajib atomik multi-tabel (booking + driver + pembayaran + inspeksi) → **ACID**.
3. **Pola Query**: Laporan multi-tabel, agregasi pendapatan, window ranking → **SQL**.
4. **Skalabilitas**: Beban baca-tulis skala UMKM hingga nasional mudah ditangani dengan *vertical scaling*, indeks B-tree, dan *read replica* PostgreSQL.

---

## Bab 7. Kesimpulan

Perancangan basis data RentalHub berhasil mengubah data spreadsheet mentah (UNF) yang sarat anomali menjadi skema relasional **11 tabel ternormalisasi 3NF sekaligus memenuhi BCNF**. Penerapan *integrity constraints* ketat pada PostgreSQL, populasi data contoh terukur, serta pembuktian 4 query analitik kompleks memastikan sistem siap mendukung operasional penyewaan kendaraan multi-cabang secara akurat, konsisten, dan dapat diaudit.

---

## Lampiran: Outline Presentasi & Demo (10 Slide)
${slidesText}
`;
}

export function triggerFileDownload(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8',
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

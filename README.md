# RentalHub — Sistem Manajemen Penyewaan Kendaraan Multi-Cabang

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
- `sql/01_schema_ddl.sql` — Skema DDL 11 tabel ternormalisasi 3NF/BCNF lengkap dengan PK, FK, `NOT NULL`, `UNIQUE`, `CHECK`, `DEFAULT`, dan indeks.
- `sql/02_seed_dml.sql` — Populasi data contoh realistis (4 cabang, 8 pengguna, 8 kendaraan, 4 driver, 5 add-on, 10 transaksi, 12 relasi add-on, 11 pembayaran, 14 inspeksi, 5 log servis).
- `sql/03_complex_queries.sql` — 4 query analitik PostgreSQL (JOIN + CTE/Subquery + Aggregate & Window Functions).
- `docs/erd_rentalhub.mmd` — Diagram ERD notasi *Crow's Foot* dalam format Mermaid.
- `docs/Laporan_RentalHub_DB.md` — Draf laporan lengkap Bab 1–7.

## Menjalankan Skrip SQL (PostgreSQL)
```bash
psql -U postgres -d rentalhub -f sql/01_schema_ddl.sql
psql -U postgres -d rentalhub -f sql/02_seed_dml.sql
psql -U postgres -d rentalhub -f sql/03_complex_queries.sql
```

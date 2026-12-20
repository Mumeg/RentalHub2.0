# Laporan Proyek Akhir Basis Data: RentalHub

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

Pada bentuk UNF, terdapat *repeating groups* pada kolom `addons_list`, `payments_list`, `inspections_list`, dan `maintenance_history`, serta nilai gabungan non-atomik pada `vehicle_info` dan `service_and_driver`.

### Insertion Anomaly (Anomali Penyisipan)
Data master tidak bisa ditambahkan tanpa harus membuat transaksi penyewaan terlebih dahulu.

- **Contoh Kasus**: Cabang baru di Surabaya atau armada baru "Toyota Raize GR" belum pernah disewa pelanggan. Pada tabel UNF yang berpusat pada booking_code (NOT NULL), unit atau cabang baru tidak dapat disimpan kecuali memalsukan baris booking fiktif.
- **Solusi pada 3NF**: Entitas branches, vehicles, drivers, dan addons dipisahkan menjadi tabel master mandiri. Cabang atau unit baru bisa di-INSERT kapan saja tanpa bergantung pada tabel rentals.

### Update Anomaly (Anomali Pembaruan)
Perubahan satu informasi harus diulang di banyak baris, rawan inkonsistensi data.

- **Contoh Kasus**: Tarif harian Yamaha NMAX (DK 4521 RHA) naik dari Rp160.000 menjadi Rp185.000, atau pelanggan Andi Wijaya mengganti nomor WhatsApp. Pada tabel UNF, perubahan harus dilakukan pada semua baris transaksi (RH-2026-001, RH-2026-004, RH-2026-010). Jika satu baris terlewat, muncul dua nomor telepon berbeda untuk orang yang sama.
- **Solusi pada 3NF**: Nomor WhatsApp hanya disimpan satu kali pada tabel users (user_id = 4), dan tarif katalog hanya satu kali di vehicles (vehicle_id = 5). Harga transaksi lama tetap aman karena disimpan sebagai snapshot pada rentals.total_amount dan rental_addons.unit_price_at_booking.

### Deletion Anomaly (Anomali Penghapusan)
Menghapus satu baris transaksi secara tidak sengaja ikut melenyapkan informasi penting lain.

- **Contoh Kasus**: Transaksi RH-2026-005 (satu-satunya transaksi Honda Beat Deluxe AB 5319 RHY) dibatalkan dan dihapus. Pada tabel UNF, seluruh catatan spesifikasi kendaraan Honda Beat Deluxe, tarif Rp95.000/hari, dan profil pelanggan Dimas Nugroho ikut hilang permanen dari sistem.
- **Solusi pada 3NF**: Menghapus atau membatalkan baris pada tabel rentals tidak memengaruhi keberadaan data kendaraan di vehicles maupun data pelanggan di users (menggunakan status Cancelled untuk menjaga jejak audit).


---

## Bab 3. Implementasi Normalisasi (UNF → 3NF & Evaluasi BCNF)

### Un-Normalized Form (UNF)
Satu tabel datar menyerupai spreadsheet operasional. Masih mengandung repeating groups (banyak add-on, banyak pembayaran, dua tahap inspeksi, dan banyak log servis dalam satu sel) serta atribut non-atomik seperti vehicle_info dan service_and_driver.

**Langkah yang dilakukan:**
- Terdapat sel multi-nilai dipisah tanda titik koma (;) pada addons_list, payments_list, inspections_list, dan maintenance_history.
- Data gabungan seperti "Toyota Innova Zenix 2.0 G (2024, Automatic, 7 kursi)" melanggar atomisitas atribut.
- Terjadi redundansi berat pada data cabang, pelanggan, kendaraan, dan driver.

**Relasi hasil:**
- `rental_spreadsheet_unf` (PK: `booking_code`): booking_code, customer_name, customer_email, nik_ktp, sim_number, whatsapp, vehicle_info, plate_number, category, daily_rate, pickup_branch, return_branch, service_and_driver, period, {addons_list}, {payments_list}, {inspections_list}, {maintenance_history}, total_amount, rental_status

### First Normal Form (1NF)
Menghilangkan seluruh repeating groups dan memastikan setiap sel hanya menyimpan satu nilai atomik. Atribut gabungan (vehicle_info, pickup_branch, category, period, service_and_driver) dipecah menjadi kolom tunggal yang jelas, termasuk memisahkan brand dan model.

**Langkah yang dilakukan:**
- Setiap kombinasi transaksi dan add-on menjadi baris atomik dengan composite key (booking_code, addon_id).
- Data berulang pembayaran (payments), inspeksi (inspections), dan perawatan (maintenance_logs) dipisahkan menjadi relasi tersendiri agar tidak menghasilkan perkalian silang (Cartesian explosion).
- Memecah brand_model menjadi brand dan model agar memenuhi prinsip atomisitas 1NF.

**Relasi hasil:**
- `rentals_1nf` (PK: `booking_code, addon_id`): booking_code (PK), addon_id (PK), addon_name, pricing_type, addon_price, quantity, unit_price_at_booking, subtotal, user_id, full_name, email, nik_ktp, sim_number, whatsapp_number, vehicle_id, branch_id, branch_name, city, address, category_id, category_name, vehicle_type, brand, model, plate_number, production_year, transmission, seat_capacity, daily_rate, driver_id, driver_name, license_type, daily_fee, service_type, start_datetime, end_datetime, total_amount, rental_status
- `payments_1nf` (PK: `payment_id`): payment_id (PK), booking_code, payment_channel, amount_paid, penalty_amount, proof_file_url, payment_status, paid_at
- `inspections_1nf` (PK: `rental_id, stage`): inspection_id, rental_id (PK), stage (PK), inspector_id, inspector_name, odometer_reading, fuel_percentage, condition_notes, late_hours, damage_fee, inspected_at
- `maintenance_logs_1nf` (PK: `log_id`): log_id (PK), vehicle_id, plate_number, service_type, cost, target_odometer, notes, serviced_at

### Second Normal Form (2NF)
Menghilangkan seluruh Partial Dependency (ketergantungan atribut non-kunci hanya pada sebagian dari composite primary key). Karena rentals_1nf memiliki PK komposit (booking_code, addon_id), semua atribut yang hanya bergantung pada booking_code atau hanya pada addon_id harus dipisahkan.

**Langkah yang dilakukan:**
- FD7: addon_id → addon_name, pricing_type, price dipisahkan ke tabel addons.
- FD8: (rental_id, addon_id) → quantity, unit_price_at_booking, subtotal tetap di tabel asosiasi rental_addons.
- Atribut transaksi yang hanya bergantung pada booking_code dipindahkan ke tabel rentals_2nf.
- inspector_name yang hanya bergantung pada inspector_id (bukan kombinasi rental_id, stage) dihapus dari inspections dan dirujuk via FK.

**Relasi hasil:**
- `rentals_2nf` (PK: `rental_id`): rental_id (PK), booking_code, user_id, full_name, email, nik_ktp, vehicle_id, branch_id, branch_name, city, category_id, category_name, vehicle_type, brand, model, plate_number, daily_rate, driver_id, driver_name, daily_fee, pickup_branch_id, return_branch_id, service_type, start_datetime, end_datetime, total_amount, rental_status
- `addons` (PK: `addon_id`): addon_id (PK), addon_name, pricing_type, price
- `rental_addons` (PK: `rental_addon_id`): rental_addon_id (PK), rental_id (FK), addon_id (FK), quantity, unit_price_at_booking, subtotal [UNIQUE(rental_id, addon_id)]
- `payments` (PK: `payment_id`): payment_id (PK), rental_id (FK), payment_channel, amount_paid, penalty_amount, proof_file_url, payment_status, paid_at
- `inspections` (PK: `inspection_id`): inspection_id (PK), rental_id (FK), inspector_id (FK), stage, odometer_reading, fuel_percentage, condition_notes, late_hours, damage_fee, inspected_at [UNIQUE(rental_id, stage)]
- `maintenance_logs_2nf` (PK: `log_id`): log_id (PK), vehicle_id, plate_number, service_type, cost, target_odometer, notes, serviced_at

### Third Normal Form (3NF)
Menghilangkan seluruh Transitive Dependency (atribut non-kunci yang bergantung pada atribut non-kunci lain). Menghasilkan 11 tabel akhir yang bersih, bebas redundansi, dan saling terhubung menggunakan Foreign Key.

**Langkah yang dilakukan:**
- rental_id → user_id → full_name, email, nik_ktp, ... dipisahkan ke tabel users.
- rental_id → vehicle_id → brand, model, daily_rate, ... dipisahkan ke tabel vehicles.
- vehicle_id → category_id → category_name, vehicle_type dipisahkan ke tabel vehicle_categories.
- branch_id → branch_name, city, address dipisahkan ke tabel branches (dirujuk oleh vehicles, drivers, dan pickup/return pada rentals).
- rental_id → driver_id → driver_name, license_type, daily_fee dipisahkan ke tabel drivers.
- plate_number dihapus dari maintenance_logs karena sudah terwakili oleh FK vehicle_id.

**Relasi hasil:**
- `branches` (PK: `branch_id`): branch_id (PK), branch_name, city, address
- `users` (PK: `user_id`): user_id (PK), uid (UQ), full_name, email (UQ), password_hash, whatsapp_number, nik_ktp (UQ), sim_number, role, verification_status, ktp_file_url, sim_file_url
- `vehicle_categories` (PK: `category_id`): category_id (PK), category_name (UQ), vehicle_type
- `vehicles` (PK: `vehicle_id`): vehicle_id (PK), branch_id (FK), category_id (FK), brand, model, plate_number (UQ), production_year, transmission, seat_capacity, current_odometer, daily_rate, deposit_amount, overtime_rate_per_hour, status
- `drivers` (PK: `driver_id`): driver_id (PK), branch_id (FK), driver_name, license_type, daily_fee, status
- `addons` (PK: `addon_id`): addon_id (PK), addon_name (UQ), pricing_type, price
- `rentals` (PK: `rental_id`): rental_id (PK), booking_code (UQ), user_id (FK), vehicle_id (FK), pickup_branch_id (FK), return_branch_id (FK), driver_id (FK NULL), service_type, start_datetime, end_datetime, total_amount, rental_status
- `rental_addons` (PK: `rental_addon_id`): rental_addon_id (PK), rental_id (FK), addon_id (FK), quantity, unit_price_at_booking, subtotal
- `payments` (PK: `payment_id`): payment_id (PK), rental_id (FK), payment_channel, amount_paid, penalty_amount, proof_file_url, payment_status, paid_at
- `inspections` (PK: `inspection_id`): inspection_id (PK), rental_id (FK), inspector_id (FK), stage, odometer_reading, fuel_percentage, condition_notes, late_hours, damage_fee, inspected_at
- `maintenance_logs` (PK: `log_id`): log_id (PK), vehicle_id (FK), service_type, cost, target_odometer, notes, serviced_at


### Evaluasi Boyce-Codd Normal Form (BCNF)
Sebuah relasi memenuhi **BCNF** apabila untuk setiap *functional dependency* non-trivial `X → Y`, maka `X` merupakan **superkey / candidate key**.

| Tabel | Candidate Key | Determinant | Status BCNF | Keterangan |
| --- | --- | --- | --- | --- |
| `branches` | `branch_id` | `branch_id` | Memenuhi BCNF | Satu-satunya determinant adalah PK. |
| `users` | `user_id, uid, email, nik_ktp` | `user_id, uid, email, nik_ktp` | Memenuhi BCNF | Seluruh atribut unik merupakan candidate key. |
| `vehicle_categories` | `category_id, category_name` | `category_id, category_name` | Memenuhi BCNF | Tidak ada determinant non-kunci. |
| `vehicles` | `vehicle_id, plate_number` | `vehicle_id, plate_number` | Memenuhi BCNF | Dengan asumsi tarif dan kapasitas bergantung pada konfigurasi/tahun masing-masing unit armada (model saja tidak menentukan daily_rate). |
| `drivers` | `driver_id` | `driver_id` | Memenuhi BCNF | Seluruh atribut bergantung langsung pada driver_id. |
| `addons` | `addon_id, addon_name` | `addon_id, addon_name` | Memenuhi BCNF | Kedua determinant adalah candidate key. |
| `rentals` | `rental_id, booking_code` | `rental_id, booking_code` | Memenuhi BCNF | total_amount adalah historical snapshot kontrak saat checkout, bukan FD dari tarif berjalan. |
| `rental_addons` | `rental_addon_id, (rental_id, addon_id)` | `rental_addon_id, (rental_id, addon_id)` | Memenuhi BCNF | unit_price_at_booking mengunci harga saat transaksi sehingga tidak melanggar BCNF terhadap addons.price. |
| `payments` | `payment_id` | `payment_id` | Memenuhi BCNF | Determinant tunggal adalah PK. |
| `inspections` | `inspection_id, (rental_id, stage)` | `inspection_id, (rental_id, stage)` | Memenuhi BCNF | UNIQUE(rental_id, stage) menjadikan kombinasi keduanya candidate key. |
| `maintenance_logs` | `log_id` | `log_id` | Memenuhi BCNF | Determinant tunggal adalah PK. |

**Kesimpulan Keputusan BCNF:**  
Skema akhir 3NF RentalHub (11 tabel) **sudah memenuhi BCNF secara penuh** sehingga tidak diperlukan dekomposisi tabel tambahan. Pemecahan lebih lanjut justru akan menurunkan performa `JOIN` tanpa memberikan manfaat penghapusan anomali baru. Catatan desain penting: kolom `rental_addons.unit_price_at_booking` dan `rentals.total_amount` disimpan sebagai *historical snapshot* nilai kontrak saat transaksi agar laporan keuangan masa lalu tidak berubah ketika tarif katalog diperbarui.

---

## Bab 4. Diagram ERD Final & Mapping Skema Relasional

Notasi yang digunakan adalah **Crow's Foot** dalam format Mermaid:

```mermaid
erDiagram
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
```

### Ringkasan Aturan Mapping
- Relasi **1:N** (mis. `branches → vehicles`, `users → rentals`, `vehicles → maintenance_logs`) dipetakan dengan menempatkan PK sisi "1" sebagai FK pada sisi "N".
- Relasi **M:N** antara `rentals` dan `addons` dipecah menjadi tabel asosiasi `rental_addons` dengan constraint `UNIQUE(rental_id, addon_id)`.
- Relasi **0..1:N** opsional pada `drivers → rentals` mengizinkan `driver_id NULL` untuk layanan `Self-Drive`.
- Relasi ganda cabang (`pickup_branch_id` dan `return_branch_id`) dipetakan sebagai dua Foreign Key terpisah menuju `branches(branch_id)` untuk mendukung skenario sewa antar-cabang (*one-way*).

---

## Bab 5. Implementasi SQL (DDL, DML & Query Kompleks)

Seluruh skrip telah disinkronkan dengan model Drizzle ORM di repositori RentalHub:
- **DDL (`01_schema_ddl.sql`)**: 11 pernyataan `CREATE TABLE` dengan `PRIMARY KEY`, `FOREIGN KEY`, `NOT NULL`, `UNIQUE`, `CHECK`, `DEFAULT`, dan indeks performa.
- **DML (`02_seed_dml.sql`)**: Populasi data contoh lengkap dan konsisten pada seluruh 11 tabel.
- **Query Kompleks (`03_complex_queries.sql`)**: 4 query PostgreSQL yang menggabungkan `JOIN`, `CTE`/subquery, agregasi, dan *window functions*.

### Daftar Query Kompleks
#### Q1. Peringkat Pendapatan Cabang & Kontribusi Kumulatif
Cabang mana yang menyumbang pendapatan sewa & denda terverifikasi tertinggi, berapa persen kontribusinya, dan bagaimana akumulasi pendapatan nasional?

```sql
WITH verified_branch_revenue AS (
    SELECT
        b.branch_id,
        b.branch_name,
        b.city,
        COUNT(DISTINCT r.rental_id) AS total_rentals,
        COALESCE(SUM(CASE WHEN p.penalty_amount = 0 THEN p.amount_paid ELSE 0 END), 0) AS rental_revenue,
        COALESCE(SUM(p.penalty_amount), 0) AS penalty_revenue,
        COALESCE(SUM(p.amount_paid), 0) AS gross_revenue
    FROM branches b
    LEFT JOIN rentals r
        ON r.pickup_branch_id = b.branch_id
        AND r.rental_status IN ('Active', 'Completed')
    LEFT JOIN payments p
        ON p.rental_id = r.rental_id
        AND p.payment_status = 'Verified'
    GROUP BY b.branch_id, b.branch_name, b.city
)
SELECT
    RANK() OVER (ORDER BY gross_revenue DESC) AS revenue_rank,
    branch_name,
    city,
    total_rentals,
    rental_revenue,
    penalty_revenue,
    gross_revenue,
    ROUND(
        100.0 * gross_revenue / NULLIF(SUM(gross_revenue) OVER (), 0),
        2
    ) AS contribution_pct,
    SUM(gross_revenue) OVER (
        ORDER BY gross_revenue DESC, branch_id ASC
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS cumulative_revenue
FROM verified_branch_revenue
ORDER BY revenue_rank, branch_id;
```

#### Q2. Profitabilitas Bersih per Armada (Sewa vs Biaya Servis)
Unit kendaraan mana yang paling menguntungkan setelah pendapatan sewa terverifikasi dikurangi total biaya perawatan (maintenance_logs)?

```sql
WITH vehicle_revenue AS (
    SELECT
        r.vehicle_id,
        COUNT(DISTINCT r.rental_id) AS completed_or_active_trips,
        SUM(p.amount_paid) AS total_income
    FROM rentals r
    INNER JOIN payments p
        ON p.rental_id = r.rental_id
        AND p.payment_status = 'Verified'
    WHERE r.rental_status IN ('Active', 'Completed')
    GROUP BY r.vehicle_id
),
vehicle_maintenance AS (
    SELECT
        vehicle_id,
        SUM(cost) AS maintenance_cost
    FROM maintenance_logs
    GROUP BY vehicle_id
)
SELECT
    DENSE_RANK() OVER (
        ORDER BY (COALESCE(vr.total_income, 0) - COALESCE(vm.maintenance_cost, 0)) DESC
    ) AS profit_rank,
    v.plate_number,
    v.brand || ' ' || v.model AS vehicle_name,
    vc.category_name,
    COALESCE(vr.completed_or_active_trips, 0) AS total_trips,
    COALESCE(vr.total_income, 0) AS total_income,
    COALESCE(vm.maintenance_cost, 0) AS maintenance_cost,
    COALESCE(vr.total_income, 0) - COALESCE(vm.maintenance_cost, 0) AS net_profit
FROM vehicles v
INNER JOIN vehicle_categories vc
    ON vc.category_id = v.category_id
LEFT JOIN vehicle_revenue vr
    ON vr.vehicle_id = v.vehicle_id
LEFT JOIN vehicle_maintenance vm
    ON vm.vehicle_id = v.vehicle_id
ORDER BY profit_rank, v.plate_number;
```

#### Q3. Pelanggan Bernilai Tinggi di Atas Rata-Rata Belanja
Pelanggan terverifikasi mana saja yang total belanjanya (termasuk denda) melampaui rata-rata belanja seluruh pelanggan aktif?

```sql
WITH customer_totals AS (
    SELECT
        u.user_id,
        u.full_name,
        u.verification_status,
        COUNT(DISTINCT r.rental_id) AS rental_count,
        SUM(p.amount_paid) AS total_spent,
        SUM(p.penalty_amount) AS total_penalty
    FROM users u
    INNER JOIN rentals r
        ON r.user_id = u.user_id
    INNER JOIN payments p
        ON p.rental_id = r.rental_id
        AND p.payment_status = 'Verified'
    WHERE u.role = 'Customer'
    GROUP BY u.user_id, u.full_name, u.verification_status
),
customer_with_avg AS (
    SELECT
        full_name,
        verification_status,
        rental_count,
        total_spent,
        total_penalty,
        ROUND(AVG(total_spent) OVER (), 0) AS avg_customer_spend
    FROM customer_totals
)
SELECT
    full_name,
    verification_status,
    rental_count,
    total_spent,
    total_penalty,
    avg_customer_spend,
    total_spent - avg_customer_spend AS variance_from_avg
FROM customer_with_avg
WHERE total_spent > (SELECT AVG(total_spent) FROM customer_totals)
ORDER BY total_spent DESC;
```

#### Q4. Analisis Sewa Antar-Cabang (One-Way) & Inspeksi Denda
Transaksi mana yang dikembalikan di cabang berbeda atau memiliki denda keterlambatan/BBM/kerusakan saat inspeksi pengembalian?

```sql
WITH rental_audit AS (
    SELECT
        r.booking_code,
        u.full_name AS customer_name,
        pb.city AS pickup_city,
        rb.city AS return_city,
        CASE
            WHEN r.pickup_branch_id <> r.return_branch_id THEN 'One-Way'
            ELSE 'Same Branch'
        END AS trip_mode,
        COALESCE(i.late_hours, 0) AS late_hours,
        COALESCE(i.fuel_percentage, 100) AS return_fuel_pct,
        COALESCE(i.damage_fee, 0) AS damage_fee,
        COALESCE((
            SELECT SUM(p.penalty_amount)
            FROM payments p
            WHERE p.rental_id = r.rental_id
              AND p.payment_status = 'Verified'
        ), 0) AS verified_penalty
    FROM rentals r
    INNER JOIN users u ON u.user_id = r.user_id
    INNER JOIN branches pb ON pb.branch_id = r.pickup_branch_id
    INNER JOIN branches rb ON rb.branch_id = r.return_branch_id
    LEFT JOIN inspections i
        ON i.rental_id = r.rental_id
        AND i.stage = 'Return'
    WHERE r.rental_status = 'Completed'
)
SELECT
    booking_code,
    customer_name,
    pickup_city || ' → ' || return_city AS route,
    trip_mode,
    late_hours,
    return_fuel_pct,
    damage_fee,
    verified_penalty,
    SUM(verified_penalty) OVER (PARTITION BY trip_mode) AS total_penalty_by_mode
FROM rental_audit
WHERE trip_mode = 'One-Way' OR verified_penalty > 0
ORDER BY verified_penalty DESC, booking_code;
```


---

## Bab 6. Justifikasi Pemilihan Tipe Database

RentalHub memilih **PostgreSQL (RDBMS)** sebagai basis data utama, dipadukan secara minimal dengan **Firebase Authentication** untuk manajemen sesi/OAuth (arsitektur *hybrid* ringan).

### Perbandingan Trade-off (CAP Theorem & ACID vs BASE)
- **CAP Theorem — Pilihan CP (Consistency & Partition Tolerance)**: Pada bisnis rental, mencegah *double-booking* dan menjaga saldo pembayaran lebih krusial daripada sekadar *eventual availability*. Sistem tidak boleh menerima dua transaksi berstatus `Active` untuk kendaraan yang sama meskipun terjadi lonjakan akses.
- **ACID vs BASE**: Transaksi checkout di RentalHub memperbarui `rentals`, `rental_addons`, `vehicles.status`, dan `drivers.status` sekaligus dalam satu transaksi atomik. Jika salah satu langkah gagal, seluruh perubahan harus di-*rollback* (ACID). Model *BASE / eventual consistency* pada NoSQL berisiko menimbulkan *overselling* unit.
- **RDBMS vs NoSQL (Document / Key-Value) & Vector DB**:
  - *Document NoSQL (mis. MongoDB)* fleksibel untuk katalog heterogen, namun kurang ideal untuk relasi kompleks antar 11 entitas, laporan keuangan lintas tabel, dan penegakan *integrity constraint* (`CHECK`, `FOREIGN KEY`).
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
- **Slide 01 — Sampul & Identitas Kelompok**: RentalHub — Sistem Basis Data Penyewaan Kendaraan (Sektor Tourism), nama & NIM anggota (maks. 4 orang).
- **Slide 02 — Studi Kasus & Masalah Bisnis**: Mengapa spreadsheet manual gagal untuk operasional multi-cabang: risiko double-booking, kehilangan riwayat denda, dan inkonsistensi KYC.
- **Slide 03 — Dataset UNF & Anomali**: Cuplikan tabel UNF (repeating groups), demonstrasi nyata Insertion/Update/Deletion Anomaly, dan ringkasan 11 Functional Dependencies.
- **Slide 04 — Proses Normalisasi (UNF → 3NF)**: Tahap 1NF (atomisitas brand/model), 2NF (pemisahan partial dependency rental_addons), 3NF (11 tabel bersih tanpa transitive dependency).
- **Slide 05 — Evaluasi BCNF**: Bukti bahwa seluruh determinant pada ke-11 tabel adalah candidate key, plus catatan desain historical snapshot harga.
- **Slide 06 — ERD (Crow's Foot) & Mapping**: Diagram relasi 11 tabel termasuk self-branch pickup/return, relasi M:N rental_addons, dan konversi ke skema relasional.
- **Slide 07 — Implementasi SQL (DDL & DML)**: CREATE TABLE dengan PK, FK, UNIQUE, CHECK, DEFAULT, serta populasi data realistis 4 cabang.
- **Slide 08 — Demonstrasi Query Kompleks**: Demo 4 query PostgreSQL (JOIN + CTE + Aggregate & Window Functions: RANK, SUM OVER, DENSE_RANK).
- **Slide 09 — Justifikasi Database (CAP & ACID)**: Alasan memilih PostgreSQL (RDBMS, CP/ACID) dibanding NoSQL/Vector, serta kombinasi hybrid dengan Firebase Auth.
- **Slide 10 — Live Demo Aplikasi & Kesimpulan**: Alur end-to-end: Katalog → Booking → Pembayaran → Inspeksi Pengembalian → Rekap Operasional.

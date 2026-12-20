-- =============================================================================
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

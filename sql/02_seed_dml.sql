-- =============================================================================
-- RentalHub — PostgreSQL DML Seed Script (Sample Data)
-- Konsisten 100% dengan dataset UNF & hasil evaluasi Query Kompleks.
-- =============================================================================

BEGIN;

-- 1. branches (4 cabang)
INSERT INTO branches (branch_id, branch_name, city, address) VALUES
  (1, 'RentalHub Sudirman', 'Jakarta', 'Jl. Jend. Sudirman Kav. 45, Jakarta Selatan'),
  (2, 'RentalHub Dago', 'Bandung', 'Jl. Ir. H. Juanda No. 112, Bandung'),
  (3, 'RentalHub Sunset Road', 'Bali', 'Jl. Sunset Road No. 88, Kuta, Badung'),
  (4, 'RentalHub Malioboro', 'Yogyakarta', 'Jl. Malioboro No. 54, Yogyakarta');

-- 2. users (1 Admin, 2 Inspector, 5 Customer)
INSERT INTO users (user_id, uid, full_name, email, password_hash, whatsapp_number, nik_ktp, sim_number, role, verification_status, ktp_file_url, sim_file_url) VALUES
  (1, 'fb_admin_01', 'Raka Pratama', 'raka.admin@rentalhub.id', 'firebase-oauth', '081112223301', '3174011205920001', '920512000111', 'Admin', 'Verified', 'ktp/raka_admin.jpg', 'sim/raka_admin.jpg'),
  (2, 'fb_insp_01', 'Bima Santoso', 'bima.inspector@rentalhub.id', 'firebase-oauth', '081112223302', '3273021908940002', '940819000222', 'Inspector', 'Verified', 'ktp/bima_insp.jpg', 'sim/bima_insp.jpg'),
  (3, 'fb_insp_02', 'Putri Ayu Lestari', 'putri.inspector@rentalhub.id', 'firebase-oauth', '081112223303', '5103012203960003', '960322000333', 'Inspector', 'Verified', 'ktp/putri_insp.jpg', 'sim/putri_insp.jpg'),
  (4, 'fb_cust_01', 'Andi Wijaya', 'andi.wijaya@mail.com', 'firebase-oauth', '081234567801', '3175041004950004', '950410123401', 'Customer', 'Verified', 'ktp/andi_w.jpg', 'sim/andi_w.jpg'),
  (5, 'fb_cust_02', 'Siti Rahma', 'siti.rahma@mail.com', 'firebase-oauth', '081234567802', '3273055507980005', '980715123402', 'Customer', 'Verified', 'ktp/siti_r.jpg', 'sim/siti_r.jpg'),
  (6, 'fb_cust_03', 'Dimas Nugroho', 'dimas.nugroho@mail.com', 'firebase-oauth', '081234567803', '3471030811930006', '931108123403', 'Customer', 'Verified', 'ktp/dimas_n.jpg', 'sim/dimas_n.jpg'),
  (7, 'fb_cust_04', 'Nadia Kusuma', 'nadia.kusuma@mail.com', 'firebase-oauth', '081234567804', '5171026109970007', '970921123404', 'Customer', 'Verified', 'ktp/nadia_k.jpg', 'sim/nadia_k.jpg'),
  (8, 'fb_cust_05', 'Fajar Hidayat', 'fajar.hidayat@mail.com', 'firebase-oauth', '081234567805', '3374011402990008', '990214123405', 'Customer', 'Pending', 'ktp/fajar_h.jpg', 'sim/fajar_h.jpg');

-- 3. vehicle_categories (5 kategori)
INSERT INTO vehicle_categories (category_id, category_name, vehicle_type) VALUES
  (1, 'City Car', 'Mobil'),
  (2, 'MPV', 'Mobil'),
  (3, 'SUV', 'Mobil'),
  (4, 'Matic Premium', 'Motor'),
  (5, 'Matic Komuter', 'Motor');

-- 4. vehicles (8 unit mobil & motor)
INSERT INTO vehicles (vehicle_id, branch_id, category_id, brand, model, plate_number, production_year, transmission, seat_capacity, current_odometer, daily_rate, deposit_amount, overtime_rate_per_hour, status) VALUES
  (1, 1, 2, 'Toyota', 'Innova Zenix 2.0 G', 'B 1482 RHK', 2024, 'Automatic', 7, 18450, 750000.00, 1000000.00, 75000.00, 'Available'),
  (2, 1, 1, 'Honda', 'Brio RS', 'B 2190 RHL', 2023, 'Automatic', 5, 26300, 380000.00, 500000.00, 45000.00, 'Rented'),
  (3, 2, 2, 'Toyota', 'Avanza 1.5 G', 'D 1104 RHN', 2023, 'Manual', 7, 34200, 450000.00, 500000.00, 50000.00, 'Available'),
  (4, 2, 3, 'Honda', 'HR-V SE', 'D 1875 RHP', 2024, 'Automatic', 5, 14900, 650000.00, 800000.00, 65000.00, 'Maintenance'),
  (5, 3, 4, 'Yamaha', 'NMAX 155 Connected', 'DK 4521 RHA', 2024, 'Automatic', 2, 9800, 160000.00, 200000.00, 20000.00, 'Available'),
  (6, 3, 3, 'Mitsubishi', 'Pajero Sport Dakar', 'DK 1022 RHB', 2023, 'Automatic', 7, 41200, 1100000.00, 1500000.00, 100000.00, 'Available'),
  (7, 4, 5, 'Honda', 'Beat Deluxe', 'AB 5319 RHY', 2023, 'Automatic', 2, 15600, 95000.00, 150000.00, 15000.00, 'Available'),
  (8, 4, 2, 'Suzuki', 'Ertiga Hybrid GX', 'AB 1690 RHZ', 2024, 'Automatic', 7, 11200, 500000.00, 600000.00, 55000.00, 'Rented');

-- 5. drivers (4 pengemudi)
INSERT INTO drivers (driver_id, branch_id, driver_name, license_type, daily_fee, status) VALUES
  (1, 1, 'Hendra Gunawan', 'SIM A Umum', 250000.00, 'Available'),
  (2, 2, 'Dedi Supriyadi', 'SIM A', 200000.00, 'Available'),
  (3, 3, 'I Made Surya', 'SIM A Umum', 275000.00, 'Available'),
  (4, 4, 'Slamet Riyadi', 'SIM B1', 220000.00, 'On Duty');

-- 6. addons (5 fasilitas tambahan)
INSERT INTO addons (addon_id, addon_name, pricing_type, price) VALUES
  (1, 'GPS Navigator', 'per_day', 35000.00),
  (2, 'Child Safety Seat', 'per_day', 50000.00),
  (3, 'Asuransi All-Risk', 'per_rental', 150000.00),
  (4, 'Helm SNI Tambahan', 'per_rental', 25000.00),
  (5, 'Antar-Jemput Bandara', 'per_rental', 120000.00);

-- 7. rentals (10 transaksi: 6 Completed, 2 Active, 1 Pending Payment, 1 Cancelled)
INSERT INTO rentals (rental_id, booking_code, user_id, vehicle_id, pickup_branch_id, return_branch_id, driver_id, service_type, start_datetime, end_datetime, total_amount, rental_status) VALUES
  (1, 'RH-2026-001', 4, 1, 1, 2, 1, 'With Driver', '2026-10-02 08:00:00', '2026-10-05 08:00:00', 3255000.00, 'Completed'),
  (2, 'RH-2026-002', 5, 3, 2, 2, NULL, 'Self-Drive', '2026-10-10 09:00:00', '2026-10-12 09:00:00', 1050000.00, 'Completed'),
  (3, 'RH-2026-003', 7, 5, 3, 3, NULL, 'Self-Drive', '2026-10-14 10:00:00', '2026-10-18 10:00:00', 690000.00, 'Completed'),
  (4, 'RH-2026-004', 4, 6, 3, 3, 3, 'With Driver', '2026-11-01 07:00:00', '2026-11-04 07:00:00', 4395000.00, 'Completed'),
  (5, 'RH-2026-005', 6, 7, 4, 4, NULL, 'Self-Drive', '2026-11-08 08:30:00', '2026-11-11 08:30:00', 310000.00, 'Completed'),
  (6, 'RH-2026-006', 5, 4, 2, 1, 2, 'With Driver', '2026-11-15 09:00:00', '2026-11-17 09:00:00', 1850000.00, 'Completed'),
  (7, 'RH-2026-007', 7, 2, 1, 1, NULL, 'Self-Drive', '2026-12-18 08:00:00', '2026-12-21 08:00:00', 1290000.00, 'Active'),
  (8, 'RH-2026-008', 6, 8, 4, 4, 4, 'With Driver', '2026-12-19 07:30:00', '2026-12-21 07:30:00', 1560000.00, 'Active'),
  (9, 'RH-2026-009', 8, 1, 1, 1, NULL, 'Self-Drive', '2026-12-24 09:00:00', '2026-12-26 09:00:00', 1650000.00, 'Pending Payment'),
  (10, 'RH-2026-010', 4, 5, 3, 3, NULL, 'Self-Drive', '2026-11-22 10:00:00', '2026-11-24 10:00:00', 345000.00, 'Cancelled');

-- 8. rental_addons (12 baris relasi M:N dengan snapshot harga)
INSERT INTO rental_addons (rental_addon_id, rental_id, addon_id, quantity, unit_price_at_booking, subtotal) VALUES
  (1, 1, 1, 1, 35000.00, 105000.00),
  (2, 1, 3, 1, 150000.00, 150000.00),
  (3, 2, 3, 1, 150000.00, 150000.00),
  (4, 3, 4, 2, 25000.00, 50000.00),
  (5, 4, 2, 1, 50000.00, 150000.00),
  (6, 4, 5, 1, 120000.00, 120000.00),
  (7, 5, 4, 1, 25000.00, 25000.00),
  (8, 6, 3, 1, 150000.00, 150000.00),
  (9, 7, 3, 1, 150000.00, 150000.00),
  (10, 8, 5, 1, 120000.00, 120000.00),
  (11, 9, 3, 1, 150000.00, 150000.00),
  (12, 10, 4, 1, 25000.00, 25000.00);

-- 9. payments (11 pembayaran termasuk 2 denda)
INSERT INTO payments (payment_id, rental_id, payment_channel, amount_paid, penalty_amount, proof_file_url, payment_status, paid_at) VALUES
  (1, 1, 'Transfer Bank', 3255000.00, 0.00, 'proof/pay_001.jpg', 'Verified', '2026-10-01 18:20:00'),
  (2, 1, 'Cash', 150000.00, 150000.00, 'INSPECTION-2', 'Verified', '2026-10-05 10:30:00'),
  (3, 2, 'QRIS', 1050000.00, 0.00, 'proof/pay_002.jpg', 'Verified', '2026-10-09 19:15:00'),
  (4, 3, 'E-Wallet', 690000.00, 0.00, 'proof/pay_003.jpg', 'Verified', '2026-10-13 20:05:00'),
  (5, 4, 'Transfer Bank', 4395000.00, 0.00, 'proof/pay_004.jpg', 'Verified', '2026-10-31 14:40:00'),
  (6, 5, 'QRIS', 310000.00, 0.00, 'proof/pay_005.jpg', 'Verified', '2026-11-07 21:10:00'),
  (7, 6, 'Transfer Bank', 1850000.00, 0.00, 'proof/pay_006.jpg', 'Verified', '2026-11-14 16:00:00'),
  (8, 6, 'Cash', 280000.00, 280000.00, 'INSPECTION-12', 'Verified', '2026-11-17 11:45:00'),
  (9, 7, 'E-Wallet', 1290000.00, 0.00, 'proof/pay_007.jpg', 'Verified', '2026-12-17 19:50:00'),
  (10, 8, 'Transfer Bank', 1560000.00, 0.00, 'proof/pay_008.jpg', 'Verified', '2026-12-18 15:30:00'),
  (11, 9, 'QRIS', 1650000.00, 0.00, 'proof/pay_009.jpg', 'Pending', '2026-12-19 20:10:00');

-- 10. inspections (14 berita acara Pickup & Return)
INSERT INTO inspections (inspection_id, rental_id, inspector_id, stage, odometer_reading, fuel_percentage, condition_notes, late_hours, damage_fee, inspected_at) VALUES
  (1, 1, 2, 'Pickup', 17900, 100, 'Kondisi bodi mulus, ban normal, toolkit lengkap.', 0, 0.00, '2026-10-02 07:50:00'),
  (2, 1, 2, 'Return', 18450, 100, 'Terlambat 2 jam karena macet Tol Cipularang.', 2, 0.00, '2026-10-05 10:15:00'),
  (3, 2, 2, 'Pickup', 33920, 100, 'Eksterior bersih, AC dingin, surat lengkap.', 0, 0.00, '2026-10-10 08:45:00'),
  (4, 2, 2, 'Return', 34200, 100, 'Kembali tepat waktu, tidak ada kerusakan.', 0, 0.00, '2026-10-12 08:55:00'),
  (5, 3, 3, 'Pickup', 9510, 100, '2 helm SNI bersih, jas hujan tersedia.', 0, 0.00, '2026-10-14 09:50:00'),
  (6, 3, 3, 'Return', 9800, 100, 'Normal, semua perlengkapan lengkap.', 0, 0.00, '2026-10-18 09:40:00'),
  (7, 4, 3, 'Pickup', 40750, 100, 'Child seat terpasang di baris tengah.', 0, 0.00, '2026-11-01 06:50:00'),
  (8, 4, 3, 'Return', 41200, 100, 'Unit kembali bersih dan tepat waktu.', 0, 0.00, '2026-11-04 06:55:00'),
  (9, 5, 2, 'Pickup', 15420, 90, 'Rem dan lampu normal, spion lengkap.', 0, 0.00, '2026-11-08 08:20:00'),
  (10, 5, 2, 'Return', 15600, 90, 'Kembali baik tanpa baret tambahan.', 0, 0.00, '2026-11-11 08:25:00'),
  (11, 6, 2, 'Pickup', 14550, 100, 'Bodi depan mulus, interior bersih.', 0, 0.00, '2026-11-15 08:45:00'),
  (12, 6, 2, 'Return', 14900, 80, 'BBM kurang 20% (Rp100.000) dan baret ringan bumper (Rp180.000).', 0, 180000.00, '2026-11-17 11:20:00'),
  (13, 7, 2, 'Pickup', 26300, 100, 'Diserahkan dalam kondisi prima.', 0, 0.00, '2026-12-18 07:55:00'),
  (14, 8, 3, 'Pickup', 11200, 100, 'Driver standby, BBM penuh.', 0, 0.00, '2026-12-19 07:20:00');

-- 11. maintenance_logs (5 catatan servis armada)
INSERT INTO maintenance_logs (log_id, vehicle_id, service_type, cost, target_odometer, notes, serviced_at) VALUES
  (1, 4, 'Perbaikan Bumper & Polesan', 650000.00, 14900, 'Tindak lanjut baret dari transaksi RH-2026-006.', '2026-11-19 10:00:00'),
  (2, 1, 'Servis Berkala 20.000 KM', 850000.00, 20000, 'Ganti oli mesin, filter udara, dan spooring.', '2026-10-08 09:30:00'),
  (3, 6, 'Ganti Kampas Rem & Oli', 1200000.00, 42000, 'Persiapan puncak musim liburan Bali.', '2026-11-06 11:00:00'),
  (4, 3, 'Tune Up & Balancing', 420000.00, 35000, 'Pemeriksaan rutin kaki-kaki.', '2026-10-15 13:15:00'),
  (5, 5, 'Servis CVT & Oli Gardan', 180000.00, 10000, 'Penggantian roller dan pelumas CVT.', '2026-10-20 14:00:00');

-- Sinkronisasi sequence SERIAL PostgreSQL
SELECT setval('branches_branch_id_seq', (SELECT MAX(branch_id) FROM branches));
SELECT setval('users_user_id_seq', (SELECT MAX(user_id) FROM users));
SELECT setval('vehicle_categories_category_id_seq', (SELECT MAX(category_id) FROM vehicle_categories));
SELECT setval('vehicles_vehicle_id_seq', (SELECT MAX(vehicle_id) FROM vehicles));
SELECT setval('drivers_driver_id_seq', (SELECT MAX(driver_id) FROM drivers));
SELECT setval('addons_addon_id_seq', (SELECT MAX(addon_id) FROM addons));
SELECT setval('rentals_rental_id_seq', (SELECT MAX(rental_id) FROM rentals));
SELECT setval('rental_addons_rental_addon_id_seq', (SELECT MAX(rental_addon_id) FROM rental_addons));
SELECT setval('payments_payment_id_seq', (SELECT MAX(payment_id) FROM payments));
SELECT setval('inspections_inspection_id_seq', (SELECT MAX(inspection_id) FROM inspections));
SELECT setval('maintenance_logs_log_id_seq', (SELECT MAX(log_id) FROM maintenance_logs));

COMMIT;

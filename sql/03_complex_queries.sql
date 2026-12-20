-- =============================================================================
-- RentalHub — Complex Analytical SQL Queries (PostgreSQL)
-- Setiap query menggabungkan JOIN, CTE/Subquery, serta Aggregate/Window Function.
-- =============================================================================

-- Q1. Peringkat Pendapatan Cabang & Kontribusi Kumulatif
-- Fitur: CTE (WITH) | INNER/LEFT JOIN | SUM / COUNT | RANK() OVER | Running Total
-- Pertanyaan Bisnis: Cabang mana yang menyumbang pendapatan sewa & denda terverifikasi tertinggi, berapa persen kontribusinya, dan bagaimana akumulasi pendapatan nasional?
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

-- Q2. Profitabilitas Bersih per Armada (Sewa vs Biaya Servis)
-- Fitur: Multiple CTE | LEFT JOIN | COALESCE + SUM | DENSE_RANK() OVER
-- Pertanyaan Bisnis: Unit kendaraan mana yang paling menguntungkan setelah pendapatan sewa terverifikasi dikurangi total biaya perawatan (maintenance_logs)?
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

-- Q3. Pelanggan Bernilai Tinggi di Atas Rata-Rata Belanja
-- Fitur: Subquery | INNER JOIN | GROUP BY | AVG() OVER
-- Pertanyaan Bisnis: Pelanggan terverifikasi mana saja yang total belanjanya (termasuk denda) melampaui rata-rata belanja seluruh pelanggan aktif?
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

-- Q4. Analisis Sewa Antar-Cabang (One-Way) & Inspeksi Denda
-- Fitur: Alias Self-JOIN | LEFT JOIN | CASE WHEN | SUM() OVER
-- Pertanyaan Bisnis: Transaksi mana yang dikembalikan di cabang berbeda atau memiliki denda keterlambatan/BBM/kerusakan saat inspeksi pengembalian?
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

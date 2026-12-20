import type {
  ComplexQueryDefinition,
  QueryResultTable,
  RentalDatabase,
} from '../types/database';

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const COMPLEX_QUERIES: ComplexQueryDefinition[] = [
  {
    id: 'q1-branch-revenue',
    title: 'Q1. Peringkat Pendapatan Cabang & Kontribusi Kumulatif',
    subtitle: 'CTE + Multi-table JOIN + Aggregate + Window Function (RANK & SUM OVER)',
    featuresUsed: ['CTE (WITH)', 'INNER/LEFT JOIN', 'SUM / COUNT', 'RANK() OVER', 'Running Total'],
    businessQuestion:
      'Cabang mana yang menyumbang pendapatan sewa & denda terverifikasi tertinggi, berapa persen kontribusinya, dan bagaimana akumulasi pendapatan nasional?',
    sql: `WITH verified_branch_revenue AS (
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
ORDER BY revenue_rank, branch_id;`,
  },
  {
    id: 'q2-vehicle-margin',
    title: 'Q2. Profitabilitas Bersih per Armada (Sewa vs Biaya Servis)',
    subtitle: '2 CTE + Multi-table JOIN + Aggregate + DENSE_RANK()',
    featuresUsed: ['Multiple CTE', 'LEFT JOIN', 'COALESCE + SUM', 'DENSE_RANK() OVER'],
    businessQuestion:
      'Unit kendaraan mana yang paling menguntungkan setelah pendapatan sewa terverifikasi dikurangi total biaya perawatan (maintenance_logs)?',
    sql: `WITH vehicle_revenue AS (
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
ORDER BY profit_rank, v.plate_number;`,
  },
  {
    id: 'q3-above-avg-customers',
    title: 'Q3. Pelanggan Bernilai Tinggi di Atas Rata-Rata Belanja',
    subtitle: 'Subquery (Scalar AVG) + Multi-table JOIN + HAVING + Window Share',
    featuresUsed: ['Subquery', 'INNER JOIN', 'GROUP BY', 'AVG() OVER'],
    businessQuestion:
      'Pelanggan terverifikasi mana saja yang total belanjanya (termasuk denda) melampaui rata-rata belanja seluruh pelanggan aktif?',
    sql: `WITH customer_totals AS (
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
ORDER BY total_spent DESC;`,
  },
  {
    id: 'q4-oneway-penalties',
    title: 'Q4. Analisis Sewa Antar-Cabang (One-Way) & Inspeksi Denda',
    subtitle: 'Self-JOIN Branches + LEFT JOIN Inspections + Subquery + SUM OVER',
    featuresUsed: ['Alias Self-JOIN', 'LEFT JOIN', 'CASE WHEN', 'SUM() OVER'],
    businessQuestion:
      'Transaksi mana yang dikembalikan di cabang berbeda atau memiliki denda keterlambatan/BBM/kerusakan saat inspeksi pengembalian?',
    sql: `WITH rental_audit AS (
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
ORDER BY verified_penalty DESC, booking_code;`,
  },
];

export function executeComplexQuery(
  queryId: string,
  db: RentalDatabase,
): QueryResultTable {
  switch (queryId) {
    case 'q1-branch-revenue': {
      const grouped = db.branches.map((b) => {
        const branchRentals = db.rentals.filter(
          (r) =>
            r.pickup_branch_id === b.branch_id &&
            (r.rental_status === 'Active' || r.rental_status === 'Completed'),
        );
        const rentalIds = new Set(branchRentals.map((r) => r.rental_id));
        const verifiedPayments = db.payments.filter(
          (p) => rentalIds.has(p.rental_id) && p.payment_status === 'Verified',
        );
        const rentalRevenue = verifiedPayments
          .filter((p) => p.penalty_amount === 0)
          .reduce((acc, p) => acc + p.amount_paid, 0);
        const penaltyRevenue = verifiedPayments.reduce(
          (acc, p) => acc + p.penalty_amount,
          0,
        );
        const grossRevenue = verifiedPayments.reduce(
          (acc, p) => acc + p.amount_paid,
          0,
        );
        return {
          branch_id: b.branch_id,
          branch_name: b.branch_name,
          city: b.city,
          total_rentals: branchRentals.length,
          rental_revenue: rentalRevenue,
          penalty_revenue: penaltyRevenue,
          gross_revenue: grossRevenue,
        };
      });

      const sorted = [...grouped].sort(
        (a, b) => b.gross_revenue - a.gross_revenue || a.branch_id - b.branch_id,
      );
      const totalGross = sorted.reduce((acc, r) => acc + r.gross_revenue, 0);
      let running = 0;

      const rows = sorted.map((row, idx) => {
        const rank =
          idx > 0 && row.gross_revenue === sorted[idx - 1].gross_revenue
            ? sorted.findIndex((x) => x.gross_revenue === row.gross_revenue) + 1
            : idx + 1;
        running += row.gross_revenue;
        const pct =
          totalGross > 0
            ? Number(((row.gross_revenue / totalGross) * 100).toFixed(2))
            : 0;
        return {
          revenue_rank: rank,
          branch_name: row.branch_name,
          city: row.city,
          total_rentals: row.total_rentals,
          rental_revenue: row.rental_revenue,
          penalty_revenue: row.penalty_revenue,
          gross_revenue: row.gross_revenue,
          contribution_pct: pct,
          cumulative_revenue: running,
        };
      });

      return {
        columns: [
          'revenue_rank',
          'branch_name',
          'city',
          'total_rentals',
          'rental_revenue',
          'penalty_revenue',
          'gross_revenue',
          'contribution_pct',
          'cumulative_revenue',
        ],
        rows,
        numericColumns: [
          'revenue_rank',
          'total_rentals',
          'rental_revenue',
          'penalty_revenue',
          'gross_revenue',
          'contribution_pct',
          'cumulative_revenue',
        ],
        currencyColumns: [
          'rental_revenue',
          'penalty_revenue',
          'gross_revenue',
          'cumulative_revenue',
        ],
        percentColumns: ['contribution_pct'],
      };
    }

    case 'q2-vehicle-margin': {
      const catMap = new Map(
        db.vehicle_categories.map((c) => [c.category_id, c.category_name]),
      );
      const items = db.vehicles.map((v) => {
        const activeRentals = db.rentals.filter(
          (r) =>
            r.vehicle_id === v.vehicle_id &&
            (r.rental_status === 'Active' || r.rental_status === 'Completed'),
        );
        const rentalIds = new Set(activeRentals.map((r) => r.rental_id));
        const totalIncome = db.payments
          .filter(
            (p) => rentalIds.has(p.rental_id) && p.payment_status === 'Verified',
          )
          .reduce((acc, p) => acc + p.amount_paid, 0);
        const tripCount = activeRentals.filter((r) =>
          db.payments.some(
            (p) => p.rental_id === r.rental_id && p.payment_status === 'Verified',
          ),
        ).length;
        const maintenanceCost = db.maintenance_logs
          .filter((m) => m.vehicle_id === v.vehicle_id)
          .reduce((acc, m) => acc + m.cost, 0);
        return {
          plate_number: v.plate_number,
          vehicle_name: `${v.brand} ${v.model}`,
          category_name: catMap.get(v.category_id) ?? '-',
          total_trips: tripCount,
          total_income: totalIncome,
          maintenance_cost: maintenanceCost,
          net_profit: totalIncome - maintenanceCost,
        };
      });

      const sorted = [...items].sort(
        (a, b) =>
          b.net_profit - a.net_profit ||
          a.plate_number.localeCompare(b.plate_number),
      );

      let denseRank = 0;
      let prevProfit: number | null = null;
      const rows = sorted.map((row) => {
        if (prevProfit === null || row.net_profit !== prevProfit) {
          denseRank += 1;
          prevProfit = row.net_profit;
        }
        return {
          profit_rank: denseRank,
          ...row,
        };
      });

      return {
        columns: [
          'profit_rank',
          'plate_number',
          'vehicle_name',
          'category_name',
          'total_trips',
          'total_income',
          'maintenance_cost',
          'net_profit',
        ],
        rows,
        numericColumns: [
          'profit_rank',
          'total_trips',
          'total_income',
          'maintenance_cost',
          'net_profit',
        ],
        currencyColumns: ['total_income', 'maintenance_cost', 'net_profit'],
      };
    }

    case 'q3-above-avg-customers': {
      const customerTotals = db.users
        .filter((u) => u.role === 'Customer')
        .map((u) => {
          const userRentals = db.rentals.filter((r) => r.user_id === u.user_id);
          const rentalIds = new Set(userRentals.map((r) => r.rental_id));
          const verifiedPayments = db.payments.filter(
            (p) => rentalIds.has(p.rental_id) && p.payment_status === 'Verified',
          );
          if (verifiedPayments.length === 0) return null;
          const paidRentalIds = new Set(verifiedPayments.map((p) => p.rental_id));
          return {
            full_name: u.full_name,
            verification_status: u.verification_status,
            rental_count: paidRentalIds.size,
            total_spent: verifiedPayments.reduce((a, p) => a + p.amount_paid, 0),
            total_penalty: verifiedPayments.reduce(
              (a, p) => a + p.penalty_amount,
              0,
            ),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const overallAvg =
        customerTotals.length > 0
          ? Math.round(
              customerTotals.reduce((a, c) => a + c.total_spent, 0) /
                customerTotals.length,
            )
          : 0;
      const aboveAvg = customerTotals
        .filter((c) => c.total_spent > overallAvg)
        .sort((a, b) => b.total_spent - a.total_spent);

      const rows = aboveAvg.map((c) => ({
        full_name: c.full_name,
        verification_status: c.verification_status,
        rental_count: c.rental_count,
        total_spent: c.total_spent,
        total_penalty: c.total_penalty,
        avg_customer_spend: overallAvg,
        variance_from_avg: c.total_spent - overallAvg,
      }));

      return {
        columns: [
          'full_name',
          'verification_status',
          'rental_count',
          'total_spent',
          'total_penalty',
          'avg_customer_spend',
          'variance_from_avg',
        ],
        rows,
        numericColumns: [
          'rental_count',
          'total_spent',
          'total_penalty',
          'avg_customer_spend',
          'variance_from_avg',
        ],
        currencyColumns: [
          'total_spent',
          'total_penalty',
          'avg_customer_spend',
          'variance_from_avg',
        ],
      };
    }

    case 'q4-oneway-penalties': {
      const userMap = new Map(db.users.map((u) => [u.user_id, u.full_name]));
      const branchMap = new Map(db.branches.map((b) => [b.branch_id, b.city]));

      const audit = db.rentals
        .filter((r) => r.rental_status === 'Completed')
        .map((r) => {
          const tripMode =
            r.pickup_branch_id !== r.return_branch_id
              ? 'One-Way'
              : 'Same Branch';
          const retInsp = db.inspections.find(
            (i) => i.rental_id === r.rental_id && i.stage === 'Return',
          );
          const verifiedPenalty = db.payments
            .filter(
              (p) =>
                p.rental_id === r.rental_id && p.payment_status === 'Verified',
            )
            .reduce((acc, p) => acc + p.penalty_amount, 0);
          return {
            booking_code: r.booking_code,
            customer_name: userMap.get(r.user_id) ?? '-',
            route: `${branchMap.get(r.pickup_branch_id) ?? '-'} → ${branchMap.get(r.return_branch_id) ?? '-'}`,
            trip_mode: tripMode,
            late_hours: retInsp?.late_hours ?? 0,
            return_fuel_pct: retInsp?.fuel_percentage ?? 100,
            damage_fee: retInsp?.damage_fee ?? 0,
            verified_penalty: verifiedPenalty,
          };
        })
        .filter((x) => x.trip_mode === 'One-Way' || x.verified_penalty > 0)
        .sort(
          (a, b) =>
            b.verified_penalty - a.verified_penalty ||
            a.booking_code.localeCompare(b.booking_code),
        );

      const sumByMode = new Map<string, number>();
      for (const row of audit) {
        sumByMode.set(
          row.trip_mode,
          (sumByMode.get(row.trip_mode) ?? 0) + row.verified_penalty,
        );
      }

      const rows = audit.map((row) => ({
        ...row,
        total_penalty_by_mode: sumByMode.get(row.trip_mode) ?? 0,
      }));

      return {
        columns: [
          'booking_code',
          'customer_name',
          'route',
          'trip_mode',
          'late_hours',
          'return_fuel_pct',
          'damage_fee',
          'verified_penalty',
          'total_penalty_by_mode',
        ],
        rows,
        numericColumns: [
          'late_hours',
          'return_fuel_pct',
          'damage_fee',
          'verified_penalty',
          'total_penalty_by_mode',
        ],
        currencyColumns: [
          'damage_fee',
          'verified_penalty',
          'total_penalty_by_mode',
        ],
        percentColumns: ['return_fuel_pct'],
      };
    }

    default:
      return { columns: [], rows: [], numericColumns: [] };
  }
}

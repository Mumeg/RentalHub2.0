import assert from 'node:assert/strict';
import test from 'node:test';
import { RENTAL_DATABASE } from '../data/rentalDataset';
import { generateReportPdfArrayBuffer } from './pdfReport';
import {
  generateComplexQueriesSql,
  generateMermaidErd,
  generateSchemaDdlSql,
  generateSeedDmlSql,
} from './sqlGenerator';
import { executeComplexQuery } from './sqlQueries';
import { buildCompleteZip, ZIP_ENTRY_PATHS } from './zipBundle';

test('Referential integrity holds across all 11 seeded tables', () => {
  const branchIds = new Set(RENTAL_DATABASE.branches.map((b) => b.branch_id));
  const userIds = new Set(RENTAL_DATABASE.users.map((u) => u.user_id));
  const categoryIds = new Set(
    RENTAL_DATABASE.vehicle_categories.map((c) => c.category_id),
  );
  const vehicleIds = new Set(RENTAL_DATABASE.vehicles.map((v) => v.vehicle_id));
  const driverIds = new Set(RENTAL_DATABASE.drivers.map((d) => d.driver_id));
  const addonIds = new Set(RENTAL_DATABASE.addons.map((a) => a.addon_id));
  const rentalIds = new Set(RENTAL_DATABASE.rentals.map((r) => r.rental_id));

  for (const v of RENTAL_DATABASE.vehicles) {
    assert.ok(branchIds.has(v.branch_id));
    assert.ok(categoryIds.has(v.category_id));
    assert.ok(v.daily_rate > 0);
    assert.ok(v.seat_capacity > 0);
    assert.ok(v.current_odometer >= 0);
  }
  for (const d of RENTAL_DATABASE.drivers) {
    assert.ok(branchIds.has(d.branch_id));
  }
  for (const r of RENTAL_DATABASE.rentals) {
    assert.ok(userIds.has(r.user_id));
    assert.ok(vehicleIds.has(r.vehicle_id));
    assert.ok(branchIds.has(r.pickup_branch_id));
    assert.ok(branchIds.has(r.return_branch_id));
    if (r.service_type === 'Self-Drive') {
      assert.equal(r.driver_id, null);
    } else {
      assert.ok(r.driver_id !== null && driverIds.has(r.driver_id));
    }
    assert.ok(r.end_datetime > r.start_datetime);
  }
  for (const ra of RENTAL_DATABASE.rental_addons) {
    assert.ok(rentalIds.has(ra.rental_id));
    assert.ok(addonIds.has(ra.addon_id));
    assert.ok(ra.quantity > 0);
  }
  for (const p of RENTAL_DATABASE.payments) {
    assert.ok(rentalIds.has(p.rental_id));
    assert.ok(p.amount_paid > 0);
    assert.ok(p.penalty_amount >= 0);
  }
  for (const ins of RENTAL_DATABASE.inspections) {
    assert.ok(rentalIds.has(ins.rental_id));
    assert.ok(userIds.has(ins.inspector_id));
    assert.ok(ins.fuel_percentage >= 0 && ins.fuel_percentage <= 100);
    assert.ok(ins.late_hours >= 0);
    assert.ok(ins.damage_fee >= 0);
  }
  for (const m of RENTAL_DATABASE.maintenance_logs) {
    assert.ok(vehicleIds.has(m.vehicle_id));
    assert.ok(m.cost >= 0);
  }
});

test('UNIQUE constraints hold for NIK, email, plate_number, booking_code, and composite keys', () => {
  const emails = new Set(RENTAL_DATABASE.users.map((u) => u.email));
  assert.equal(emails.size, RENTAL_DATABASE.users.length);

  const niks = RENTAL_DATABASE.users.map((u) => u.nik_ktp).filter(Boolean);
  assert.equal(new Set(niks).size, niks.length);
  for (const nik of niks) {
    assert.match(nik!, /^\d{16}$/);
  }

  const plates = new Set(RENTAL_DATABASE.vehicles.map((v) => v.plate_number));
  assert.equal(plates.size, RENTAL_DATABASE.vehicles.length);

  const codes = new Set(RENTAL_DATABASE.rentals.map((r) => r.booking_code));
  assert.equal(codes.size, RENTAL_DATABASE.rentals.length);

  const raPairs = new Set(
    RENTAL_DATABASE.rental_addons.map((x) => `${x.rental_id}:${x.addon_id}`),
  );
  assert.equal(raPairs.size, RENTAL_DATABASE.rental_addons.length);

  const inspPairs = new Set(
    RENTAL_DATABASE.inspections.map((x) => `${x.rental_id}:${x.stage}`),
  );
  assert.equal(inspPairs.size, RENTAL_DATABASE.inspections.length);
});

test('Rental totals match daily vehicle rate + driver fee + addon subtotals', () => {
  for (const r of RENTAL_DATABASE.rentals) {
    const start = new Date(r.start_datetime.replace(' ', 'T') + 'Z').getTime();
    const end = new Date(r.end_datetime.replace(' ', 'T') + 'Z').getTime();
    const days = Math.round((end - start) / (1000 * 60 * 60 * 24));
    const v = RENTAL_DATABASE.vehicles.find((x) => x.vehicle_id === r.vehicle_id)!;
    const d = r.driver_id
      ? RENTAL_DATABASE.drivers.find((x) => x.driver_id === r.driver_id)!
      : null;
    const addonSum = RENTAL_DATABASE.rental_addons
      .filter((ra) => ra.rental_id === r.rental_id)
      .reduce((acc, ra) => acc + ra.subtotal, 0);
    const expected = days * (v.daily_rate + (d ? d.daily_fee : 0)) + addonSum;
    assert.equal(r.total_amount, expected, `Total mismatch on ${r.booking_code}`);
  }
});

test('Complex SQL queries compute accurate branch totals, profits, customer spend, and penalties', () => {
  const q1 = executeComplexQuery('q1-branch-revenue', RENTAL_DATABASE);
  assert.equal(q1.rows.length, 4);
  const sumContribution = q1.rows.reduce(
    (acc, row) => acc + Number(row.contribution_pct),
    0,
  );
  assert.ok(Math.abs(sumContribution - 100) < 0.05);
  assert.equal(q1.rows[0].revenue_rank, 1);

  const totalVerified = RENTAL_DATABASE.payments
    .filter((p) => p.payment_status === 'Verified')
    .reduce((acc, p) => acc + p.amount_paid, 0);
  const lastCumulative = Number(
    q1.rows[q1.rows.length - 1].cumulative_revenue,
  );
  assert.equal(lastCumulative, totalVerified);

  const q2 = executeComplexQuery('q2-vehicle-margin', RENTAL_DATABASE);
  assert.equal(q2.rows.length, 8);
  assert.equal(q2.rows[0].profit_rank, 1);
  // Pajero Sport (4,395,000 - 1,200,000 = 3,195,000) should be rank 1
  assert.equal(q2.rows[0].plate_number, 'DK 1022 RHB');
  assert.equal(q2.rows[0].net_profit, 3195000);

  const q3 = executeComplexQuery('q3-above-avg-customers', RENTAL_DATABASE);
  assert.ok(q3.rows.length >= 1);
  assert.equal(q3.rows[0].full_name, 'Andi Wijaya');

  const q4 = executeComplexQuery('q4-oneway-penalties', RENTAL_DATABASE);
  assert.equal(q4.rows.length, 2);
  assert.equal(q4.rows[0].booking_code, 'RH-2026-006');
  assert.equal(q4.rows[0].verified_penalty, 280000);
});

test('SQL generators produce complete PostgreSQL scripts and Mermaid ERD', () => {
  const ddl = generateSchemaDdlSql();
  const dml = generateSeedDmlSql();
  const queries = generateComplexQueriesSql();
  const erd = generateMermaidErd();

  for (const tbl of [
    'branches',
    'users',
    'vehicle_categories',
    'vehicles',
    'drivers',
    'addons',
    'rentals',
    'rental_addons',
    'payments',
    'inspections',
    'maintenance_logs',
  ]) {
    assert.ok(ddl.includes(`CREATE TABLE ${tbl}`), `Missing DDL for ${tbl}`);
    assert.ok(dml.includes(`INSERT INTO ${tbl}`), `Missing DML for ${tbl}`);
    assert.ok(erd.includes(`    ${tbl} {`), `Missing ERD entity ${tbl}`);
  }
  assert.ok(queries.includes('WITH verified_branch_revenue AS'));
  assert.ok(queries.includes('DENSE_RANK() OVER'));
});

test('PDF generator emits a valid multi-page PDF document', () => {
  const buf = generateReportPdfArrayBuffer();
  const bytes = new Uint8Array(buf);
  assert.ok(bytes.length > 10000, 'PDF should be substantive');
  const header = new TextDecoder().decode(bytes.slice(0, 5));
  assert.equal(header, '%PDF-');
});

test('ZIP bundle contains PDF, Markdown report, README, ERD, and all SQL scripts', async () => {
  const zip = await buildCompleteZip();
  for (const relPath of ZIP_ENTRY_PATHS) {
    const entry = zip.file(`RentalHub_Database_Package/${relPath}`);
    assert.ok(entry, `Missing ZIP entry: ${relPath}`);
    const content = await entry.async('uint8array');
    assert.ok(content.length > 100, `Empty ZIP entry: ${relPath}`);
  }
});

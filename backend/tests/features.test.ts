import { pool } from '../src/config/db.js';
import { runDailyWork } from '../src/jobs.js';
import { syncBilling } from '../src/repositories/billingRepository.js';
import { dispatchDueEmails } from '../src/services/emailOutbox.service.js';
import {
  api,
  applyMigrations,
  createBuilding,
  createUser,
  day,
  emailKeys,
  resetDatabase,
  startMailServer,
  type TestUser,
} from './helpers.js';

const mail = startMailServer();
let landlord: TestUser;
let tenant: TestUser;
let technician: TestUser;

const unitStatus = async (id: string) =>
  (await pool.query('SELECT status FROM units WHERE id = $1', [id])).rows[0].status as string;

async function leaseTo(
  user: TestUser,
  building: { id: string; unitIds: string[] },
  startDate: string,
  endDate: string,
  extra: object = {}
) {
  // A tenant can be chosen once they are linked to the landlord.
  await pool.query('UPDATE users SET landlord_id = $2 WHERE id = $1', [user.id, landlord.id]);
  return api(landlord).post('/leases', {
    buildingId: building.id,
    unitId: building.unitIds[0],
    tenantId: user.id,
    startDate,
    endDate,
    monthlyRent: 1000,
    deposit: 500,
    paymentDueDay: 1,
    rules: 'No smoking',
    ...extra,
  });
}

/** The landlord accepts a request by setting its lease and sending it to the tenant. */
const acceptRequest = (request: Record<string, unknown>, extra: object = {}) =>
  api(landlord).post('/leases', {
    rentalRequestId: request.id,
    buildingId: request.buildingId,
    unitId: request.unitId,
    tenantId: request.tenantId,
    startDate: request.startDate,
    endDate: request.endDate,
    monthlyRent: request.monthlyRent,
    deposit: request.deposit,
    paymentDueDay: request.paymentDueDay,
    rules: 'No smoking',
    ...extra,
  });

const answer = (user: TestUser, leaseId: string, verb: 'sign' | 'deny', body: object) =>
  api(user).patch(`/rental-requests/leases/${leaseId}/${verb}`, body);

/** A lease the tenant already accepted. */
async function runningLease(...args: Parameters<typeof leaseTo>) {
  const lease = (await leaseTo(...args)).body.data;
  await answer(args[0], lease.id, 'sign', { signature: 'T T' });
  await pool.query('UPDATE leases SET tenant_signed_at = start_date WHERE id = $1', [lease.id]);
  return lease;
}

beforeAll(async () => {
  await mail.start();
});

beforeEach(async () => {
  await resetDatabase();
  await applyMigrations();
  landlord = await createUser('landlord');
  tenant = await createUser('tenant');
  technician = await createUser('technician', landlord.id);
  // The rule row normally appears the first time bills are updated.
  await syncBilling();
  mail.mails.length = 0;
  mail.state.failNext = 0;
});

afterEach(async () => {
  // Let emails started in the background finish before the tables are dropped.
  await dispatchDueEmails();
  await new Promise((resolve) => setTimeout(resolve, 60));
});

afterAll(async () => {
  await pool.end();
  await mail.stop();
});

describe('migrations', () => {
  it('can run twice and turn tenantless leases into offered terms', async () => {
    const building = await createBuilding(landlord.id, [900]);
    await pool.query(
      `INSERT INTO leases (unit_id, tenant_id, start_date, end_date, monthly_rent, deposit, payment_due_day, rules)
       VALUES ($1, NULL, '2026-01-01', '2026-12-31', 900, 700, 3, 'Old rules')`,
      [building.unitIds[0]]
    );
    await applyMigrations();
    await applyMigrations();

    const terms = await api(landlord).get('/lease-terms');
    expect(terms.body.data).toHaveLength(1);
    expect(terms.body.data[0]).toMatchObject({ deposit: 700, paymentDueDay: 3, rules: 'Old rules', durationMonths: 12 });

    const requested = await api(tenant).post('/rental-requests', {
      unitId: building.unitIds[0], startDate: await day(5),
    });
    expect(requested.status).toBe(201);
    expect(requested.body.data.deposit).toBe(700);
    expect((await acceptRequest(requested.body.data)).status).toBe(201);
  });
});

describe('leases for buildings and units', () => {
  it('offers building terms to every unit unless the unit has its own', async () => {
    const building = await createBuilding(landlord.id, [1000, 2000]);
    const base = { buildingId: building.id, durationMonths: 24, paymentDueDay: 5 };
    expect((await api(landlord).put('/lease-terms', { ...base, depositMonths: 1, rules: 'Building rules' })).status).toBe(200);
    const unitTerms = await api(landlord).put('/lease-terms', {
      ...base, unitId: building.unitIds[1], deposit: 999, durationMonths: 6, monthlyRent: 2100, rules: 'Unit rules',
    });
    expect(unitTerms.status).toBe(200);

    const discover = await api(tenant).get('/public/buildings');
    const units = discover.body.data.buildings[0].units;
    expect(units[0].lease_preview).toMatchObject({ suggested_deposit: 1000, rules: 'Building rules', default_duration_months: 24, payment_due_day: 5 });
    expect(units[1].lease_preview).toMatchObject({ suggested_deposit: 999, rules: 'Unit rules', default_duration_months: 6 });
    expect(units[1].monthly_rent).toBe(2100);
    expect(units.every((u: { status: string }) => u.status === 'vacant')).toBe(true);

    // The lease length is the landlord's: whatever a tenant sends is ignored.
    const requested = await api(tenant).post('/rental-requests', {
      unitId: building.unitIds[1], startDate: await day(5), durationMonths: 60,
    });
    expect(requested.body.data.durationMonths).toBe(6);

    // Saving again replaces, and another landlord cannot touch it.
    await api(landlord).put('/lease-terms', { ...base, depositMonths: 3, rules: 'New rules' });
    const list = await api(landlord).get('/lease-terms');
    expect(list.body.data).toHaveLength(2);
    const other = await createUser('landlord');
    expect((await api(other).put('/lease-terms', { ...base, depositMonths: 1, rules: 'x' })).status).toBe(404);
    expect((await api(other).delete(`/lease-terms/${list.body.data[0].id}`)).status).toBe(404);
    expect((await api(landlord).delete(`/lease-terms/${list.body.data[0].id}`)).status).toBe(204);
  });

  it('refuses a lease without a tenant', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const res = await leaseTo(tenant, building, await day(0), await day(364), { tenantId: '' });
    expect(res.status).toBe(400);
    expect(await unitStatus(building.unitIds[0]!)).toBe('vacant');
  });

  it('leases a whole building at each unit rent, or nothing at all', async () => {
    const building = await createBuilding(landlord.id, [1000, 1500, 2000]);
    await pool.query('UPDATE users SET landlord_id = $2 WHERE id = $1', [tenant.id, landlord.id]);
    const body = {
      buildingId: building.id, tenantId: tenant.id, startDate: await day(0), endDate: await day(364),
      depositMonths: 2, paymentDueDay: 1, rules: 'Rules',
    };
    await pool.query("UPDATE units SET status = 'under_maintenance' WHERE id = $1", [building.unitIds[1]]);
    const refused = await api(landlord).post('/leases/building', body);
    expect(refused.status).toBe(409);
    expect(refused.body.units).toEqual(['102']);
    expect((await pool.query('SELECT COUNT(*)::int AS n FROM leases')).rows[0].n).toBe(0);

    await pool.query("UPDATE units SET status = 'vacant'");
    const waiting = await createUser('tenant');
    const request = await api(waiting).post('/rental-requests', {
      unitId: building.unitIds[2], startDate: await day(1),
    });
    const done = await api(landlord).post('/leases/building', body);
    expect(done.status).toBe(201);
    expect(done.body.data.map((l: { monthlyRent: number; deposit: number }) => [l.monthlyRent, l.deposit]))
      .toEqual([[1000, 2000], [1500, 3000], [2000, 4000]]);
    for (const id of building.unitIds) expect(await unitStatus(id)).toBe('occupied');
    expect(await emailKeys('lease-ready')).toHaveLength(1);
    expect(await emailKeys('request-declined')).toEqual([]);
    for (const lease of done.body.data) {
      expect((await answer(tenant, lease.id, 'sign', { signature: 'T T' })).status).toBe(200);
    }
    expect(await emailKeys('request-declined')).toEqual([`request-declined:${request.body.data.id}`]);
  });

  it('holds the unit for one tenant and declines the others only when they accept', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const unitId = building.unitIds[0]!;
    const other = await createUser('tenant');
    const body = { unitId, startDate: await day(3) };
    const first = await api(tenant).post('/rental-requests', body);
    const second = await api(other).post('/rental-requests', body);
    expect([first.status, second.status]).toEqual([201, 201]);
    expect((await api(tenant).post('/rental-requests', body)).status).toBe(409);
    expect((await api(tenant).post('/rental-requests', { ...body, startDate: '2020-01-01' })).status).toBe(400);
    await pool.query("UPDATE rental_requests SET document_url = '/uploads/leases/a.pdf', document_name = 'a.pdf'");

    const results = await Promise.all([acceptRequest(first.body.data), acceptRequest(second.body.data)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    const lease = results.find((r) => r.status === 201)!.body.data;
    expect(lease).toMatchObject({ awaitingTenant: true, tenantAccepted: false, documentName: 'a.pdf' });
    const [chosen, waiting] = lease.tenantId === tenant.id ? [tenant, other] : [other, tenant];

    expect(await unitStatus(unitId)).toBe('occupied');
    expect((await api(landlord).get('/units')).body.data[0].awaitingTenant).toBe(true);
    expect((await api(await createUser('tenant')).post('/rental-requests', body)).status).toBe(409);
    const requests = (await api(landlord).get('/rental-requests')).body.data;
    expect(requests.map((r: { status: string; leaseAnswer: string | null; unitOnHold: boolean }) => [r.status, r.leaseAnswer, r.unitOnHold]))
      .toEqual([['pending', null, true], ['approved', 'waiting', true]]);
    expect(await emailKeys('request-created')).toHaveLength(2);
    expect(await emailKeys('request-approved')).toHaveLength(1);
    expect(await emailKeys('request-declined')).toHaveLength(0);

    // Only the tenant it was sent to can answer, and only once.
    expect((await answer(waiting, lease.id, 'sign', { signature: 'X Y' })).status).toBe(409);
    const signed = await answer(chosen, lease.id, 'sign', { signature: 'My Name' });
    expect(signed.body.data).toMatchObject({ awaitingTenant: false, tenantAccepted: true, tenantSignature: 'My Name' });
    expect((await answer(chosen, lease.id, 'deny', {})).status).toBe(409);
    expect((await pool.query('SELECT status FROM rental_requests ORDER BY status')).rows.map((r) => r.status)).toEqual(['approved', 'rejected']);
    expect(await emailKeys('lease-signed')).toHaveLength(1);
    expect(await emailKeys('request-declined')).toHaveLength(1);
  });

  it('frees the unit when the tenant denies, so the next request can be accepted', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const unitId = building.unitIds[0]!;
    const other = await createUser('tenant');
    const body = { unitId, startDate: await day(0) };
    const first = (await api(tenant).post('/rental-requests', body)).body.data;
    const second = (await api(other).post('/rental-requests', body)).body.data;
    const lease = (await acceptRequest(first)).body.data;
    expect((await answer(other, lease.id, 'deny', {})).status).toBe(409);
    const denied = await answer(tenant, lease.id, 'deny', { reason: 'Too expensive' });
    expect(denied.body.data).toMatchObject({ status: 'terminated', awaitingTenant: false, declineReason: 'Too expensive' });
    expect(await unitStatus(unitId)).toBe('vacant');
    expect((await answer(tenant, lease.id, 'sign', { signature: 'T T' })).status).toBe(409);
    expect((await api(tenant).get('/rental-requests/mine')).body.data.requests[0].leaseAnswer).toBe('denied');
    expect(await emailKeys('lease-denied')).toHaveLength(1);
    expect((await acceptRequest(second)).status).toBe(201);
    // The tenant who denied can ask again once the landlord takes the second lease back.
    const secondLease = (await api(landlord).get('/leases')).body.data[0];
    expect((await api(landlord).patch(`/leases/${secondLease.id}/terminate`)).status).toBe(200);
    expect(await emailKeys('lease-withdrawn')).toHaveLength(1);
    expect((await answer(other, secondLease.id, 'sign', { signature: 'X Y' })).status).toBe(409);
    expect(await unitStatus(unitId)).toBe('vacant');
    expect((await api(tenant).post('/rental-requests', body)).status).toBe(201);
  });

  it('bills nothing and allows no tickets until the tenant accepts', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const lease = (await leaseTo(tenant, building, await day(-70), await day(295))).body.data;
    await pool.query("UPDATE leases SET created_at = NOW() - INTERVAL '70 days'");
    await pool.query('UPDATE late_fee_policies SET effective_from = CURRENT_DATE - 100');
    await syncBilling();
    expect((await pool.query('SELECT 1 FROM rent_records')).rows).toHaveLength(0);
    expect((await api(tenant).get('/tenant/tickets/options')).body.data.leases).toHaveLength(0);
    const report = async () => (await api(landlord).get('/financial-report')).body.data.summary;
    expect(await report()).toMatchObject({ activeLeasesCount: 0, occupiedUnits: 0 });

    await answer(tenant, lease.id, 'sign', { signature: 'T T' });
    await syncBilling();
    // Months before the signature are owed, but they are due today at the earliest: no late fee.
    const bills = await pool.query('SELECT late_fee::float, due_date >= CURRENT_DATE AS fair FROM rent_records');
    expect(bills.rows.length).toBeGreaterThanOrEqual(2);
    expect(bills.rows.every((bill) => bill.fair && bill.late_fee === 0)).toBe(true);
    expect((await api(tenant).get('/tenant/tickets/options')).body.data.leases).toHaveLength(1);
    expect(await report()).toMatchObject({ activeLeasesCount: 1, occupiedUnits: 1 });
  });

  it('blocks a second tenant for the same dates and protects leased units', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const unitId = building.unitIds[0]!;
    expect((await leaseTo(tenant, building, await day(0), await day(364))).status).toBe(201);
    const other = await createUser('tenant');
    const overlap = await leaseTo(other, building, await day(100), await day(500));
    expect(overlap.status).toBe(409);
    expect(overlap.body.overlap.suggestedStartDate).toBe(await day(365));

    const unit = (await api(landlord).get('/units')).body.data[0];
    const edited = await api(landlord).put(`/units/${unitId}`, { ...unit, status: 'vacant' });
    expect(edited.status).toBe(409);
    expect((await api(landlord).delete(`/units/${unitId}`)).status).toBe(409);
    expect((await api(landlord).delete(`/buildings/${building.id}`)).status).toBe(409);
  });

  it('expires ended leases, frees the unit, and keeps history', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const lease = await leaseTo(tenant, building, await day(-400), await day(-1));
    expect(lease.status).toBe(201);
    const leases = await api(landlord).get('/leases');
    expect(leases.body.data[0].status).toBe('expired');
    expect(await unitStatus(building.unitIds[0]!)).toBe('vacant');
  });

  it('renews with a new lease and keeps the old one', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const lease = (await leaseTo(tenant, building, await day(-300), await day(20))).body.data;
    await api(tenant).patch(`/rental-requests/leases/${lease.id}/sign`, { signature: 'T T' });
    const terms = { monthlyRent: 1100, deposit: 500, paymentDueDay: 1, rules: 'R' };
    const tooEarly = await api(landlord).patch(`/leases/${lease.id}/renew`, { ...terms, startDate: await day(10), endDate: await day(400) });
    expect(tooEarly.status).toBe(409);
    const renewed = await api(landlord).patch(`/leases/${lease.id}/renew`, { ...terms, startDate: await day(21), endDate: await day(385) });
    expect(renewed.status).toBe(200);
    expect(renewed.body.data.id).not.toBe(lease.id);
    expect(renewed.body.data.tenantAccepted).toBe(false);

    const all = (await api(landlord).get('/leases')).body.data;
    expect(all).toHaveLength(2);
    expect(all.find((l: { id: string }) => l.id === lease.id)).toMatchObject({ monthlyRent: 1000, tenantAccepted: true });
    const unit = (await api(landlord).get('/units')).body.data[0];
    expect(unit).toMatchObject({ activeLeaseId: lease.id, awaitingTenant: false });

    // Denying a renewal leaves the current lease running.
    expect((await answer(tenant, renewed.body.data.id, 'deny', {})).status).toBe(200);
    expect(await unitStatus(building.unitIds[0]!)).toBe('occupied');
    expect((await api(landlord).get('/leases')).body.data.map((l: { status: string }) => l.status).sort()).toEqual(['active', 'terminated']);
  });

  it('ending a lease frees the unit and drops bills that were not due yet', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const lease = (await leaseTo(tenant, building, await day(-60), await day(300))).body.data;
    await pool.query(
      "INSERT INTO rent_records (lease_id, period_month, due_date, amount_due) VALUES ($1, '2030-01-01', '2030-01-01', 1000)",
      [lease.id]
    );
    expect((await api(landlord).patch(`/leases/${lease.id}/terminate`)).status).toBe(200);
    expect(await unitStatus(building.unitIds[0]!)).toBe('vacant');
    const future = await pool.query('SELECT 1 FROM rent_records WHERE due_date > CURRENT_DATE');
    expect(future.rows).toHaveLength(0);
  });
});

describe('rent bills and late fees', () => {
  async function overdueBill(daysLate: number) {
    const building = await createBuilding(landlord.id, [1000]);
    const lease = await runningLease(tenant, building, await day(-5), await day(359));
    await pool.query('DELETE FROM rent_records');
    await pool.query("UPDATE late_fee_policies SET effective_from = CURRENT_DATE - 100");
    const bill = await pool.query(
      `INSERT INTO rent_records (lease_id, period_month, due_date, amount_due, status)
       VALUES ($1, date_trunc('month', CURRENT_DATE), CURRENT_DATE - $2::int, 1000, 'overdue') RETURNING id`,
      [lease.id, daysLate]
    );
    return bill.rows[0].id as string;
  }
  const readBill = async (id: string) =>
    (await pool.query('SELECT amount_due::float, late_fee::float, status FROM rent_records WHERE id = $1', [id])).rows[0];

  it('creates exactly 12 bills for a 12-month lease that starts mid-month', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const lease = (await leaseTo(tenant, building, '2024-01-15', '2025-01-14')).body.data;
    // Already over, so it can no longer be accepted through the portal.
    await pool.query("UPDATE leases SET created_at = '2024-01-10', awaiting_tenant = FALSE WHERE id = $1", [lease.id]);
    await syncBilling();
    await syncBilling();
    const bills = await pool.query("SELECT to_char(due_date, 'YYYY-MM-DD') AS d FROM rent_records ORDER BY due_date");
    expect(bills.rows).toHaveLength(12);
    expect(bills.rows[0].d).toBe('2024-02-01');
    expect(bills.rows[11].d).toBe('2025-01-01');
  });

  it('adds 5% once, only after 5 days', async () => {
    const onTime = await overdueBill(5);
    await syncBilling();
    expect((await readBill(onTime)).late_fee).toBe(0);
    await pool.query('UPDATE rent_records SET due_date = due_date - 1 WHERE id = $1', [onTime]);
    await syncBilling();
    await syncBilling();
    expect(await readBill(onTime)).toEqual({ amount_due: 1050, late_fee: 50, status: 'overdue' });
  });

  it('shows the fee to both sides and collects it', async () => {
    const id = await overdueBill(8);
    await pool.query("INSERT INTO payments (rent_record_id, amount, recorded_by) VALUES ($1, 400, $2)", [id, landlord.id]);
    await pool.query("UPDATE rent_records SET amount_paid = 400, status = 'partial' WHERE id = $1", [id]);
    const mine = await api(tenant).get('/tenant/payments');
    expect(mine.body.data.bills[0]).toMatchObject({ baseAmount: 1000, lateFee: 50, amountPaid: 400, balance: 650, isOverdue: true });
    expect(mine.body.data.payments[0].amount).toBe(400);
    expect((await api(landlord).post(`/rent-ledger/${id}/payments`, { amount: 651, method: 'cash' })).status).toBe(409);
    const paid = await api(landlord).post(`/rent-ledger/${id}/payments`, { amount: 650, method: 'cash' });
    expect(paid.body.data).toMatchObject({ status: 'paid', lateFee: 50, amountDue: 1050 });
    expect((await api(landlord).patch(`/rent-ledger/${id}/waive-late-fee`)).status).toBe(409);
    expect((await api(landlord).get('/rent-ledger/history')).body.data).toHaveLength(2);
  });

  it('lets only the owner remove a fee, and it stays removed', async () => {
    const id = await overdueBill(8);
    await syncBilling();
    const other = await createUser('landlord');
    expect((await api(other).patch(`/rent-ledger/${id}/waive-late-fee`)).status).toBe(409);
    expect((await api(landlord).patch(`/rent-ledger/${id}/waive-late-fee`)).status).toBe(204);
    await syncBilling();
    expect(await readBill(id)).toMatchObject({ amount_due: 1000, late_fee: 0 });
  });

  it('follows the landlord settings and never charges the past', async () => {
    const id = await overdueBill(8);
    const settings = { feeType: 'percent', amount: 5, graceDays: 5 };
    await api(landlord).put('/landlord/late-fee-policy', { ...settings, enabled: false });
    await syncBilling();
    expect((await readBill(id)).late_fee).toBe(0);
    const on = await api(landlord).put('/landlord/late-fee-policy', { ...settings, enabled: true });
    expect(on.body.data.effectiveFrom).toBe(await day(0));
    await syncBilling();
    expect((await readBill(id)).late_fee).toBe(0);

    await pool.query('UPDATE late_fee_policies SET effective_from = CURRENT_DATE - 100');
    await api(landlord).put('/landlord/late-fee-policy', { enabled: true, feeType: 'fixed', amount: 30, graceDays: 2 });
    await syncBilling();
    expect((await readBill(id)).late_fee).toBe(30);
    expect((await api(landlord).put('/landlord/late-fee-policy', { ...settings, enabled: true, amount: 101 })).status).toBe(400);
    expect((await api(tenant).get('/landlord/late-fee-policy')).status).toBe(403);
  });
});

describe('maintenance tickets', () => {
  it('emails each person, bills the repair, adds the fee and keeps the timeline', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const lease = await runningLease(tenant, building, await day(-5), await day(359));
    const category = (await pool.query('SELECT id FROM ticket_categories LIMIT 1')).rows[0].id;
    const created = await api(tenant).post('/tenant/tickets', {
      leaseId: lease.id, categoryId: category, title: '<b>Leak</b> here', description: 'Water & more', priority: 'high',
    });
    expect(created.status).toBe(201);
    const id = created.body.data.id as string;
    await api(landlord).patch(`/landlord/tickets/${id}/assignment`, { technicianId: technician.id });
    await api(technician).patch(`/tickets/assigned/${id}/status`, { status: 'in_progress' });
    const resolved = await api(technician).patch(`/tickets/assigned/${id}/status`, { status: 'resolved', note: 'Fixed the pipe', repairCost: 200 });
    expect(resolved.status).toBe(200);

    await new Promise((resolve) => setTimeout(resolve, 400));
    const to = (user: TestUser, subject: string) =>
      mail.mails.filter((m) => m.to === user.email && m.raw.includes(`Subject: ${subject}`));
    expect(to(landlord, 'New maintenance ticket')).toHaveLength(1);
    expect(to(technician, 'New job')).toHaveLength(1);
    expect(to(tenant, 'Your ticket is resolved')).toHaveLength(1);
    expect(to(landlord, 'Ticket resolved')).toHaveLength(1);
    expect(to(landlord, 'New maintenance ticket')[0]!.raw).toContain('&lt;b&gt;Leak&lt;/b&gt;');

    const history = await api(tenant).get(`/tenant/tickets/${id}/history`);
    expect(history.body.data.items.map((h: { newStatus: string }) => h.newStatus)).toEqual(['open', 'assigned', 'in_progress', 'resolved']);
    expect((await api(landlord).get(`/landlord/tickets/${id}/history`)).status).toBe(200);
    expect((await api(await createUser('tenant')).get(`/tenant/tickets/${id}/history`)).status).toBe(404);

    let bill = (await api(landlord).get('/maintenance-pay')).body.data.items[0];
    expect(bill).toMatchObject({ repairCost: 200, lateFee: 0, paymentDueDate: await day(14) });
    await pool.query('UPDATE late_fee_policies SET effective_from = CURRENT_DATE - 100');
    await pool.query('UPDATE maintenance_tickets SET payment_due_date = CURRENT_DATE - 6');
    bill = (await api(landlord).get('/maintenance-pay')).body.data.items[0];
    expect(bill).toMatchObject({ repairCost: 200, lateFee: 10, totalDue: 210 });
    await api(landlord).post(`/maintenance-pay/${id}/pay`, { method: 'cash' });
    expect((await api(landlord).get('/maintenance-pay')).body.data.summary.collectedAmount).toBe(210);
    const report = await api(landlord).get('/financial-report');
    expect(report.body.data.summary.totalMaintenancePaid).toBe(210);
    expect((await api(tenant).get('/tenant/payments')).body.data.payments[0].amount).toBe(210);
  });
});

describe('email reminders', () => {
  it('sends each reminder once, at the right time, and skips old debts', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    const lease = await runningLease(tenant, building, await day(-300), await day(25));
    await pool.query('DELETE FROM rent_records');
    const offsets = [3, 0, -2, -90];
    for (const [index, offset] of offsets.entries()) {
      await pool.query(
        `INSERT INTO rent_records (lease_id, period_month, due_date, amount_due) VALUES ($1, $2, CURRENT_DATE + $3::int, 1000)`,
        [lease.id, `2020-0${index + 1}-01`, offset]
      );
    }
    const at = (hour: number) => new Date(2026, 5, 1, hour);
    const billEmails = async () => (await emailKeys('bill-')).map((key) => key.split(':')[0]).sort();
    await runDailyWork(at(6));
    expect(await billEmails()).toEqual([]);
    await runDailyWork(at(9));
    await runDailyWork(at(10));
    const keys = await billEmails();
    expect(keys.filter((k) => k === 'bill-soon').length).toBeGreaterThanOrEqual(1);
    expect(keys.filter((k) => k === 'bill-today').length).toBeGreaterThanOrEqual(1);
    expect(keys.filter((k) => k === 'bill-overdue').length).toBeGreaterThanOrEqual(1);
    expect(keys.length).toBe(new Set(await emailKeys('bill-')).size);
    const old = await pool.query('SELECT id FROM rent_records WHERE due_date = CURRENT_DATE - 90');
    expect((await emailKeys('bill-')).some((key) => key.includes(old.rows[0].id))).toBe(false);
    expect(await emailKeys('lease-ending')).toHaveLength(2);
  });

  it('tries again after the mail server refuses', async () => {
    const building = await createBuilding(landlord.id, [1000]);
    mail.state.failNext = 1;
    await api(tenant).post('/rental-requests', {
      unitId: building.unitIds[0], startDate: await day(1),
    });
    await new Promise((resolve) => setTimeout(resolve, 200));
    const read = async () => (await pool.query('SELECT status, attempts FROM email_outbox')).rows[0];
    expect(await read()).toEqual({ status: 'pending', attempts: 1 });
    await pool.query('UPDATE email_outbox SET next_attempt_at = NOW()');
    await Promise.all([dispatchDueEmails(), dispatchDueEmails()]);
    expect(await read()).toEqual({ status: 'sent', attempts: 2 });
    expect(mail.mails).toHaveLength(1);
  });
});

describe('admin history', () => {
  it('lists status changes for admins only', async () => {
    const admin = await createUser('admin');
    await api(admin).patch(`/admin/landlords/${landlord.id}/status`, { is_active: false, reason: 'Missing papers' });
    const history = await api(admin).get('/admin/landlords/history');
    expect(history.body.data.items[0]).toMatchObject({ action: 'suspended', reason: 'Missing papers' });
    expect((await api(tenant).get('/admin/landlords/history')).status).toBe(403);
  });
});

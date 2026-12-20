import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
const base = 'http://127.0.0.1:8086';
const database = process.env.KRUSHI_SMOKE_DISPOSABLE_DATABASE;
if (!database || !/^krushisetu_(?:smoke_[a-z0-9_]+|m4_validation)$/.test(database)) throw new Error('Set KRUSHI_SMOKE_DISPOSABLE_DATABASE to a disposable krushisetu_smoke_* database. Synthetic records will be created.');
const sql = statement => execFileSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-U', 'krushisetu', '-d', database, '-Atc', statement], { encoding: 'utf8' }).trim();
class Session {
  cookie = '';
  async req(path, options = {}) { const r = await fetch(base + path, { ...options, headers: { ...(this.cookie ? { cookie: this.cookie } : {}), ...options.headers } }); for (const c of r.headers.getSetCookie()) if (c.startsWith('JSESSIONID=')) this.cookie = c.split(';')[0]; return r; }
  async token() { const r = await this.req('/api/v1/auth/csrf'); assert.equal(r.status, 200); return r.json(); }
  async post(path, body, key) { const token = await this.token(); return this.req(path, { method: 'POST', headers: { 'Content-Type': 'application/json', [token.headerName]: token.token, ...(key ? { 'Idempotency-Key': key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }); }
}
const suffix = Date.now();
async function register(session, role, label) { const account = { email: `${label}-${suffix}@example.invalid`, password: 'local-test-password', role, displayName: label }; assert.equal((await session.post('/api/v1/auth/register', account)).status, 201); return account; }
async function login(session, account) { assert.equal((await session.post('/api/v1/auth/login', { email: account.email, password: account.password })).status, 200); }
const farmer = new Session(), otherFarmer = new Session(), coordinator = new Session(), otherCoordinator = new Session(), consumer = new Session();
const f = await register(farmer, 'FARMER', 'farmer'); await login(farmer, f);
const f2 = await register(otherFarmer, 'FARMER', 'other-farmer'); await login(otherFarmer, f2);
const c = await register(coordinator, 'CONSUMER', 'coordinator'); const c2 = await register(otherCoordinator, 'CONSUMER', 'other-coordinator');
sql(`UPDATE accounts SET role='COORDINATOR' WHERE email IN ('${c.email}', '${c2.email}')`); await login(coordinator, c); await login(otherCoordinator, c2);
const u = await register(consumer, 'CONSUMER', 'consumer'); await login(consumer, u);
const catalog = await (await farmer.req('/api/v1/products')).json();
const lotResponse = await farmer.post('/api/v1/farmer/harvest-lots', { productId: catalog.content[0].id, quantity: '4', unit: 'KG', harvestDate: '2099-01-01', grade: 'A', pricePerUnit: '25.50' }); assert.equal(lotResponse.status, 201); const lot = await lotResponse.json();
assert.equal((await coordinator.post(`/api/v1/coordinator/harvest-lots/${lot.id}/review`)).status, 200);
const deadline = Date.now() + 3600000;
const offerResponse = await coordinator.post('/api/v1/coordinator/offers', { lotId: lot.id, quantity: '4', community: 'Test', pickupLocation: 'Hall', orderDeadline: new Date(deadline).toISOString(), pickupStart: new Date(deadline + 3600000).toISOString(), pickupEnd: new Date(deadline + 7200000).toISOString() }); assert.equal(offerResponse.status, 201); const offer = await offerResponse.json();
const orderResponse = await consumer.post('/api/v1/orders', { offerId: offer.id, quantity: '1' }, randomUUID()); assert.equal(orderResponse.status, 201); const order = await orderResponse.json(); const path = `/api/v1/coordinator/orders/${order.id}`;
assert.equal((await coordinator.post(`${path}/fulfillment`, { status: 'READY_FOR_PICKUP' })).status, 409);
assert.equal((await otherCoordinator.post(`${path}/fulfillment`, { status: 'READY_FOR_PICKUP' })).status, 404);
// Only this disposable test database is modified to simulate time passing.
sql(`UPDATE reservation_orders SET order_deadline=now()-interval '2 hours', pickup_start=now()-interval '1 hour', pickup_end=now()+interval '1 hour' WHERE id='${order.id}'`);
assert.equal((await coordinator.post(`${path}/fulfillment`, { status: 'READY_FOR_PICKUP' })).status, 200);
const paymentKey = randomUUID(); const payment = await Promise.all([coordinator.post(`${path}/mock-payment`, undefined, paymentKey), coordinator.post(`${path}/mock-payment`, undefined, paymentKey)]); assert.deepEqual(payment.map(r => r.status).sort(), [200, 201]);
assert.equal((await coordinator.post(`${path}/fulfillment`, { status: 'PICKED_UP' })).status, 200);
const settlementKey = randomUUID(); const settlement = await Promise.all([coordinator.post(`${path}/mock-settlement`, { payoutAmount: '20.00' }, settlementKey), coordinator.post(`${path}/mock-settlement`, { payoutAmount: '20.00' }, settlementKey)]); assert.deepEqual(settlement.map(r => r.status).sort(), [200, 201]);
assert.equal((await coordinator.post(`${path}/mock-settlement`, { payoutAmount: '19.00' }, settlementKey)).status, 409);
const consumerOrder = await (await consumer.req(`/api/v1/orders/${order.id}`)).json(); assert.equal(consumerOrder.fulfillmentStatus, 'PICKED_UP'); assert.equal(consumerOrder.paymentStatus, 'MOCK_RECORDED');
assert.equal((await (await farmer.req('/api/v1/farmer/settlements')).json()).content[0].amount, '20.00'); assert.equal((await (await otherFarmer.req('/api/v1/farmer/settlements')).json()).content.length, 0);
assert.equal(sql(`SELECT count(*) FROM supply_audit_events WHERE subject_id='${order.id}' AND action IN ('FULFILLMENT_READY','PICKUP_RECORDED','MOCK_PAYMENT_RECORDED','MOCK_SETTLEMENT_RECORDED')`), '4');
console.log('PostgreSQL fulfillment smoke passed: deadlines, ownership, concurrent retry keys, pickup, mock records, farmer isolation and audit.');

import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
const base = 'http://127.0.0.1:8086';
const database = process.env.KRUSHI_SMOKE_DISPOSABLE_DATABASE;
if (!database || !/^krushisetu_(?:smoke_[a-z0-9_]+|m3_validation)$/.test(database)) {
  throw new Error('Set KRUSHI_SMOKE_DISPOSABLE_DATABASE to a dedicated krushisetu_smoke_* database. This test creates synthetic records.');
}
class Session {
  cookie = '';
  async req(path, opts = {}) {
    const r = await fetch(base + path, { ...opts, headers: { ...(this.cookie ? { cookie: this.cookie } : {}), ...opts.headers } });
    for (const c of r.headers.getSetCookie()) if (c.startsWith('JSESSIONID=')) this.cookie = c.split(';')[0];
    return r;
  }
  async token() { const response = await this.req('/api/v1/auth/csrf'); assert.equal(response.status, 200); return response.json(); }
  async post(path, body, key) {
    const token = await this.token();
    return this.req(path, { method: 'POST', headers: { 'Content-Type': 'application/json', [token.headerName]: token.token, ...(key ? { 'Idempotency-Key': key } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  }
  async concurrent(path, body, key, token) {
    return this.req(path, { method: 'POST', headers: { 'Content-Type': 'application/json', [token.headerName]: token.token, 'Idempotency-Key': key }, body: JSON.stringify(body) });
  }
}
const suffix = Date.now().toString();
async function register(session, role, label) {
  const account = { email: `${label}-${suffix}@example.invalid`, password: 'local-test-password', role, displayName: label };
  assert.equal((await session.post('/api/v1/auth/register', account)).status, 201); return account;
}
async function login(session, account) { assert.equal((await session.post('/api/v1/auth/login', { email: account.email, password: account.password })).status, 200); }
const farmer = new Session(), coordinator = new Session(), c1 = new Session(), c2 = new Session();
const f = await register(farmer, 'FARMER', 'farmer'); await login(farmer, f);
const catalog = await (await farmer.req('/api/v1/products')).json(); const product = catalog.content.find(p => p.name === 'Tomato');
const lotResponse = await farmer.post('/api/v1/farmer/harvest-lots', { productId: product.id, quantity: '10', unit: 'KG', harvestDate: '2099-01-01', grade: 'A', pricePerUnit: '25.50' });
assert.equal(lotResponse.status, 201); const lot = await lotResponse.json();
const coord = await register(coordinator, 'CONSUMER', 'coordinator');
execFileSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-U', 'krushisetu', '-d', database, '-c', `UPDATE accounts SET role = 'COORDINATOR' WHERE email = '${coord.email}'`], { cwd: process.cwd(), stdio: 'ignore' });
await login(coordinator, coord);
assert.equal((await coordinator.post(`/api/v1/coordinator/harvest-lots/${lot.id}/review`)).status, 200);
const deadline = Date.now() + 3600000;
const baseOffer = { lotId: lot.id, quantity: '6', community: 'Demo community', pickupLocation: 'Demo hall', orderDeadline: new Date(deadline).toISOString(), pickupStart: new Date(deadline + 3600000).toISOString(), pickupEnd: new Date(deadline + 7200000).toISOString() };
const offer1Response = await coordinator.post('/api/v1/coordinator/offers', baseOffer); assert.equal(offer1Response.status, 201); const offer1 = await offer1Response.json();
const offer2Response = await coordinator.post('/api/v1/coordinator/offers', { ...baseOffer, quantity: '4' }); assert.equal(offer2Response.status, 201); const offer2 = await offer2Response.json();
const a1 = await register(c1, 'CONSUMER', 'consumer1'); await login(c1, a1);
const a2 = await register(c2, 'CONSUMER', 'consumer2'); await login(c2, a2);
const sameKey = randomUUID(), sameBody = { offerId: offer1.id, quantity: '1' }, token1 = await c1.token();
const retries = await Promise.all([c1.concurrent('/api/v1/orders', sameBody, sameKey, token1), c1.concurrent('/api/v1/orders', sameBody, sameKey, token1)]);
assert.deepEqual(retries.map(r => r.status).sort(), [200, 201]);
const results = await Promise.all(retries.map(r => r.json())); assert.equal(results[0].id, results[1].id);
const key1 = randomUUID(), key2 = randomUUID();
const races = await Promise.all([c1.post('/api/v1/orders', { offerId: offer1.id, quantity: '3' }, key1), c2.post('/api/v1/orders', { offerId: offer1.id, quantity: '3' }, key2)]);
assert.deepEqual(races.map(r => r.status).sort(), [201, 409]);
const winnerIndex = races.findIndex(r => r.status === 201); const winner = winnerIndex === 0 ? c1 : c2; const loser = winnerIndex === 0 ? c2 : c1;
const winningKey = winnerIndex === 0 ? key1 : key2; const winningOrder = await races[winnerIndex].json();
assert.equal((await loser.req(`/api/v1/orders/${winningOrder.id}`)).status, 404);
const secondOffer = await c2.post('/api/v1/orders', { offerId: offer2.id, quantity: '4' }, randomUUID()); assert.equal(secondOffer.status, 201);
const demand = await (await coordinator.req('/api/v1/coordinator/demand')).json();
assert.equal(demand.content.length, 1); assert.equal(demand.content[0].quantity, '8.000'); assert.equal(demand.content[0].reservationCount, 3);
assert.equal(demand.content[0].pickupLocation, 'Demo hall');
const farmerLots = await (await farmer.req('/api/v1/farmer/harvest-lots')).json();
assert.equal(farmerLots.content.find(item => item.id === lot.id).reservedQuantity, '8.000');
const cancellations = await Promise.all([winner.post(`/api/v1/orders/${winningOrder.id}/cancel`), winner.post(`/api/v1/orders/${winningOrder.id}/cancel`)]);
assert.deepEqual(cancellations.map(r => r.status), [200, 200]);
const cancelAuditCount = execFileSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-U', 'krushisetu', '-d', database, '-Atc', `SELECT count(*) FROM supply_audit_events WHERE action = 'ORDER_CANCELLED' AND subject_id = '${winningOrder.id}'`], { cwd: process.cwd(), encoding: 'utf8' }).trim();
assert.equal(cancelAuditCount, '1');
const replay = await winner.post('/api/v1/orders', { offerId: offer1.id, quantity: '3' }, winningKey); assert.equal(replay.status, 200); assert.equal((await replay.json()).status, 'CANCELLED');
const remaining = await (await winner.req(`/api/v1/offers/${offer1.id}`)).json(); assert.equal(remaining.availableQuantity, '5.000');
const updatedDemand = await (await coordinator.req('/api/v1/coordinator/demand')).json(); assert.equal(updatedDemand.content[0].quantity, '5.000');
const fill = await c2.post('/api/v1/orders', { offerId: offer1.id, quantity: '5' }, randomUUID()); assert.equal(fill.status, 201);
const racingKey = randomUUID();
const [cancelFirst, competing] = await Promise.all([c1.post(`/api/v1/orders/${results[0].id}/cancel`), c2.post('/api/v1/orders', { offerId: offer1.id, quantity: '1' }, racingKey)]);
assert.equal(cancelFirst.status, 200); assert.ok([201, 409].includes(competing.status));
if (competing.status === 409) assert.equal((await c2.post('/api/v1/orders', { offerId: offer1.id, quantity: '1' }, racingKey)).status, 201);
const finalOffer = await (await c1.req(`/api/v1/offers/${offer1.id}`)).json(); assert.equal(finalOffer.availableQuantity, '0.000');
console.log('PostgreSQL reservations smoke passed: retries, competing customers, cross-offer stock, ownership, demand, concurrent cancellations and cancellation-versus-reservation.');

// Exercises the HTTP layer paths that don't need a database (auth gate, validation, error shape).
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/freshtrack-test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.NODE_ENV = 'test';

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

let server; let base;
before(() => new Promise((resolve) => {
  server = app.listen(0, () => { base = `http://127.0.0.1:${server.address().port}/api/v1`; resolve(); });
}));
after(() => { server.closeAllConnections?.(); server.close(); });

const json = (path, opts = {}) => fetch(base + path, { headers: { 'content-type': 'application/json' }, ...opts });

test('health endpoint', async () => {
  const res = await json('/health');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).data.status, 'ok');
});
test('protected routes reject anonymous requests with 401', async () => {
  for (const p of ['/auth/me', '/pantry/items', '/pantry/summary', '/households']) {
    const res = await json(p);
    assert.equal(res.status, 401, p);
    assert.equal((await res.json()).success, false);
  }
});
test('a forged cookie is rejected', async () => {
  const res = await json('/pantry/items', { headers: { cookie: 'freshtrack_session=not.a.jwt' } });
  assert.equal(res.status, 401);
});
test('register validation returns field-level errors before touching the DB', async () => {
  const res = await json('/auth/register', { method: 'POST', body: JSON.stringify({ name: 'A', email: 'nope', password: '123' }) });
  const body = await res.json();
  assert.equal(res.status, 400);
  assert.ok(body.error.details.length >= 3);
});
test('malformed JSON -> 400, no stack trace', async () => {
  const res = await json('/auth/login', { method: 'POST', body: '{bad json' });
  const text = await res.text();
  assert.equal(res.status, 400);
  assert.ok(!text.includes('at '));
});
test('unknown route -> JSON 404', async () => {
  const res = await json('/nope');
  assert.equal(res.status, 404);
  assert.equal((await res.json()).success, false);
});
test('logout works without a session and clears the cookie', async () => {
  const res = await json('/auth/logout', { method: 'POST' });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie') || '', /freshtrack_session=;/);
});

test('new household and settings routes are behind authentication', async () => {
  const id = '507f1f77bcf86cd799439011';
  const calls = [
    ['POST', '/households/invitations/accept', { token: 'x'.repeat(30) }],
    ['GET', `/households/${id}/invitations`],
    ['POST', `/households/${id}/invitations`, { email: 'a@b.co' }],
    ['DELETE', `/households/${id}/invitations/${id}`],
    ['PATCH', `/households/${id}/members/${id}`, { role: 'viewer' }],
    ['DELETE', `/households/${id}/members/${id}`],
    ['PATCH', '/auth/me', { name: 'Asha' }],
  ];
  for (const [method, path, body] of calls) {
    const res = await json(path, { method, ...(body && { body: JSON.stringify(body) }) });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('phase 4 routes are behind authentication', async () => {
  const id = '507f1f77bcf86cd799439011';
  const calls = [
    ['GET', '/recipes'], ['GET', `/recipes/${id}`], ['POST', '/recipes/match', {}],
    ['POST', `/recipes/favorites/${id}`], ['DELETE', `/recipes/favorites/${id}`],
    ['GET', '/rescue'], ['GET', '/waste'], ['GET', '/waste/summary'], ['POST', '/waste', { pantryItemId: id, quantity: 1 }],
    ['GET', '/pantry/history'],
  ];
  for (const [method, path, body] of calls) {
    const res = await json(path, { method, ...(body && { body: JSON.stringify(body) }) });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

test('shopping list and analytics routes are behind authentication', async () => {
  const id = '507f1f77bcf86cd799439011';
  const calls = [
    ['GET', '/shopping-list'], ['GET', '/shopping-list/suggestions'], ['POST', '/shopping-list', { name: 'Milk', quantity: 1, unit: 'l' }],
    ['PATCH', `/shopping-list/${id}`, { isPurchased: true }], ['DELETE', `/shopping-list/${id}`], ['POST', `/shopping-list/${id}/purchase`, {}],
    ['GET', '/analytics/dashboard'], ['GET', '/analytics/waste-trends'], ['GET', '/analytics/consumption'], ['GET', '/analytics/expiry'],
  ];
  for (const [method, path, body] of calls) {
    const res = await json(path, { method, ...(body && { body: JSON.stringify(body) }) });
    assert.equal(res.status, 401, `${method} ${path}`);
  }
});

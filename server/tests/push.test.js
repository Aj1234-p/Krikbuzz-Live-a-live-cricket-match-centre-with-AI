const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');
const config = require('../src/config');
const { createPushService } = require('../src/modules/push/push.service');
const { ball } = require('./helpers/fakes');

const goodSub = { endpoint: 'https://push.example/abc', keys: { p256dh: 'k', auth: 'a' } };
function fakeRepo() {
  const rows = [];
  return {
    rows,
    upsert: async (s) => { const i = rows.findIndex((r) => r.endpoint === s.endpoint); if (i >= 0) rows[i] = s; else rows.push(s); },
    remove: async (e) => { const i = rows.findIndex((r) => r.endpoint === e); if (i >= 0) rows.splice(i, 1); },
    listByMatch: async (m) => rows.filter((r) => r.matchId === m),
  };
}
const sender = (log, failWith) => ({ publicKey: 'PUB', send: async (sub, payload) => { if (failWith && sub.endpoint.includes('gone')) throw Object.assign(new Error('gone'), { statusCode: failWith }); log.push({ sub, payload: JSON.parse(payload) }); } });
const auth = () => ({ Authorization: `Bearer ${jwt.sign({ id: '1', role: 'fan' }, config.jwtSecret)}` });

test('wicket push goes to every subscriber, and dead subscriptions are removed', async () => {
  const repo = fakeRepo(); const log = [];
  const svc = createPushService({ repo, sender: sender(log, 410) });
  await svc.subscribe('demo', goodSub);
  await svc.subscribe('demo', { ...goodSub, endpoint: 'https://push.example/gone' });
  assert.strictEqual(await svc.notifyWicket(ball(1, { wicket: true, batter: 'K. Rao', bowler: 'H. Malik' })), 1);
  assert.strictEqual(log[0].payload.body, 'H. Malik gets K. Rao.');
  assert.strictEqual(repo.rows.length, 1);               // the 410 subscription was forgotten
});
test('subscribing validates the subscription and needs configuration', async () => {
  const on = createPushService({ repo: fakeRepo(), sender: sender([]) });
  await assert.rejects(on.subscribe('demo', { endpoint: 'http://insecure' }), (e) => e.status === 400);
  const off = createPushService({ repo: fakeRepo(), sender: null });
  await assert.rejects(off.subscribe('demo', goodSub), (e) => e.status === 503);
  assert.strictEqual(await off.notifyWicket(ball(1, { wicket: true })), 0);
});
test('push routes: public key is open, subscribing needs login', async () => {
  const app = createApp({ pushService: createPushService({ repo: fakeRepo(), sender: sender([]) }) });
  assert.strictEqual((await request(app).get('/api/push/public-key')).body.publicKey, 'PUB');
  assert.strictEqual((await request(app).post('/api/matches/demo/push/subscribe').send({ subscription: goodSub })).status, 401);
  assert.strictEqual((await request(app).post('/api/matches/demo/push/subscribe').set(auth()).send({ subscription: goodSub })).status, 201);
  const off = createApp({ pushService: createPushService({ repo: fakeRepo(), sender: null }) });
  assert.strictEqual((await request(off).get('/api/push/public-key')).status, 503);
});

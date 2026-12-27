const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');
const config = require('../src/config');
const { HttpError } = require('../src/httpError');
const { createChatService } = require('../src/modules/chat/chat.service');
const { createModeration } = require('../src/modules/ai/moderation');

const auth = (role = 'fan', id = '1') => ({ Authorization: `Bearer ${jwt.sign({ id, role, name: 'Tester' }, config.jwtSecret)}` });

test('chat: 401 without token, 422 when blocked, 429 after 5 messages in 10s', async () => {
  const chatService = createChatService({ repo: { create: async (m) => ({ ...m, _id: 'x', createdAt: new Date() }) }, moderation: createModeration({ llm: { enabled: false } }), bus: { emit() {} } });
  const app = createApp({ chatService });
  assert.strictEqual((await request(app).post('/api/matches/demo/chat').send({ text: 'hi' })).status, 401);
  assert.strictEqual((await request(app).post('/api/matches/demo/chat').set(auth('fan', 'a')).send({ text: 'you idiot' })).status, 422);
  for (let i = 0; i < 4; i++) assert.strictEqual((await request(app).post('/api/matches/demo/chat').set(auth('fan', 'a')).send({ text: `msg ${i}` })).status, 201);
  const sixth = await request(app).post('/api/matches/demo/chat').set(auth('fan', 'a')).send({ text: 'one too many' });
  assert.strictEqual(sixth.status, 429); assert.ok(sixth.headers['retry-after']);
  assert.strictEqual((await request(app).post('/api/matches/demo/chat').set(auth('fan', 'b')).send({ text: 'other user is fine' })).status, 201);
});
test('simulate is admin only; balls?since returns {balls}', async () => {
  let steps = 0;
  const simulator = { matchId: 'demo', step: async () => { steps++; } };
  const matchesService = { list: async () => [], get: async () => ({}), ballsSince: async (id, since) => [{ seq: since + 1, matchId: id }] };
  const app = createApp({ matchesService, simulator });
  assert.strictEqual((await request(app).post('/api/matches/demo/simulate')).status, 401);
  assert.strictEqual((await request(app).post('/api/matches/demo/simulate').set(auth('fan'))).status, 403);
  const ok = await request(app).post('/api/matches/demo/simulate').set(auth('admin')).send({ balls: 3 });
  assert.strictEqual(ok.status, 200); assert.strictEqual(steps, 3);
  const res = await request(app).get('/api/matches/demo/balls?since=7');
  assert.strictEqual(res.body.balls[0].seq, 8); assert.strictEqual(res.body.balls[0].type, 'ball');
});
test('predictions: needs login, validation errors come back as JSON', async () => {
  const predictionsService = { submit: async () => { throw new HttpError(409, 'That over has already started'); }, leaderboard: async () => [] };
  const app = createApp({ predictionsService });
  assert.strictEqual((await request(app).post('/api/matches/demo/predictions').send({})).status, 401);
  const res = await request(app).post('/api/matches/demo/predictions').set(auth()).send({ innings: 1, over: 0, bucket: '0-5' });
  assert.deepStrictEqual([res.status, res.body.error], [409, 'That over has already started']);
  assert.strictEqual((await request(app).get('/api/matches/demo/leaderboard')).status, 200);
});
test('predictions: the open over is public', async () => {
  const app = createApp({ predictionsService: { openOver: async () => ({ innings: 2, over: 0 }) } });
  assert.deepStrictEqual((await request(app).get('/api/matches/demo/predictions/open')).body, { innings: 2, over: 0 });
});

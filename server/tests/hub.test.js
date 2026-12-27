const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { EventEmitter } = require('events');
const WebSocket = require('ws');
const { createHub } = require('../src/ws/hub');
const { fakeMatchesRepo, ball } = require('./helpers/fakes');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function start(repo) {
  const bus = new EventEmitter(); const server = http.createServer();
  const hub = createHub({ server, repo, bus, chatRepo: { recent: async () => [] } });
  await new Promise((r) => server.listen(0, r));
  return { bus, hub, server, port: server.address().port };
}
function connect(port, since) {
  const msgs = []; const ws = new WebSocket(`ws://localhost:${port}/ws?matchId=demo&since=${since}`);
  ws.on('message', (d) => msgs.push(JSON.parse(d)));
  return { ws, msgs };
}
const seqs = (msgs) => msgs.filter((m) => m.type === 'ball').map((m) => m.seq);

test('reconnect: missed balls are replayed in order, then live ones follow', async () => {
  const repo = fakeMatchesRepo();
  for (let i = 1; i <= 5; i++) await repo.insertBall(ball(i));
  const { bus, hub, server, port } = await start(repo);
  const { ws, msgs } = connect(port, 2);
  await sleep(150);
  assert.deepStrictEqual(seqs(msgs), [3, 4, 5]);            // client had seen up to 2
  assert.ok(msgs.every((m) => m.replayed === true));        // replayed balls are flagged (no sound or alerts for old balls)
  bus.emit('ball.created', ball(6)); await sleep(100);
  assert.deepStrictEqual(seqs(msgs), [3, 4, 5, 6]);
  assert.strictEqual(msgs.find((m) => m.seq === 6).replayed, undefined); // a live ball is not flagged
  ws.close(); hub.close(); server.close();
});

test('a live ball that arrives DURING the replay is delivered exactly once, in order', async () => {
  const repo = fakeMatchesRepo();
  for (let i = 1; i <= 6; i++) await repo.insertBall(ball(i));
  const slow = repo.findBallsSince; repo.findBallsSince = async (...a) => { await sleep(80); return slow(...a); }; // slow database
  const { bus, hub, server, port } = await start(repo);
  const { ws, msgs } = connect(port, 0);
  await sleep(30);
  bus.emit('ball.created', ball(6));                         // arrives while the replay query is still running
  bus.emit('ball.created', ball(7));
  await sleep(250);
  assert.deepStrictEqual(seqs(msgs), [1, 2, 3, 4, 5, 6, 7]);
  ws.close(); hub.close(); server.close();
});

test('50 clients all receive every ball', async () => {
  const repo = fakeMatchesRepo();
  const { bus, hub, server, port } = await start(repo);
  const clients = Array.from({ length: 50 }, () => connect(port, 0));
  await sleep(300);
  for (let i = 1; i <= 3; i++) bus.emit('ball.created', ball(i));
  await sleep(200);
  assert.ok(clients.every((c) => JSON.stringify(seqs(c.msgs)) === '[1,2,3]'));
  clients.forEach((c) => c.ws.close()); hub.close(); server.close();
});

test('a new visitor gets only the last two innings; a returning one gets everything missed', async () => {
  const repo = fakeMatchesRepo();
  for (let i = 1; i <= 4; i++) await repo.insertBall(ball(i, { innings: i }));
  const { hub, server, port } = await start(repo);
  const fresh = connect(port, 0); const back = connect(port, 1);
  await sleep(200);
  assert.deepStrictEqual(seqs(fresh.msgs), [3, 4]);
  assert.deepStrictEqual(seqs(back.msgs), [2, 3, 4]);
  fresh.ws.close(); back.ws.close(); hub.close(); server.close();
});

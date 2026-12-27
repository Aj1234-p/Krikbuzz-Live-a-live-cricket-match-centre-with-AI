const { WebSocketServer, WebSocket } = require('ws');
const { toWireBall } = require('../modules/matches/wire');

// Keeps every open connection and pushes each new ball to every fan of the match.
function createHub({ server, repo, chatRepo, bus }) {
  const wss = new WebSocketServer({ server, path: '/ws' });
  const rooms = new Map(); // matchId -> Set of clients

  const send = (c, msg) => {
    if (c.ws.readyState !== WebSocket.OPEN) return;
    if (c.ws.bufferedAmount > 1_000_000) return c.ws.terminate(); // hopelessly slow client: drop it, it will reconnect and replay
    c.ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg));
  };

  function deliver(c, msg) {
    if (msg.type !== 'ball') return send(c, msg);
    if (msg.seq <= c.lastSeq) return; // already sent (replay overlap): never send a ball twice
    c.lastSeq = msg.seq;
    send(c, msg);
  }

  function broadcast(matchId, msg) {
    const room = rooms.get(matchId);
    if (!room) return;
    const data = JSON.stringify(msg); // serialise once, send to everyone
    for (const c of room) {
      if (c.replaying) {
        if (c.buffer.length > 5000) c.ws.terminate(); else c.buffer.push(msg); // hold live messages until the replay is finished
      } else if (msg.type === 'ball') deliver(c, msg);
      else send(c, data);
    }
  }

  wss.on('connection', async (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const matchId = url.searchParams.get('matchId') || 'demo';
    const since = Math.max(Number.parseInt(url.searchParams.get('since'), 10) || 0, 0);
    const client = { ws, replaying: true, buffer: [], lastSeq: since };
    if (!rooms.has(matchId)) rooms.set(matchId, new Set());
    rooms.get(matchId).add(client); // join FIRST so no live ball can slip through while we replay

    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });
    ws.on('error', () => {});
    ws.on('close', () => rooms.get(matchId)?.delete(client));

    try {
      // 1) everything the fan missed, in order
      // A new visitor (since=0) gets the last two innings; a returning one gets everything missed
      let missed;
      if (since === 0) {
        const last = await repo.latestBall(matchId);
        missed = last ? await repo.ballsInRange(matchId, last.innings - 1, last.innings) : [];
      } else {
        missed = await repo.findBallsSince(matchId, since);
      }
      for (const b of missed) {
        // a long absence means many balls: wait for the network instead of flooding it
        while (ws.readyState === WebSocket.OPEN && ws.bufferedAmount > 500_000) await new Promise((r) => setTimeout(r, 50));
        deliver(client, { ...toWireBall(b), replayed: true });
      }
      // 2) recent chat
      for (const m of (await chatRepo.recent(matchId, 20)).reverse()) {
        send(client, { type: 'chat', id: String(m._id), name: m.name, text: m.text, at: m.createdAt });
      }
    } catch {
      return ws.close(1011, 'replay failed');
    }
    // 3) live messages that arrived during the replay (balls already sent are skipped by seq)
    client.replaying = false;
    for (const msg of client.buffer) deliver(client, msg);
    client.buffer = [];
  });

  bus.on('ball.created', (ball) => broadcast(ball.matchId, toWireBall(ball)));
  bus.on('commentary.ready', ({ matchId, seq, text }) => broadcast(matchId, { type: 'commentary', seq, text }));
  bus.on('leaderboard.updated', ({ matchId }) => broadcast(matchId, { type: 'leaderboard' }));
  bus.on('chat.created', ({ matchId, msg }) => broadcast(matchId, msg));

  // Drop connections that stopped answering (phone lost signal without closing)
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.isAlive) { ws.terminate(); continue; }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);
  heartbeat.unref();

  return { broadcast, clientCount: () => wss.clients.size, close: () => { clearInterval(heartbeat); wss.close(); } };
}
module.exports = { createHub };

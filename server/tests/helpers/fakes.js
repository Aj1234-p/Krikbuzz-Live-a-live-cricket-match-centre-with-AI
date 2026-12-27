// In-memory stand-ins for the MongoDB repositories, so logic can be tested without a database
function fakeMatchesRepo() {
  const balls = []; let seq = 0; const matches = {};
  const inMatch = (id) => balls.filter((b) => b.matchId === id);
  return {
    balls,
    ensureMatch: async (m) => { matches[m._id] = m; },
    listMatches: async () => Object.values(matches),
    latestBall: async (id) => inMatch(id).sort((a, b) => b.seq - a.seq)[0] || null,
    findBallsSince: async (id, since) => inMatch(id).filter((b) => b.seq > since).sort((a, b) => a.seq - b.seq),
    ballsForInnings: async (id, i) => inMatch(id).filter((b) => b.innings === i),
    ballsInRange: async (id, f, t) => inMatch(id).filter((b) => b.innings >= f && b.innings <= t),
    ballsForOver: async (id, i, o) => inMatch(id).filter((b) => b.innings === i && b.over === o),
    nextSeq: async () => ++seq,
    insertBall: async (b) => { const d = { ...b }; balls.push(d); return d; },
    deleteBallsBefore: async (id, i) => { for (let k = balls.length - 1; k >= 0; k--) if (balls[k].matchId === id && balls[k].innings < i) balls.splice(k, 1); },
    setCommentary: async (id, s, t) => { const b = balls.find((x) => x.matchId === id && x.seq === s); if (b) b.commentary = t; },
  };
}

function fakePredictionsRepo() {
  const rows = []; let id = 0;
  return {
    rows,
    create: async (p) => {
      if (rows.some((r) => r.userId === p.userId && r.matchId === p.matchId && r.innings === p.innings && r.over === p.over)) { const e = new Error('dup'); e.code = 11000; throw e; }
      rows.push({ ...p, _id: ++id, scored: false, points: 0 });
    },
    findUnscored: async (m, i, o) => rows.filter((r) => r.matchId === m && r.innings === i && r.over === o && !r.scored),
    markScored: async (pid, points) => { const r = rows.find((x) => x._id === pid && !x.scored); if (r) { r.scored = true; r.points = points; } },
    forUser: async (u, m) => rows.filter((r) => r.userId === u && r.matchId === m),
    leaderboard: async () => [],
  };
}

function fakeChatRepo() {
  const rows = []; let id = 0;
  return { rows, create: async (m) => { const d = { ...m, _id: ++id, createdAt: new Date() }; rows.push(d); return d; }, recent: async (matchId, n = 20) => rows.filter((r) => r.matchId === matchId).slice(-n).reverse() };
}
function fakePushRepo() {
  const rows = [];
  return { rows, upsert: async (s) => { const i = rows.findIndex((r) => r.endpoint === s.endpoint); if (i >= 0) rows[i] = s; else rows.push(s); }, remove: async (e) => { const i = rows.findIndex((r) => r.endpoint === e); if (i >= 0) rows.splice(i, 1); }, listByMatch: async (m) => rows.filter((r) => r.matchId === m) };
}

const ball = (seq, extra = {}) => ({ matchId: 'demo', seq, innings: 1, over: 0, runs: 1, extras: 0, extraType: null, legal: true, wicket: false, batter: 'A. Verma', bowler: 'H. Malik', ...extra });
module.exports = { fakeMatchesRepo, fakePredictionsRepo, fakeChatRepo, fakePushRepo, ball };

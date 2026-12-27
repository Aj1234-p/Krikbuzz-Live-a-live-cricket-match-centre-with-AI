const { nextOutcome, TEAMS, PLAYERS } = require('./outcomes');
const { summarize } = require('../services/scoreboard');

// Plays an endless cricket match: innings 1 (set a target), innings 2 (chase), then a new match.
// "innings" only ever goes up (1, 2, 3, 4 ...): odd = first innings, even = chase.
function createSimulator({ repo, bus, config, rng = Math.random, matchId = 'demo' }) {
  const maxBalls = () => config.simOvers * 6;
  let state = null;
  let mySeq = null; // the newest ball this simulator knows about
  let timer = null;
  let running = false;
  let failing = false; // true while steps are failing, so the log is not flooded
  let chain = Promise.resolve(); // makes sure two steps never run at the same time

  const fresh = (innings, target) => ({ innings, legal: 0, wickets: 0, runs: 0, target, batters: [0, 1], striker: 0, nextBatter: 2 });
  const finished = (s) => s.wickets >= 10 || s.legal >= maxBalls() || (s.target != null && s.runs >= s.target);
  const advance = (s) => (s.innings % 2 === 1 ? fresh(s.innings + 1, s.runs + 1) : fresh(s.innings + 1, null));

  async function init() {
    await repo.ensureMatch({ _id: matchId, title: 'Krikbuzz Demo Series', venue: 'Simulated Ground', teams: TEAMS });
    const last = await repo.latestBall(matchId);
    mySeq = last ? last.seq : null;
    if (!last) { state = fresh(1, null); return; }
    // The server may have restarted mid-innings: rebuild the state from the stored balls
    const balls = await repo.ballsForInnings(matchId, last.innings);
    const s = summarize(balls);
    let target = null;
    if (last.innings % 2 === 0) {
      const first = summarize(await repo.ballsForInnings(matchId, last.innings - 1));
      target = first.runs + 1;
    }
    state = { ...fresh(last.innings, target), legal: s.legalBalls, wickets: s.wickets, runs: s.runs, batters: [s.wickets, s.wickets + 1], nextBatter: s.wickets + 2 };
    if (finished(state)) state = advance(state);
  }

  async function doStep() {
    // If another copy of the server has bowled since our last ball, rebuild the score from the database
    const newest = state && await repo.latestBall(matchId);
    if (!state || (newest && newest.seq !== mySeq)) await init();
    if (finished(state)) state = advance(state);
    const s = state;
    const o = nextOutcome(rng);
    const teamIdx = (s.innings - 1) % 2;
    const batting = PLAYERS[teamIdx], bowling = PLAYERS[1 - teamIdx];
    const over = Math.floor(s.legal / 6);

    const ball = await repo.insertBall({
      matchId, seq: await repo.nextSeq(matchId), innings: s.innings, over,
      runs: o.runs, extras: o.extras, extraType: o.extraType, legal: o.legal, wicket: o.wicket,
      batter: batting[s.batters[s.striker]], bowler: bowling[6 + (over % 5)], commentary: null,
    });

    mySeq = ball.seq;
    s.runs += o.runs + o.extras;
    if (o.wicket) { s.wickets += 1; s.batters[s.striker] = s.nextBatter++; }
    if (o.legal) s.legal += 1;
    if (o.legal && !o.wicket && o.runs % 2 === 1) s.striker = 1 - s.striker;
    const overDone = o.legal && s.legal % 6 === 0;
    if (overDone) s.striker = 1 - s.striker;

    // Publish events. Other parts of the app react to these; the simulator knows nothing about them.
    bus.emit('ball.created', ball);
    if (overDone) bus.emit('over.completed', { matchId, innings: s.innings, over });
    if (finished(s)) {
      bus.emit('innings.ended', { matchId, innings: s.innings, over });
      state = advance(s);
    }
    return ball;
  }

  const step = () => { const p = chain.then(doStep); chain = p.catch(() => {}); return p; };

  async function loop() {
    if (!running) return;
    try {
      await step();
      if (failing) { failing = false; console.log('Simulator recovered.'); }
    } catch (err) {
      if (!failing) { failing = true; console.error('Simulator step failed (it keeps trying):', err.message); }
    }
    timer = setTimeout(loop, config.simBallMs);
  }

  return {
    matchId,
    step,
    start() { if (running) return; running = true; loop(); },
    stop() { running = false; clearTimeout(timer); },
  };
}
module.exports = { createSimulator };

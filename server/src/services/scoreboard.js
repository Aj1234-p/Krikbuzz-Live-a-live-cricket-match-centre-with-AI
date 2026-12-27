// Pure functions: no database, no network. Everything here is unit tested.
const BUCKETS = ['0-5', '6-10', '11+'];
const bucketFor = (runs) => (runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+');
const adjacent = (a, b) => Math.abs(BUCKETS.indexOf(a) - BUCKETS.indexOf(b)) === 1;

const total = (b) => (b.runs || 0) + (b.extras || 0);
const oversText = (legal) => `${Math.floor(legal / 6)}.${legal % 6}`;

// Overs count LEGAL balls only (wides and no-balls are not balls of the over)
function summarize(balls) {
  if (!balls.length) return { innings: 1, runs: 0, wickets: 0, legalBalls: 0, overs: '0.0', runRate: '0.00' };
  const innings = balls[balls.length - 1].innings;
  let runs = 0, wickets = 0, legalBalls = 0;
  for (const b of balls) {
    if (b.innings !== innings) continue;
    runs += total(b);
    if (b.wicket) wickets += 1;
    if (b.legal !== false) legalBalls += 1;
  }
  return { innings, runs, wickets, legalBalls, overs: oversText(legalBalls), runRate: legalBalls ? ((runs * 6) / legalBalls).toFixed(2) : '0.00' };
}

const overRuns = (balls) => balls.reduce((sum, b) => sum + total(b), 0);

// Facts about the current innings. "Ask the match" may only use these, never anything else.
function factsFrom(balls) {
  const s = summarize(balls);
  const inn = balls.filter((b) => b.innings === s.innings);
  const bat = new Map(), bowl = new Map();
  let fours = 0, sixes = 0, extras = 0;
  for (const b of inn) {
    const t = bat.get(b.batter) || { name: b.batter, runs: 0, balls: 0 };
    t.runs += b.runs || 0;
    if (b.legal !== false) t.balls += 1;
    bat.set(b.batter, t);
    const w = bowl.get(b.bowler) || { name: b.bowler, legal: 0, runs: 0, wickets: 0 };
    w.runs += total(b);
    if (b.legal !== false) w.legal += 1;
    if (b.wicket) w.wickets += 1;
    bowl.set(b.bowler, w);
    if (b.runs === 4) fours += 1;
    if (b.runs === 6) sixes += 1;
    extras += b.extras || 0;
  }
  const batters = [...bat.values()].sort((a, b) => b.runs - a.runs);
  const bowlers = [...bowl.values()].map((w) => ({ name: w.name, overs: oversText(w.legal), runs: w.runs, wickets: w.wickets }));
  const bestBowler = [...bowlers].sort((a, b) => b.wickets - a.wickets)[0];
  return {
    innings: s.innings, runs: s.runs, wickets: s.wickets, overs: s.overs, runRate: s.runRate,
    topScorer: batters[0] && batters[0].runs > 0 ? { name: batters[0].name, runs: batters[0].runs } : null,
    topWicketTaker: bestBowler && bestBowler.wickets > 0 ? { name: bestBowler.name, wickets: bestBowler.wickets } : null,
    fours, sixes, extras, batters, bowlers,
  };
}

module.exports = { BUCKETS, bucketFor, adjacent, summarize, overRuns, factsFrom, oversText };

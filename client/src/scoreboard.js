// Ball shape sent by the server (we will build the server to match this):
// { type:'ball', seq, matchId, innings, over, runs, extras, extraType, legal, wicket, batter, bowler, commentary }
//   runs   = runs off the bat, extras = extra runs (wide/no-ball/bye)
//   legal  = false for wides and no-balls (they do NOT count as a ball in the over)

export function summarize(balls) {
  if (balls.length === 0) {
    return {
      innings: 1,
      lastOver: -1,
      runs: 0,
      wickets: 0,
      legalBalls: 0,
      overs: "0.0",
      runRate: "0.00",
    };
  }
  const innings = balls[balls.length - 1].innings; // show the latest innings
  let runs = 0,
    wickets = 0,
    legalBalls = 0;
  for (const b of balls) {
    if (b.innings !== innings) continue;
    runs += (b.runs || 0) + (b.extras || 0);
    if (b.wicket) wickets += 1;
    if (b.legal !== false) legalBalls += 1;
  }
  const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;
  const runRate = legalBalls ? ((runs * 6) / legalBalls).toFixed(2) : "0.00";
  return {
    innings,
    lastOver: balls[balls.length - 1].over,
    runs,
    wickets,
    legalBalls,
    overs,
    runRate,
  };
}

// Same buckets the API expects
export const BUCKETS = ["0-5", "6-10", "11+"];

// Short label for one delivery in the feed
export function ballLabel(b) {
  if (b.wicket) return "W";
  if (b.extraType === "wide") return "Wd";
  if (b.extraType === "noball") return "Nb";
  return String((b.runs || 0) + (b.extras || 0));
}

// Insert new balls, drop duplicates (same seq), keep sorted by seq
export function mergeBalls(existing, incoming) {
  const bySeq = new Map(existing.map((b) => [b.seq, b]));
  for (const b of incoming) if (!bySeq.has(b.seq)) bySeq.set(b.seq, b);
  return [...bySeq.values()].sort((a, b) => a.seq - b.seq);
}

// Deliveries of the over currently being bowled (extras included), for the "This over" strip
export function thisOver(balls) {
  if (balls.length === 0) return [];
  const last = balls[balls.length - 1];
  return balls.filter(
    (b) => b.innings === last.innings && b.over === last.over,
  );
}

// Which colour class a delivery gets in the UI
export function ballKind(b) {
  if (b.wicket) return "wicket";
  if (b.extraType === "wide" || b.extraType === "noball") return "extra";
  const total = (b.runs || 0) + (b.extras || 0);
  return total >= 4 ? "boundary" : "plain";
}

// Batting and bowling tables for the latest innings (used by the Scorecard tab and the offline copy)
export function scorecard(balls) {
  const innings = balls.length ? balls[balls.length - 1].innings : 1;
  const bat = new Map();
  const bowl = new Map();
  for (const b of balls) {
    if (b.innings !== innings) continue;
    const batter = bat.get(b.batter) || { name: b.batter, runs: 0, balls: 0 };
    batter.runs += b.runs || 0;
    if (b.legal !== false) batter.balls += 1;
    bat.set(b.batter, batter);
    const bowler = bowl.get(b.bowler) || {
      name: b.bowler,
      legal: 0,
      runs: 0,
      wickets: 0,
    };
    bowler.runs += (b.runs || 0) + (b.extras || 0);
    if (b.legal !== false) bowler.legal += 1;
    if (b.wicket) bowler.wickets += 1;
    bowl.set(b.bowler, bowler);
  }
  return {
    innings,
    batters: [...bat.values()],
    bowlers: [...bowl.values()].map((w) => ({
      name: w.name,
      overs: `${Math.floor(w.legal / 6)}.${w.legal % 6}`,
      runs: w.runs,
      wickets: w.wickets,
    })),
  };
}

const { HttpError } = require('../../httpError');
const { BUCKETS, bucketFor, adjacent, overRuns, summarize } = require('../../services/scoreboard');

function createPredictionsService({ repo, matchesRepo, config }) {
  // The over fans can predict now. Once an innings is over, it is over 0 of the next one.
  async function openOver(matchId) {
    const last = await matchesRepo.latestBall(matchId);
    if (!last) return { innings: 1, over: 0 };
    const now = summarize(await matchesRepo.ballsForInnings(matchId, last.innings));
    let done = now.wickets >= 10 || now.legalBalls >= config.simOvers * 6;
    if (!done && last.innings % 2 === 0) { // second innings: has the target been reached?
      const first = summarize(await matchesRepo.ballsForInnings(matchId, last.innings - 1));
      done = now.runs > first.runs;
    }
    return done ? { innings: last.innings + 1, over: 0 } : { innings: last.innings, over: last.over + 1 };
  }

  // Rule: a fan may predict ONLY the next over, and only until its first ball is bowled.
  // The decision uses the balls stored on the server, never a time sent by the client.
  async function submit(userId, matchId, { innings, over, bucket }) {
    if (!Number.isInteger(innings) || !Number.isInteger(over) || over < 0 || !BUCKETS.includes(bucket)) {
      throw new HttpError(400, 'innings, over and bucket (0-5, 6-10 or 11+) are required');
    }
    const open = await openOver(matchId);
    if (innings !== open.innings || over !== open.over) throw new HttpError(409, 'Predictions for that over are closed');
    if (over >= config.simOvers) throw new HttpError(409, 'There are no more overs in this innings');
    try {
      await repo.create({ userId, matchId, innings, over, bucket });
    } catch (err) {
      if (err.code === 11000) throw new HttpError(409, 'You already predicted this over');
      throw err;
    }
    return { ok: true, innings, over, bucket };
  }

  // Called when an over finishes: 10 points for the right bucket, 3 for the neighbouring one
  async function scoreOver({ matchId, innings, over }) {
    const actual = bucketFor(overRuns(await matchesRepo.ballsForOver(matchId, innings, over)));
    for (const p of await repo.findUnscored(matchId, innings, over)) {
      await repo.markScored(p._id, p.bucket === actual ? 10 : adjacent(p.bucket, actual) ? 3 : 0);
    }
  }
  const mine = async (userId, matchId) => (await repo.forUser(userId, matchId)).map((p) => ({ innings: p.innings, over: p.over, bucket: p.bucket, scored: p.scored, points: p.points }));
  return { openOver, submit, scoreOver, mine, leaderboard: (matchId) => repo.leaderboard(matchId) };
}
module.exports = { createPredictionsService };

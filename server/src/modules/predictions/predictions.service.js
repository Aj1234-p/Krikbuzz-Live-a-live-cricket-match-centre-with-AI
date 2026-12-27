const { HttpError } = require("../../httpError");
const {
  BUCKETS,
  bucketFor,
  adjacent,
  overRuns,
} = require("../../services/scoreboard");

function createPredictionsService({ repo, matchesRepo, config }) {
  // Rule: a fan may predict ONLY the next over, and only until its first ball is bowled.
  // The decision uses the balls stored on the server, never a time sent by the client.
  async function submit(userId, matchId, { innings, over, bucket }) {
    if (
      !Number.isInteger(innings) ||
      !Number.isInteger(over) ||
      over < 0 ||
      !BUCKETS.includes(bucket)
    ) {
      throw new HttpError(
        400,
        "innings, over and bucket (0-5, 6-10 or 11+) are required",
      );
    }
    const last = await matchesRepo.latestBall(matchId);
    const lastOver = last ? last.over : -1;
    if (last && innings !== last.innings)
      throw new HttpError(409, "Predictions for that innings are closed");
    if (over <= lastOver)
      throw new HttpError(409, "That over has already started");
    if (over > lastOver + 1)
      throw new HttpError(409, "You can only predict the next over");
    if (over >= config.simOvers)
      throw new HttpError(409, "There are no more overs in this innings");
    try {
      await repo.create({ userId, matchId, innings, over, bucket });
    } catch (err) {
      if (err.code === 11000)
        throw new HttpError(409, "You already predicted this over");
      throw err;
    }
    return { ok: true, innings, over, bucket };
  }

  // Called when an over finishes: 10 points for the right bucket, 3 for the neighbouring one
  async function scoreOver({ matchId, innings, over }) {
    const actual = bucketFor(
      overRuns(await matchesRepo.ballsForOver(matchId, innings, over)),
    );
    for (const p of await repo.findUnscored(matchId, innings, over)) {
      await repo.markScored(
        p._id,
        p.bucket === actual ? 10 : adjacent(p.bucket, actual) ? 3 : 0,
      );
    }
  }
  
  const mine = async (userId, matchId) =>
    (await repo.forUser(userId, matchId)).map((p) => ({
      innings: p.innings,
      over: p.over,
      bucket: p.bucket,
      scored: p.scored,
      points: p.points,
    }));
  return {
    submit,
    scoreOver,
    mine,
    leaderboard: (matchId) => repo.leaderboard(matchId),
  };
}
module.exports = { createPredictionsService };

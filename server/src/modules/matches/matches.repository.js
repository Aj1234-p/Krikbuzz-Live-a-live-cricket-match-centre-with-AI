// The ONLY file that talks to MongoDB about matches and balls.
const Ball = require("./ball.model");
const Match = require("./match.model");

module.exports = {
  ensureMatch: ({ _id, ...rest }) =>
    Match.updateOne(
      { _id },
      { $setOnInsert: { ...rest, lastSeq: 0 } },
      { upsert: true },
    ),
  listMatches: () => Match.find().lean(),
  latestBall: (id) => Ball.findOne({ matchId: id }).sort({ seq: -1 }).lean(),
  findBallsSince: (id, since, limit = 2000) =>
    Ball.find({ matchId: id, seq: { $gt: since } })
      .sort({ seq: 1 })
      .limit(limit)
      .lean(),
  ballsForInnings: (id, innings) =>
    Ball.find({ matchId: id, innings }).sort({ seq: 1 }).lean(),
  ballsInRange: (id, from, to) =>
    Ball.find({ matchId: id, innings: { $gte: from, $lte: to } })
      .sort({ seq: 1 })
      .lean(),
  ballsForOver: (id, innings, over) =>
    Ball.find({ matchId: id, innings, over }).sort({ seq: 1 }).lean(),
  // $inc is atomic, so two callers can never receive the same number
  nextSeq: async (id) =>
    (
      await Match.findOneAndUpdate(
        { _id: id },
        { $inc: { lastSeq: 1 } },
        { returnDocument: "after" },
      )
    ).lastSeq,
  insertBall: (b) => Ball.create(b).then((d) => d.toObject()),
  deleteBallsBefore: (id, innings) =>
    Ball.deleteMany({ matchId: id, innings: { $lt: innings } }),
  setCommentary: (id, seq, text) =>
    Ball.updateOne({ matchId: id, seq }, { $set: { commentary: text } }),
};

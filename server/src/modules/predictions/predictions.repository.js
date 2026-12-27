const Prediction = require('./prediction.model');
module.exports = {
  create: (p) => Prediction.create(p),
  forUser: (userId, matchId, n = 10) => Prediction.find({ userId, matchId }).sort({ createdAt: -1 }).limit(n).lean(),
  findUnscored: (matchId, innings, over) => Prediction.find({ matchId, innings, over, scored: false }).lean(),
  // Guarded by scored:false so the same prediction can never be scored twice
  markScored: (id, points) => Prediction.updateOne({ _id: id, scored: false }, { $set: { scored: true, points } }),
  // Everyone who has a scored prediction, best first (up to 100). Ties go to whoever predicted first.
  leaderboard: (matchId) => Prediction.aggregate([
    { $match: { matchId, scored: true } },
    { $group: { _id: '$userId', points: { $sum: '$points' }, predictions: { $sum: 1 }, firstAt: { $min: '$createdAt' } } },
    { $sort: { points: -1, firstAt: 1 } },
    { $limit: 100 },
    { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } },
    { $unwind: '$u' },
    { $project: { _id: 0, userId: '$_id', name: '$u.name', points: 1, predictions: 1 } },
  ]),
};

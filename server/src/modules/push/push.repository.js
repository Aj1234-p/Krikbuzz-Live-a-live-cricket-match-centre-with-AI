const PushSubscription = require('./pushSubscription.model');
module.exports = {
  upsert: ({ matchId, endpoint, keys }) => PushSubscription.updateOne({ endpoint }, { $set: { matchId, keys } }, { upsert: true }),
  remove: (endpoint) => PushSubscription.deleteOne({ endpoint }),
  listByMatch: (matchId) => PushSubscription.find({ matchId }).lean(),
};

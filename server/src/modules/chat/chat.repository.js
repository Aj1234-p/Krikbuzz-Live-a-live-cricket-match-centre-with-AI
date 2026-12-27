const Chat = require('./chat.model');
module.exports = {
  create: (m) => Chat.create(m).then((d) => d.toObject()),
  recent: (matchId, n = 20) => Chat.find({ matchId }).sort({ createdAt: -1 }).limit(n).lean(),
};

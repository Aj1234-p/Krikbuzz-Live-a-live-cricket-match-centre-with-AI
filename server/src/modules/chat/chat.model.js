const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: String, text: String,
}, { timestamps: true });
schema.index({ matchId: 1, createdAt: -1 });
module.exports = mongoose.model('ChatMessage', schema);

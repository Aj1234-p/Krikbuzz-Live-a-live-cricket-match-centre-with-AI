const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  matchId: { type: String, required: true, index: true },
  endpoint: { type: String, required: true, unique: true }, // the browser's own push address
  keys: { p256dh: String, auth: String },
}, { timestamps: true });
module.exports = mongoose.model('PushSubscription', schema);

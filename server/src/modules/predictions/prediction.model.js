const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  matchId: { type: String, required: true },
  innings: Number, over: Number,
  bucket: { type: String, enum: ['0-5', '6-10', '11+'] },
  scored: { type: Boolean, default: false },
  points: { type: Number, default: 0 },
}, { timestamps: true });
// The database itself refuses a second prediction for the same fan and over
schema.index({ userId: 1, matchId: 1, innings: 1, over: 1 }, { unique: true });
module.exports = mongoose.model('Prediction', schema);

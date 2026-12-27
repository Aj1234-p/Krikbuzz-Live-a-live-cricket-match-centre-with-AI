const mongoose = require('mongoose');
const ballSchema = new mongoose.Schema({
  matchId: { type: String, required: true },
  seq: { type: Number, required: true },   // 1, 2, 3 ... never reused, never changed
  innings: Number, over: Number,           // over is 0-based
  runs: Number, extras: Number, extraType: String,
  legal: Boolean, wicket: Boolean,
  batter: String, bowler: String, commentary: String,
}, { timestamps: true });
ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });   // no duplicate sequence numbers
ballSchema.index({ matchId: 1, innings: 1, over: 1 });
module.exports = mongoose.model('Ball', ballSchema);

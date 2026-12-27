const mongoose = require('mongoose');
const matchSchema = new mongoose.Schema({
  _id: { type: String }, // readable id such as "demo"
  title: String, venue: String, teams: [String],
  lastSeq: { type: Number, default: 0 }, // atomic counter that hands out ball sequence numbers
}, { timestamps: true });
module.exports = mongoose.model('Match', matchSchema);

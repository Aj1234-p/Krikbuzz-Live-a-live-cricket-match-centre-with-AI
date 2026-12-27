// The exact JSON shape of a ball on the wire (REST and WebSocket use the same one)
const toWireBall = (b) => ({
  type: 'ball', seq: b.seq, matchId: b.matchId, innings: b.innings, over: b.over,
  runs: b.runs, extras: b.extras, extraType: b.extraType || null, legal: b.legal, wicket: b.wicket,
  batter: b.batter, bowler: b.bowler, commentary: b.commentary || null,
});
module.exports = { toWireBall };

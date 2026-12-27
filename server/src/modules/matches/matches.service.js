const { HttpError } = require('../../httpError');
const { summarize } = require('../../services/scoreboard');

function createMatchesService({ repo, config }) {
  const maxBalls = () => config.simOvers * 6;

  // Cricbuzz-style card: both innings of the current match plus a status line
  async function describe(match) {
    const base = { id: match._id, title: match.title, venue: match.venue, teams: match.teams };
    const last = await repo.latestBall(match._id);
    if (!last) return { ...base, status: 'upcoming', innings: [], statusText: 'Match starts soon' };

    const first = Math.ceil(last.innings / 2) * 2 - 1; // odd innings = start of this match
    const balls = await repo.ballsInRange(match._id, first, last.innings);
    const innings = [];
    for (let i = first; i <= last.innings; i++) {
      const s = summarize(balls.filter((b) => b.innings === i));
      innings.push({ innings: i, team: match.teams[(i - 1) % 2], runs: s.runs, wickets: s.wickets, overs: s.overs, legalBalls: s.legalBalls });
    }
    let statusText = `${innings[innings.length - 1].team} batting`;
    if (innings.length === 2) {
      const [a, b] = innings;
      const target = a.runs + 1;
      const done = b.runs >= target || b.wickets >= 10 || b.legalBalls >= maxBalls();
      if (!done) statusText = `${b.team} need ${target - b.runs} runs from ${maxBalls() - b.legalBalls} balls`;
      else if (b.runs >= target) statusText = `${b.team} won by ${10 - b.wickets} wickets`;
      else if (b.runs === a.runs) statusText = 'Match tied';
      else statusText = `${a.team} won by ${a.runs - b.runs} runs`;
    }
    return { ...base, status: 'live', innings, statusText };
  }

  return {
    async list() { return Promise.all((await repo.listMatches()).map(describe)); },
    async get(id) {
      const match = (await repo.listMatches()).find((m) => m._id === id);
      if (!match) throw new HttpError(404, 'Match not found');
      return describe(match);
    },
    ballsSince: (id, since) => repo.findBallsSince(id, since),
  };
}
module.exports = { createMatchesService };

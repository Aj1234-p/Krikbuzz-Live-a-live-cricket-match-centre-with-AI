// What can happen on one delivery. Weights add up to 100.
const WIDE = { runs: 0, extras: 1, extraType: 'wide', legal: false, wicket: false };
const NOBALL = { runs: 0, extras: 1, extraType: 'noball', legal: false, wicket: false };
const WICKET = { runs: 0, extras: 0, extraType: null, legal: true, wicket: true };
const runs = (n) => ({ runs: n, extras: 0, extraType: null, legal: true, wicket: false });

const TABLE = [[3, WIDE], [2, NOBALL], [4, WICKET], [32, runs(0)], [28, runs(1)], [8, runs(2)], [1, runs(3)], [14, runs(4)], [8, runs(6)]];

// rng is injectable so tests can be deterministic
function nextOutcome(rng = Math.random) {
  let r = rng() * 100;
  for (const [weight, outcome] of TABLE) {
    if (r < weight) return { ...outcome };
    r -= weight;
  }
  return runs(0);
}

const TEAMS = ['Team Alpha', 'Team Beta'];
const PLAYERS = [
  ['A. Verma', 'K. Rao', 'S. Iyer', 'M. Khan', 'R. Das', 'P. Nair', 'V. Menon', 'T. Singh', 'D. Patel', 'N. Bose', 'J. Reddy'],
  ['R. Kulkarni', 'F. Ali', 'O. Dsouza', 'Y. Mehta', 'Z. Ahmed', 'I. Basu', 'Q. Thomas', 'U. Gill', 'E. Roy', 'X. Sinha', 'W. Chopra'],
];
module.exports = { nextOutcome, TEAMS, PLAYERS };

const test = require('node:test');
const assert = require('node:assert');
const { summarize, factsFrom, bucketFor, adjacent } = require('../src/services/scoreboard');
const { ball } = require('./helpers/fakes');

test('wides are not legal balls and add a run', () => {
  const s = summarize([ball(1), ball(2, { runs: 0, extras: 1, extraType: 'wide', legal: false }), ball(3)]);
  assert.strictEqual(s.legalBalls, 2); assert.strictEqual(s.runs, 3); assert.strictEqual(s.overs, '0.2');
});
test('run rate and overs after one full over', () => {
  const s = summarize(Array.from({ length: 6 }, (_, i) => ball(i + 1)));
  assert.strictEqual(s.overs, '1.0'); assert.strictEqual(s.runRate, '6.00');
});
test('buckets and neighbours', () => {
  assert.deepStrictEqual([bucketFor(5), bucketFor(6), bucketFor(10), bucketFor(11)], ['0-5', '6-10', '6-10', '11+']);
  assert.ok(adjacent('0-5', '6-10')); assert.ok(!adjacent('0-5', '11+'));
});
test('facts: top scorer and top wicket taker come only from the balls', () => {
  const f = factsFrom([ball(1, { runs: 4, batter: 'K. Rao' }), ball(2, { runs: 1, batter: 'A. Verma' }), ball(3, { wicket: true, runs: 0, bowler: 'L. Dutta' })]);
  assert.deepStrictEqual(f.topScorer, { name: 'K. Rao', runs: 4 });
  assert.deepStrictEqual(f.topWicketTaker, { name: 'L. Dutta', wickets: 1 });
  assert.strictEqual(f.fours, 1);
});

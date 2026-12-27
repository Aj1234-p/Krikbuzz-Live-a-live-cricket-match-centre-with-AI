import test from 'node:test';
import assert from 'node:assert';
import { summarize, mergeBalls, scorecard } from './scoreboard.js';

const ball = (seq, extra = {}) => ({ seq, innings: 1, runs: 1, extras: 0, legal: true, wicket: false, ...extra });

test('wides do not count as legal balls', () => {
  const balls = [ball(1), ball(2, { runs: 0, extras: 1, extraType: 'wide', legal: false }), ball(3)];
  const s = summarize(balls);
  assert.strictEqual(s.legalBalls, 2);
  assert.strictEqual(s.runs, 3);
  assert.strictEqual(s.overs, '0.2');
});

test('six legal balls make one over', () => {
  const balls = Array.from({ length: 6 }, (_, i) => ball(i + 1));
  assert.strictEqual(summarize(balls).overs, '1.0');
  assert.strictEqual(summarize(balls).runRate, '6.00');
});

test('wickets are counted', () => {
  assert.strictEqual(summarize([ball(1, { wicket: true }), ball(2)]).wickets, 1);
});

test('mergeBalls removes duplicates and sorts', () => {
  const merged = mergeBalls([ball(2), ball(1)], [ball(2), ball(3)]);
  assert.deepStrictEqual(merged.map((b) => b.seq), [1, 2, 3]);
});

import { thisOver, ballKind } from './scoreboard.js';

test('thisOver returns only the latest over of the latest innings', () => {
  const balls = [ball(1, { over: 0 }), ball(2, { over: 1 }), ball(3, { over: 1 })];
  assert.deepStrictEqual(thisOver(balls).map((b) => b.seq), [2, 3]);
});

test('ballKind classifies deliveries', () => {
  assert.strictEqual(ballKind(ball(1, { wicket: true })), 'wicket');
  assert.strictEqual(ballKind(ball(1, { extraType: 'wide', runs: 0, extras: 1 })), 'extra');
  assert.strictEqual(ballKind(ball(1, { runs: 6 })), 'boundary');
  assert.strictEqual(ballKind(ball(1, { runs: 1 })), 'plain');
});

test('lastOver is the over of the newest ball (-1 before the first ball)', () => {
  assert.strictEqual(summarize([]).lastOver, -1);
  assert.strictEqual(summarize([ball(1, { over: 0 }), ball(2, { over: 3 })]).lastOver, 3);
});

test('scorecard adds up batters and bowlers', () => {
  const card = scorecard([
    ball(1, { runs: 4, batter: 'K. Rao', bowler: 'H. Malik' }),
    ball(2, { runs: 0, extras: 1, extraType: 'wide', legal: false, batter: 'K. Rao', bowler: 'H. Malik' }),
    ball(3, { runs: 0, wicket: true, batter: 'K. Rao', bowler: 'H. Malik' }),
  ]);
  assert.deepStrictEqual(card.batters, [{ name: 'K. Rao', runs: 4, balls: 2 }]);
  assert.deepStrictEqual(card.bowlers, [{ name: 'H. Malik', overs: '0.2', runs: 5, wickets: 1 }]);
});

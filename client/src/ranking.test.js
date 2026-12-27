import test from 'node:test';
import assert from 'node:assert';
import { rankRows } from './ranking.js';

test('equal points share a rank, and the next rank skips', () => {
  const rows = [{ points: 30 }, { points: 20 }, { points: 20 }, { points: 10 }];
  assert.deepStrictEqual(rankRows(rows).map((r) => r.rank), [1, 2, 2, 4]);
});
test('an empty board stays empty', () => {
  assert.deepStrictEqual(rankRows([]), []);
});

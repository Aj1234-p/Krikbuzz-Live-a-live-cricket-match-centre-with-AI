const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('events');
const { createSimulator } = require('../src/simulator/simulator');
const { nextOutcome } = require('../src/simulator/outcomes');
const { fakeMatchesRepo } = require('./helpers/fakes');

test('outcome table: lowest roll is a wide, highest is a six', () => {
  assert.strictEqual(nextOutcome(() => 0).extraType, 'wide');
  assert.strictEqual(nextOutcome(() => 0.999).runs, 6);
});

test('innings flow: seq increases, overs complete, innings ends, old balls are pruned', async () => {
  const repo = fakeMatchesRepo(); const bus = new EventEmitter();
  const events = { balls: [], overs: 0, ended: 0 };
  bus.on('ball.created', (b) => events.balls.push(b)); bus.on('over.completed', () => events.overs++); bus.on('innings.ended', () => events.ended++);
  const sim = createSimulator({ repo, bus, config: { simOvers: 2, simBallMs: 1 }, rng: () => 0.2 }); // 0.2 = dot ball every time

  for (let i = 0; i < 12; i++) await sim.step();   // innings 1 = 2 overs = 12 legal balls
  assert.strictEqual(events.overs, 2); assert.strictEqual(events.ended, 1);
  await sim.step();
  assert.strictEqual(events.balls.at(-1).innings, 2);          // chase has started
  for (let i = 0; i < 11; i++) await sim.step();               // finish the chase (0 runs, target 1)
  await sim.step();
  assert.strictEqual(events.balls.at(-1).innings, 3);          // a new match begins
  assert.deepStrictEqual(events.balls.map((b) => b.seq), events.balls.map((_, i) => i + 1)); // 1,2,3... no gaps
  assert.ok(!repo.balls.some((b) => b.innings === 1));         // innings 1 was deleted to keep the DB small
});

test('chase ends as soon as the target is reached', async () => {
  const repo = fakeMatchesRepo(); const bus = new EventEmitter(); let ended = 0; bus.on('innings.ended', () => ended++);
  let calls = 0;
  const rng = () => (calls++ < 12 ? 0.2 : 0.9); // innings 1: dots (0 runs). innings 2: 0.9 -> a four, target is 1
  const sim = createSimulator({ repo, bus, config: { simOvers: 2, simBallMs: 1 }, rng });
  for (let i = 0; i < 12; i++) await sim.step();
  await sim.step();                                  // first ball of the chase scores 4 and wins it
  assert.strictEqual(ended, 2);
});

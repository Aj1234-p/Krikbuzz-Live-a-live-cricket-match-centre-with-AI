const test = require('node:test');
const assert = require('node:assert');
const { createPredictionsService } = require('../src/modules/predictions/predictions.service');
const { fakeMatchesRepo, fakePredictionsRepo, ball } = require('./helpers/fakes');

async function setup() {
  const matchesRepo = fakeMatchesRepo(); const repo = fakePredictionsRepo();
  for (let i = 1; i <= 3; i++) await matchesRepo.insertBall(ball(i, { over: 0 })); // over 0 is in progress
  return { matchesRepo, repo, svc: createPredictionsService({ repo, matchesRepo, config: { simOvers: 5 } }) };
}
const rejects = (p, status) => assert.rejects(p, (e) => e.status === status);

test('only the NEXT over can be predicted', async () => {
  const { svc } = await setup();
  await rejects(svc.submit('u1', 'demo', { innings: 1, over: 0, bucket: '0-5' }), 409); // already started
  await rejects(svc.submit('u1', 'demo', { innings: 1, over: 2, bucket: '0-5' }), 409); // too far ahead
  assert.strictEqual((await svc.submit('u1', 'demo', { innings: 1, over: 1, bucket: '0-5' })).ok, true);
});
test('one prediction per fan per over', async () => {
  const { svc } = await setup();
  await svc.submit('u1', 'demo', { innings: 1, over: 1, bucket: '0-5' });
  await rejects(svc.submit('u1', 'demo', { innings: 1, over: 1, bucket: '6-10' }), 409);
});
test('bad input is a 400', async () => {
  const { svc } = await setup();
  await rejects(svc.submit('u1', 'demo', { innings: 1, over: 1, bucket: '99' }), 400);
});
test('prediction locks the moment the over starts', async () => {
  const { svc, matchesRepo } = await setup();
  await matchesRepo.insertBall(ball(4, { over: 1 })); // first ball of over 1 is bowled
  await rejects(svc.submit('u1', 'demo', { innings: 1, over: 1, bucket: '0-5' }), 409);
});
test('scoring: 10 exact, 3 neighbour, 0 otherwise, and never twice', async () => {
  const { svc, matchesRepo, repo } = await setup();
  await svc.submit('u1', 'demo', { innings: 1, over: 1, bucket: '11+' });
  await svc.submit('u2', 'demo', { innings: 1, over: 1, bucket: '6-10' });
  await svc.submit('u3', 'demo', { innings: 1, over: 1, bucket: '0-5' });
  for (let i = 0; i < 6; i++) await matchesRepo.insertBall(ball(10 + i, { over: 1, runs: 2 })); // 12 runs -> 11+
  await svc.scoreOver({ matchId: 'demo', innings: 1, over: 1 });
  await svc.scoreOver({ matchId: 'demo', innings: 1, over: 1 }); // second call must change nothing
  assert.deepStrictEqual(repo.rows.map((r) => r.points), [10, 3, 0]);
});

test('at the innings break, over 0 of the next innings is open', async () => {
  const matchesRepo = fakeMatchesRepo();
  for (let i = 1; i <= 30; i++) await matchesRepo.insertBall(ball(i, { over: Math.floor((i - 1) / 6) }));
  const svc = createPredictionsService({ repo: fakePredictionsRepo(), matchesRepo, config: { simOvers: 5 } });
  assert.deepStrictEqual(await svc.openOver('demo'), { innings: 2, over: 0 });
  assert.strictEqual((await svc.submit('u1', 'demo', { innings: 2, over: 0, bucket: '0-5' })).ok, true);
});

const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('events');
const { isGrounded, templateFor, createCommentary } = require('../src/modules/ai/commentary');
const { createAsk, answerIsGrounded, REFUSAL } = require('../src/modules/ai/ask');
const { createModeration } = require('../src/modules/ai/moderation');
const { fakeMatchesRepo, ball } = require('./helpers/fakes');
const off = { enabled: false };

test('commentary guardrail rejects invented numbers, players and wickets', () => {
  const b = ball(1, { runs: 4, batter: 'A. Verma', bowler: 'H. Malik' });
  assert.ok(isGrounded('A. Verma drives H. Malik for four.', b));
  assert.ok(!isGrounded('A. Verma smashes 99 runs.', b));              // invented number
  assert.ok(!isGrounded('V. Kohli hits four.', b));                     // invented player
  assert.ok(!isGrounded('A. Verma is bowled! Wicket!', b));             // invented wicket
  assert.ok(!isGrounded('A. Verma hits it for six.', b));               // wrong run count
});
test('every ball gets commentary even when the AI is off or lies', async () => {
  for (const llm of [off, { enabled: true, complete: async () => 'V. Kohli hits 99.' }, { enabled: true, complete: async () => { throw new Error('429'); } }]) {
    const repo = fakeMatchesRepo(); const bus = new EventEmitter(); const b = await repo.insertBall(ball(1));
    const ready = new Promise((r) => bus.on('commentary.ready', r));
    createCommentary({ repo, bus, llm }); bus.emit('ball.created', b);
    const done = await ready;
    assert.strictEqual(done.source, 'template'); assert.strictEqual(done.text, templateFor(b)); assert.strictEqual(repo.balls[0].commentary, done.text);
  }
});
test('good AI commentary is accepted', async () => {
  const repo = fakeMatchesRepo(); const bus = new EventEmitter(); const b = await repo.insertBall(ball(1, { runs: 4 }));
  const ready = new Promise((r) => bus.on('commentary.ready', r));
  createCommentary({ repo, bus, llm: { enabled: true, complete: async () => 'A. Verma drives H. Malik for four.' } }); bus.emit('ball.created', b);
  assert.strictEqual((await ready).source, 'ai');
});
test('Ask the match answers from data and refuses the rest', async () => {
  const repo = fakeMatchesRepo();
  await repo.insertBall(ball(1, { runs: 6, batter: 'K. Rao' })); await repo.insertBall(ball(2, { runs: 1, batter: 'A. Verma' }));
  const ask = createAsk({ repo, llm: off });
  assert.match((await ask.answer('demo', 'Who is the top scorer?')).answer, /K\. Rao.*6 runs/);
  assert.match((await ask.answer('demo', 'How many sixes?')).answer, /1 six/);
  assert.strictEqual((await ask.answer('demo', 'Who will win the World Cup in 2030?')).answer, REFUSAL);
  await assert.rejects(ask.answer('demo', 'hi'), (e) => e.status === 400);
});
test('an AI answer with an invented number is replaced by a refusal', async () => {
  const repo = fakeMatchesRepo(); await repo.insertBall(ball(1));
  const ask = createAsk({ repo, llm: { enabled: true, complete: async () => 'The partnership is worth 250 runs.' } });
  assert.strictEqual((await ask.answer('demo', 'Tell me about the partnership')).answer, REFUSAL);
  assert.ok(answerIsGrounded('1 run so far.', { runs: 1 }));
});
test('moderation: word list, AI verdict, and AI outage', async () => {
  assert.strictEqual((await createModeration({ llm: off }).check('you idiot')).allowed, false);
  assert.strictEqual((await createModeration({ llm: { enabled: true, complete: async () => 'BLOCK' } }).check('nasty')).allowed, false);
  assert.strictEqual((await createModeration({ llm: { enabled: true, complete: async () => { throw new Error('down'); } } }).check('great shot')).allowed, true);
});

test('Ask about a player in the match uses that player\'s stored stats; unknown players are refused', async () => {
  const repo = fakeMatchesRepo();
  await repo.insertBall(ball(1, { runs: 4, batter: 'K. Rao', bowler: 'H. Malik' })); await repo.insertBall(ball(2, { runs: 0, batter: 'K. Rao', bowler: 'H. Malik', wicket: true }));
  const ask = createAsk({ repo, llm: off });
  assert.match((await ask.answer('demo', 'About my favourite cricketer K. Rao: tell me about their role')).answer, /K\. Rao has scored 4 off 2 balls/);
  assert.match((await ask.answer('demo', 'How did Malik bowl?')).answer, /H\. Malik has bowled 0\.2 overs.*1 wicket/);
  const unknown = (await ask.answer('demo', 'About my favourite cricketer Smriti Mandhana: her role')).answer;
  assert.ok(unknown.startsWith(REFUSAL)); assert.match(unknown, /K\. Rao/);
});

// One line of commentary per ball, written AFTER the ball has been broadcast, so the feed never waits.
const SYSTEM = 'You are a cricket commentator. Write ONE short sentence (max 20 words) about this single delivery using ONLY the facts given. Do not add names, teams, scores or numbers that are not in the facts.';

// Used when the AI is off, slow, rate-limited or says something that does not match the ball
function templateFor(b) {
  if (b.wicket) return `${b.bowler} strikes! ${b.batter} is out.`;
  if (b.extraType === 'wide') return `Wide ball from ${b.bowler}. One extra run.`;
  if (b.extraType === 'noball') return `No-ball from ${b.bowler}. A free hit chance and an extra run.`;
  if (b.runs === 6) return `${b.batter} hits ${b.bowler} for six!`;
  if (b.runs === 4) return `Four! ${b.batter} finds the boundary off ${b.bowler}.`;
  if (b.runs === 0) return `Dot ball. ${b.bowler} keeps it tight to ${b.batter}.`;
  return `${b.batter} takes ${b.runs} run${b.runs === 1 ? '' : 's'} off ${b.bowler}.`;
}

// Guardrail: the AI sentence must not contradict the ball data. If it does, we throw it away.
function isGrounded(text, b) {
  if (!text || text.length > 200 || /\n/.test(text)) return false;
  const allowed = new Set([b.runs, b.extras, b.runs + b.extras, b.over + 1].map(String));
  if ((text.match(/\d+/g) || []).some((n) => !allowed.has(n))) return false;               // invented numbers
  const names = text.match(/\b[A-Z]\.\s?[A-Z][a-z]+/g) || [];
  if (names.some((n) => n !== b.batter && n !== b.bowler)) return false;                       // invented players
  if (!b.wicket && /\b(wicket|bowled|caught|lbw|stumped|run[- ]out|dismissed)\b/i.test(text)) return false;
  if (b.wicket && !/\b(wicket|bowled|caught|lbw|stumped|out|dismissed|gone|departs|removed)\b/i.test(text)) return false;
  if (b.runs !== 6 && /\b(six|maximum)\b/i.test(text)) return false;
  if (b.runs !== 4 && /\b(four|boundary)\b/i.test(text)) return false;
  return true;
}

function createCommentary({ repo, bus, llm, maxQueue = 100, concurrency = 2 }) {
  const queue = [];
  let active = 0;

  async function finish(ball, text, source) {
    await repo.setCommentary(ball.matchId, ball.seq, text);
    bus.emit('commentary.ready', { matchId: ball.matchId, seq: ball.seq, text, source });
  }

  async function process(ball) {
    if (llm.enabled) {
      try {
        const facts = { over_number: ball.over + 1, batter: ball.batter, bowler: ball.bowler, runs_off_bat: ball.runs, extras: ball.extras, extra_type: ball.extraType, wicket: ball.wicket };
        const out = (await llm.complete({ system: SYSTEM, user: JSON.stringify(facts) })).replace(/^["']|["']$/g, '').trim();
        if (isGrounded(out, ball)) return finish(ball, out, 'ai');
      } catch { /* fall through to the template */ }
    }
    return finish(ball, templateFor(ball), 'template');
  }

  function pump() {
    while (active < concurrency && queue.length) {
      const ball = queue.shift();
      active += 1;
      process(ball).catch((e) => console.error('commentary failed:', e.message)).finally(() => { active -= 1; pump(); });
    }
  }

  bus.on('ball.created', (ball) => {
    if (queue.length >= maxQueue) finish(queue.shift(), 'Play continues.', 'template').catch(() => {}); // overloaded: do not pile up
    queue.push(ball);
    pump();
  });
  return { templateFor };
}
module.exports = { createCommentary, templateFor, isGrounded };

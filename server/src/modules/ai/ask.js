const { HttpError } = require('../../httpError');
const { factsFrom } = require('../../services/scoreboard');

const REFUSAL = "I can't answer that from the match data.";
const SYSTEM = `You answer questions about a cricket match using ONLY the JSON facts provided.
If the facts do not contain the answer, reply exactly: ${REFUSAL}
Never invent players, scores or numbers. Answer in one or two short sentences.`;

// Deterministic answers for the common questions: always correct, no AI needed
function answerFromFacts(q, f) {
  const s = q.toLowerCase();
  if (/(top|highest|leading|best).*(scor|bat|run)|most runs/.test(s)) return f.topScorer ? `${f.topScorer.name} is the top scorer with ${f.topScorer.runs} runs.` : 'No runs have been scored off the bat yet.';
  if (/(most|top|best|leading).*(wicket|bowl)|who.*(took|taken).*wicket/.test(s)) return f.topWicketTaker ? `${f.topWicketTaker.name} has the most wickets: ${f.topWicketTaker.wickets}.` : 'No wickets have fallen yet.';
  if (/run rate|\brr\b/.test(s)) return `The run rate is ${f.runRate}.`;
  if (/six/.test(s)) return `There ${f.sixes === 1 ? 'has been 1 six' : `have been ${f.sixes} sixes`} this innings.`;
  if (/four|boundar/.test(s)) return `There ${f.fours === 1 ? 'has been 1 four' : `have been ${f.fours} fours`} this innings.`;
  if (/extra|wide|no.?ball/.test(s)) return `${f.extras} extra run${f.extras === 1 ? '' : 's'} so far.`;
  if (/wicket/.test(s)) return `${f.wickets} wicket${f.wickets === 1 ? ' has' : 's have'} fallen.`;
  if (/score|total|how many runs|status/.test(s)) return `${f.runs}/${f.wickets} after ${f.overs} overs.`;
  if (/over/.test(s)) return `${f.overs} overs have been bowled.`;
  return null;
}

// "How is K. Rao doing?" -> stats for that player from the stored balls (matched by full name or surname)
function playerAnswer(q, f) {
  const s = q.toLowerCase();
  const people = new Map();
  for (const b of f.batters) people.set(b.name, { bat: b });
  for (const w of f.bowlers) people.set(w.name, { ...(people.get(w.name) || {}), bowl: w });
  const name = [...people.keys()].find((n) => s.includes(n.toLowerCase()) || new RegExp(`\\b${n.split(' ').pop().toLowerCase()}\\b`).test(s));
  if (!name) return null;
  const p = people.get(name), parts = [];
  if (p.bat) parts.push(`${name} has scored ${p.bat.runs} off ${p.bat.balls} ball${p.bat.balls === 1 ? '' : 's'} this innings`);
  if (p.bowl) parts.push(`${name} has bowled ${p.bowl.overs} overs, giving ${p.bowl.runs} runs and taking ${p.bowl.wickets} wicket${p.bowl.wickets === 1 ? '' : 's'}`);
  return `${parts.join('. ')}.`;
}

// Every number and every player name in an AI answer must exist in the facts, or we refuse
function answerIsGrounded(answer, facts) {
  const json = JSON.stringify(facts);
  const known = new Set(json.match(/\d+/g) || []);
  if ((answer.match(/\d+/g) || []).some((n) => !known.has(n))) return false;
  return (answer.match(/\b[A-Z]\.\s?[A-Z][a-z]+/g) || []).every((n) => json.includes(n));
}

function createAsk({ repo, llm }) {
  return {
    async answer(matchId, question) {
      const q = typeof question === 'string' ? question.trim() : '';
      if (q.length < 3 || q.length > 200) throw new HttpError(400, 'Ask a question of 3 to 200 characters');
      const last = await repo.latestBall(matchId);
      if (!last) return { answer: 'The match has not started yet.' };
      const facts = factsFrom(await repo.ballsForInnings(matchId, last.innings));

      const direct = playerAnswer(q, facts) || answerFromFacts(q, facts);
      if (direct) return { answer: direct };
      if (/cricketer|player/i.test(q)) {
        const names = [...new Set([...facts.batters, ...facts.bowlers].map((x) => x.name))].slice(0, 6).join(', ');
        return { answer: `${REFUSAL} I only have data for players in this match, for example: ${names}.` };
      }
      if (!llm.enabled) return { answer: REFUSAL };
      try {
        const out = await llm.complete({ system: SYSTEM, user: `FACTS: ${JSON.stringify(facts)}\nQUESTION: ${q}`, maxTokens: 120, temperature: 0.1 });
        return { answer: answerIsGrounded(out, facts) ? out : REFUSAL };
      } catch {
        return { answer: REFUSAL };
      }
    },
  };
}
module.exports = { createAsk, answerFromFacts, answerIsGrounded, REFUSAL };

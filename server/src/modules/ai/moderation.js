// Demo word list (the AI is the main judge). It also protects us when the AI is down.
const BLOCKLIST = ['idiot', 'moron', 'stupid', 'loser', 'scum', 'kill you', 'hate you', 'shut up'];
const SYSTEM = 'You moderate a cricket fan chat. Reply with exactly one word: BLOCK if the message contains abuse, hate, threats, harassment, sexual content or spam, otherwise ALLOW.';

function createModeration({ llm }) {
  return {
    async check(text) {
      const lower = text.toLowerCase();
      if (BLOCKLIST.some((w) => lower.includes(w))) return { allowed: false, reason: 'blocklist' };
      if (!llm.enabled) return { allowed: true };
      try {
        const out = await llm.complete({ system: SYSTEM, user: text, maxTokens: 3, temperature: 0 });
        return /BLOCK/i.test(out) ? { allowed: false, reason: 'ai' } : { allowed: true };
      } catch {
        return { allowed: true, degraded: true }; // AI down: the word list above already passed, so keep chat alive
      }
    },
  };
}
module.exports = { createModeration, BLOCKLIST };

const { HttpError } = require('../../httpError');

function createChatService({ repo, moderation, bus }) {
  return {
    async post(matchId, user, rawText) {
      const text = typeof rawText === 'string' ? rawText.trim() : '';
      if (text.length < 1 || text.length > 300) throw new HttpError(400, 'Message must be 1 to 300 characters');
      const verdict = await moderation.check(text);
      if (!verdict.allowed) throw new HttpError(422, 'Message blocked by moderation');
      const saved = await repo.create({ matchId, userId: user.id, name: user.name || 'Fan', text });
      const msg = { type: 'chat', id: String(saved._id), name: saved.name, text: saved.text, at: saved.createdAt };
      bus.emit('chat.created', { matchId, msg });
      return msg;
    },
  };
}
module.exports = { createChatService };

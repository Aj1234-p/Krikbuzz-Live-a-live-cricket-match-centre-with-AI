const { HttpError } = require('../../httpError');

function createPushService({ repo, sender }) {
  const enabled = () => Boolean(sender && sender.publicKey);

  return {
    enabled,
    publicKey() {
      if (!enabled()) throw new HttpError(503, 'Push notifications are not configured on this server');
      return { publicKey: sender.publicKey };
    },
    async subscribe(matchId, sub) {
      if (!enabled()) throw new HttpError(503, 'Push notifications are not configured on this server');
      const valid = sub && typeof sub.endpoint === 'string' && sub.endpoint.startsWith('https://') && sub.keys && sub.keys.p256dh && sub.keys.auth;
      if (!valid) throw new HttpError(400, 'A valid push subscription is required');
      await repo.upsert({ matchId, endpoint: sub.endpoint, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } });
      return { ok: true };
    },
    async unsubscribe(endpoint) {
      if (typeof endpoint === 'string') await repo.remove(endpoint);
      return { ok: true };
    },
    // Called for every wicket. Sends to every subscribed browser; forgets browsers that no longer exist.
    async notifyWicket(ball) {
      if (!enabled()) return 0;
      const payload = JSON.stringify({ title: 'Wicket!', body: `${ball.bowler} gets ${ball.batter}.`, tag: `wicket-${ball.seq}` });
      let sent = 0;
      await Promise.all((await repo.listByMatch(ball.matchId)).map(async (s) => {
        try {
          await sender.send({ endpoint: s.endpoint, keys: s.keys }, payload);
          sent += 1;
        } catch (err) {
          if (err.statusCode === 404 || err.statusCode === 410) await repo.remove(s.endpoint); // browser unsubscribed
        }
      }));
      return sent;
    },
  };
}
module.exports = { createPushService };

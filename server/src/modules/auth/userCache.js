// Remembers each user for a few seconds so that checking the database on every request stays cheap.
// An admin action (promote, demote, suspend) calls invalidate(), so the change applies at once.
function createUserCache({ repo, ttlMs = 5000 }) {
  const cache = new Map();
  return {
    async load(id) {
      const key = String(id);
      const hit = cache.get(key);
      if (hit && Date.now() - hit.at < ttlMs) return hit.user;
      const user = await repo.findById(id);
      cache.set(key, { user, at: Date.now() });
      return user;
    },
    invalidate(id) { cache.delete(String(id)); },
  };
}
module.exports = { createUserCache };

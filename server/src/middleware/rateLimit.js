// Sliding-window limiter kept in memory. Fine for one instance; with several instances
// the counters would have to live in Redis (mention this in the walkthrough).
function rateLimit({ max, windowMs, key, message = 'Too many requests. Slow down.' }) {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    for (const [k, arr] of hits) if (!arr.some((t) => now - t < windowMs)) hits.delete(k);
  }, windowMs).unref();

  return (req, res, next) => {
    const k = key(req);
    const now = Date.now();
    const recent = (hits.get(k) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      res.set('Retry-After', String(Math.ceil((windowMs - (now - recent[0])) / 1000)));
      return res.status(429).json({ error: message });
    }
    recent.push(now);
    hits.set(k, recent);
    next();
  };
}
module.exports = rateLimit;

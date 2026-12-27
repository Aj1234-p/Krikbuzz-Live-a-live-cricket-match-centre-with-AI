class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
// Express 4 does not forward async errors by itself; this wrapper does it for us
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
module.exports = { HttpError, wrap };

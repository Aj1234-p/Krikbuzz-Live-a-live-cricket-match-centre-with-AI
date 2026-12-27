const jwt = require('jsonwebtoken');
const config = require('../config');

// server.js plugs in a function that loads the CURRENT user from the database.
// Then every logged-in request uses the role stored in the database, not the one inside the token,
// and a suspended or deleted user is stopped at once. (Without it, as in unit tests, only the token is checked.)
let loadUser = null;
function useUserLoader(fn) { loadUser = fn; }

function readToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try { return jwt.verify(header.slice(7), config.jwtSecret, { algorithms: ['HS256'] }); } catch { return null; }
}

// Reads "Authorization: Bearer <token>", verifies signature + expiry, attaches req.user
async function requireAuth(req, res, next) {
  const payload = readToken(req);
  if (!payload) return res.status(401).json({ error: 'Unauthorized' });
  if (!loadUser) { req.user = payload; return next(); }

  const current = await loadUser(payload.id);
  if (!current) return res.status(401).json({ error: 'Unauthorized' });
  if (current.suspended) return res.status(403).json({ error: 'Your account is suspended', code: 'suspended' });
  req.user = { id: payload.id, role: current.role, name: current.name };
  next();
}

// Roles are enforced on the SERVER, from the user's current role, never from the request body
const requireRole = (role) => (req, res, next) =>
  req.user && req.user.role === role ? next() : res.status(403).json({ error: 'Forbidden' });

// Like requireAuth but anonymous requests are allowed (used where the user is optional)
function optionalAuth(req, res, next) {
  const payload = readToken(req);
  if (payload) req.user = payload;
  next();
}

module.exports = { requireAuth, requireRole, optionalAuth, useUserLoader };

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../../config');
const { HttpError } = require('../../httpError');
const repo = require('./auth.repository');

// Never send the password hash back to the client
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

const makeToken = (user) =>
  jwt.sign({ id: user._id, role: user.role, name: user.name }, config.jwtSecret, { expiresIn: '7d' });

// Everyone who signs up is a fan. Admins are made later by an existing admin, or by the seed script.
async function signup({ email, password, name }) {
  email = email.toLowerCase().trim();
  if (await repo.findByEmail(email)) throw new HttpError(409, 'Email already registered');

  const passwordHash = await bcrypt.hash(password, 10); // hash, never store plain text
  const user = await repo.create({ name, email, passwordHash, role: 'fan' });
  return { token: makeToken(user), user: publicUser(user) };
}

async function login({ email, password }) {
  const user = await repo.findByEmail(email.toLowerCase().trim());
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  // Same message for "no such email" and "wrong password" so attackers learn nothing
  if (!ok) throw new HttpError(401, 'Invalid email or password');
  if (user.suspended) throw new HttpError(403, 'Your account is suspended. Please contact an admin.');
  return { token: makeToken(user), user: publicUser(user) };
}

module.exports = { signup, login, HttpError };

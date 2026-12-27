// The ONLY file that talks to MongoDB about users.
const User = require('./user.model');

const FIELDS = 'name email role suspended isOwner createdAt';
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findByEmail = (email) => User.findOne({ email });
const create = (data) => User.create(data);

async function findById(id) {
  try {
    return await User.findById(id).select(FIELDS).lean();
  } catch (err) {
    if (err.name === 'CastError') return null; // a malformed id is simply "not found"
    throw err;                                  // a database problem must not look like "this user was deleted"
  }
}

// Admin panel: newest first within each role (admins on top). Search matches name or email.
function listUsers({ search = '', limit = 50 } = {}) {
  const term = escapeRegex(String(search).trim().slice(0, 60));
  const filter = term ? { $or: [{ name: new RegExp(term, 'i') }, { email: new RegExp(term, 'i') }] } : {};
  return User.find(filter).select(FIELDS).sort({ role: 1, createdAt: -1 }).limit(limit).lean();
}

const update = (id, changes) => User.findByIdAndUpdate(id, changes, { returnDocument: 'after' }).select(FIELDS).lean();
const setRole = (id, role) => update(id, { role });
const setSuspended = (id, suspended) => update(id, { suspended });

// seed script helpers
const findOwner = () => User.findOne({ isOwner: true }).select(FIELDS).lean();
const makeOwner = (id) => update(id, { role: 'admin', isOwner: true, suspended: false });

module.exports = { findByEmail, create, findById, listUsers, setRole, setSuspended, findOwner, makeOwner };

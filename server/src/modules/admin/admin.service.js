const { HttpError } = require('../../httpError');

// What admins may do with accounts. There is deliberately no "delete account" here.
function createAdminService({ repo, onUserChanged = () => {} }) {
  // Only these fields ever leave the server (never the password hash)
  const view = (u) => ({
    id: String(u._id), name: u.name, email: u.email, role: u.role,
    suspended: Boolean(u.suspended), isOwner: Boolean(u.isOwner), createdAt: u.createdAt,
  });

  async function getOr404(id) {
    const user = await repo.findById(id);
    if (!user) throw new HttpError(404, 'User not found');
    return user;
  }
  const isSelf = (actor, id) => String(actor.id) === String(id);

  return {
    async list(search) {
      return (await repo.listUsers({ search, limit: 50 })).map(view);
    },

    async setRole(actor, id, role) {
      if (role !== 'admin' && role !== 'fan') throw new HttpError(400, 'Role must be admin or fan');
      if (isSelf(actor, id)) throw new HttpError(403, 'You cannot change your own role');
      const user = await getOr404(id);
      if (user.isOwner) throw new HttpError(403, 'The owner account is protected');
      if (user.role === role) return view(user); // nothing to change
      if (role === 'admin' && user.suspended) throw new HttpError(409, 'Un-suspend this fan before making them an admin');
      const updated = await repo.setRole(id, role);
      onUserChanged(id); // the change applies immediately
      return view(updated);
    },

    async setSuspended(actor, id, suspended) {
      if (typeof suspended !== 'boolean') throw new HttpError(400, 'suspended must be true or false');
      if (isSelf(actor, id)) throw new HttpError(403, 'You cannot suspend yourself');
      const user = await getOr404(id);
      if (user.isOwner) throw new HttpError(403, 'The owner account is protected');
      if (user.role === 'admin') throw new HttpError(409, 'Remove their admin role before suspending them');
      if (Boolean(user.suspended) === suspended) return view(user);
      const updated = await repo.setSuspended(id, suspended);
      onUserChanged(id);
      return view(updated);
    },
  };
}
module.exports = { createAdminService };

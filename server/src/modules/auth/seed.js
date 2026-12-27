const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Creates the first admin (the "owner"), or marks an existing account as the owner.
// Runs from the command line only: npm run seed:admin
async function seedOwner({ email, password, name }, { repo, hash }) {
  email = String(email || '').toLowerCase().trim();
  if (!EMAIL.test(email)) throw new Error('Set ADMIN_EMAIL in .env to a valid email address');

  const owner = await repo.findOwner();
  if (owner && owner.email !== email) throw new Error(`An owner already exists (${owner.email}). Nothing was changed.`);

  const existing = await repo.findByEmail(email);
  if (existing) {
    await repo.makeOwner(existing._id); // keeps their current password
    return { created: false, email };
  }
  if (!password || password.length < 8) throw new Error('Set ADMIN_PASSWORD in .env (at least 8 characters)');
  await repo.create({ name: name || 'Owner', email, passwordHash: await hash(password), role: 'admin', isOwner: true });
  return { created: true, email };
}
module.exports = { seedOwner };

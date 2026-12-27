// One-time setup: creates the first admin (the owner) from ADMIN_EMAIL / ADMIN_PASSWORD in .env
//   npm run seed:admin
const config = require('../src/config'); // loads .env
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const repo = require('../src/modules/auth/auth.repository');
const { seedOwner } = require('../src/modules/auth/seed');

async function main() {
  if (!config.mongoUri) throw new Error('MONGODB_URI is not set');
  await mongoose.connect(config.mongoUri);
  const result = await seedOwner(
    { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, name: process.env.ADMIN_NAME },
    { repo, hash: (p) => bcrypt.hash(p, 10) },
  );
  console.log(result.created ? `Owner account created for ${result.email}.` : `${result.email} already existed and is now the owner (password unchanged).`);
  console.log('Now delete ADMIN_PASSWORD from your .env file.');
}

main()
  .catch((err) => { console.error('Seed failed:', err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());

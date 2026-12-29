const db = require('./db');

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!email || !password || password.length < 8) {
  console.error('Usage: set ADMIN_EMAIL and ADMIN_PASSWORD (min 8 chars) in environment, then run npm run create-admin');
  process.exit(1);
}

const existing = db.findUserByEmail(email.toLowerCase());
if (existing) {
  console.log(`Admin user ${email} already exists.`);
  process.exit(0);
}

db.createUser('Admin', email.toLowerCase(), password, 'admin');
console.log(`✅ Created admin user: ${email}`);

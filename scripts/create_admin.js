// Mock server-only module for standalone script execution
const Module = require('module');
const originalRequire = Module.prototype.require;
Module.prototype.require = function (id) {
  if (id === 'server-only') return {};
  return originalRequire.apply(this, arguments);
};

// Load environment variables
const fs = require('fs');
const path = require('path');
const envContent = fs.readFileSync(path.join(__dirname, '../.env.local'), 'utf8');
envContent.split('\n').forEach((line) => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
});
process.env.POSTGRES_URL = process.env.DATABASE_URL;

const { createAdminClient } = require('../lib/supabase/admin');
const { db } = require('../lib/db');
const { userRoles } = require('../lib/db/schema');

async function main() {
  const email = process.argv[2];
  const password = process.argv[3];

  if (!email || !password) {
    console.error('Usage: npx tsx scripts/create_admin.js <email> <password>');
    process.exit(1);
  }

  const admin = createAdminClient();

  try {
    console.log(`Creating user: ${email}...`);
    const { data, error } = await admin.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true,
    });

    if (error) throw error;
    const userId = data.user.id;
    console.log(`User created successfully with ID: ${userId}`);

    // Wait a brief moment for the handle_new_user signup trigger to finish
    await new Promise((resolve) => setTimeout(resolve, 1500));

    console.log(`Granting admin role in user_roles table...`);
    await db.insert(userRoles).values({
      userId: userId,
      role: 'admin',
      status: 'active',
      reviewedAt: new Date(),
    });

    console.log(`\n🎉 Admin account successfully created!`);
    console.log(`Email: ${email}`);
    console.log(`You can now sign in at http://localhost:3000/admin/login`);

  } catch (err) {
    console.error('❌ Failed to create admin account:', err.message || err);
    process.exit(1);
  }
}

main();

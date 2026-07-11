const fs = require('fs');
const path = require('path');
const postgres = require('postgres');

// Load environment variables
const envContent = fs.readFileSync(path.join(__dirname, '../.env.local'), 'utf8');
envContent.split('\n').forEach((line) => {
  const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
  if (match) {
    let value = match[2] || '';
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
});

const connectionString = process.env.POSTGRES_URL;
if (!connectionString) {
  console.error("POSTGRES_URL environment variable is missing!");
  process.exit(1);
}

const sqlFile = path.join(__dirname, '../supabase/migrations/004_add_email_to_profiles.sql');
const sqlContent = fs.readFileSync(sqlFile, 'utf8');

async function main() {
  console.log('Connecting to database...');
  const sql = postgres(connectionString, { prepare: false });

  try {
    console.log('Running migration...');
    await sql.unsafe(sqlContent);
    console.log('Migration successfully completed!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await sql.end();
  }
}

main();

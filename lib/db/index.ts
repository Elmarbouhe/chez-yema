import 'server-only';
import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

// Supabase uses transaction-mode pooling on port 6543.
// We disable `prepare` (prepared statements) because the pooler doesn't support them.
const client = postgres(process.env.POSTGRES_URL!, { prepare: false });

export const db = drizzle(client, { schema });

import { Pool } from 'pg';

const globalForPg = globalThis as unknown as { pgPool?: Pool };

export function getDb() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured. Copy .env.example to .env.local.');
  if (!globalForPg.pgPool) globalForPg.pgPool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 3000 });
  return globalForPg.pgPool;
}

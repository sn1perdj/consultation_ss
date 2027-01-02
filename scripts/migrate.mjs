import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const migrationsDirectory = new URL('../db/migrations/', import.meta.url);

export async function readMigrations(directory = migrationsDirectory) {
  const names = (await readdir(directory)).filter((name) => name.endsWith('.sql')).sort();
  if (names.length === 0) throw new Error('No SQL migrations found.');
  const versions = new Set();
  return Promise.all(names.map(async (name) => {
    const version = /^(\d{4})_[a-z0-9_]+\.sql$/.exec(name)?.[1];
    if (!version || versions.has(version)) {
      throw new Error(`Invalid or duplicate migration version: ${name}`);
    }
    versions.add(version);
    const sql = (await readFile(new URL(name, directory), 'utf8')).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    return { name, sql, checksum: createHash('sha256').update(sql).digest('hex') };
  }));
}

export async function applyMigrations(client, migrations, log = console.log) {
  await client.query('BEGIN');
  try {
    await client.query("SET LOCAL lock_timeout = '30s'");
    await client.query("SET LOCAL statement_timeout = '5min'");
    // Transaction-level locks also work through transaction-mode connection poolers.
    await client.query('SELECT pg_advisory_xact_lock(731924, 1)');
    await client.query(`CREATE TABLE IF NOT EXISTS public.schema_migrations (
      name TEXT PRIMARY KEY,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const { rows } = await client.query('SELECT name, checksum FROM public.schema_migrations ORDER BY name');
    const applied = new Map(rows.map((row) => [row.name, row.checksum]));
    const available = new Map(migrations.map((migration) => [migration.name, migration]));
    for (const row of rows) {
      if (available.get(row.name)?.checksum !== row.checksum) {
        throw new Error(`Applied migration changed or is missing: ${row.name}. Restore it and add a new migration.`);
      }
    }
    const lastApplied = rows.at(-1)?.name;
    for (const migration of migrations) {
      if (applied.has(migration.name)) continue;
      if (lastApplied && migration.name < lastApplied) {
        throw new Error(`Migration ${migration.name} precedes an applied migration. Use a newer version.`);
      }
      log(`Applying ${migration.name}`);
      await client.query(migration.sql);
      await client.query('INSERT INTO public.schema_migrations (name, checksum) VALUES ($1, $2)',
        [migration.name, migration.checksum]);
    }
    await client.query('COMMIT');
    log('Database migrations complete.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

async function main() {
  // CI uses the production env file; local runs use .env.local via the npm script.
  const isPostgresUrl = (value) => /^postgres(ql)?:\/\//i.test(value);
  const cleanUrl = (value) => (value ?? '').trim().replace(/^["']|["']$/g, '');
  const migrationUrl = cleanUrl(process.env.DATABASE_MIGRATION_URL);
  const dbUrl = cleanUrl(process.env.DATABASE_URL);
  let targetEnv = 'DATABASE_URL';
  let connectionString = dbUrl;
  if (migrationUrl && isPostgresUrl(migrationUrl)) {
    targetEnv = 'DATABASE_MIGRATION_URL';
    connectionString = migrationUrl;
  } else if (migrationUrl) {
    console.warn(`Ignoring invalid DATABASE_MIGRATION_URL (length=${migrationUrl.length}): does not start with postgresql:// or postgres://`);
  }
  if (!connectionString) throw new Error('DATABASE_URL is required for migrations.');
  let targetHost = '(invalid URL)';
  try {
    targetHost = new URL(connectionString).hostname || '(empty host)';
  } catch {
    console.error(`Invalid ${targetEnv} (length=${connectionString.length}): does not start with postgresql:// or postgres://`);
  }
  console.log(`Connecting via ${targetEnv} to host: ${targetHost}`);
  const migrations = await readMigrations();
  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 30_000 });
  try {
    await client.connect();
    await applyMigrations(client, migrations);
  } finally {
    await client.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    // Avoid logging connection strings or SQL that might contain credentials/data.
    const message = String(error.message).replace(/postgres(?:ql)?:\/\/[^\s]+/gi, '[redacted database URL]');
    console.error(`Database migration failed: ${message}`);
    process.exitCode = 1;
  });
}

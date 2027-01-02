# Database migrations

Add each schema change as a new numbered SQL file here, for example
`0002_add_event_location.sql`:

```sql
ALTER TABLE events ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT '';
```

Run locally against the database configured in `.env.local`:

```powershell
npm.cmd run db:migrate
```

Use Node.js 24, matching CI. This command changes the database in your local
`DATABASE_URL`; use a development database when testing changes.

Push the migration alongside the application code to `main`. GitHub Actions
builds the app, reads the production database URL downloaded from Vercel, applies
pending migrations, and deploys only if they succeed. No additional GitHub
database secret is required. An optional `DATABASE_MIGRATION_URL` in the same
environment can provide a dedicated migration connection; otherwise the runner
uses `DATABASE_URL`, including pooled PostgreSQL connections.

`public.schema_migrations` records filenames, checksums, and execution times.
Completed migrations are skipped. Never edit, delete, or rename an applied file;
add a higher-numbered migration instead. The runner rejects changed/missing files
and new migrations numbered earlier than an applied migration. Line ending
differences between Windows and Linux do not change checksums.

All pending SQL and migration records run in one transaction. A transaction-level
advisory lock serializes runners, and failures roll back the pending batch. Do
not include `BEGIN`, `COMMIT`, `ROLLBACK`, or commands that cannot run inside a
transaction, such as `CREATE INDEX CONCURRENTLY`, in migration files.

The first migration creates the current tables if missing and adds missing Kala
seed records without changing existing records. It can run against a database
already initialized with `db/init.sql`. It does not repair arbitrary differences
in pre-existing tables or copy local data into production. `db/init.sql` remains
the Docker initialization script; editing it alone does not change production.

Make migrations compatible with the version of the site already running: add a
new column/table first, deploy code that uses it, then remove obsolete structures
in a later release. If deployment fails after migrations succeed, those schema
changes remain applied. Re-running the workflow skips them. Reverting website
code does not roll back the database; make a new migration for any correction.

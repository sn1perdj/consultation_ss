import assert from 'node:assert/strict';
import test from 'node:test';
import { applyMigrations, readMigrations } from './migrate.mjs';

function fakeClient(rows = [], failSql) {
  const calls = [];
  return {
    calls,
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql === failSql) throw new Error('SQL failed');
      return { rows: sql.startsWith('SELECT name, checksum') ? rows : [] };
    },
  };
}

const first = { name: '0001_first.sql', sql: 'CREATE TABLE first (id INT);', checksum: 'first' };
const second = { name: '0002_second.sql', sql: 'ALTER TABLE first ADD COLUMN title TEXT;', checksum: 'second' };
const silent = () => {};

test('applies pending SQL in order under a transaction lock and records completion', async () => {
  const client = fakeClient();
  await applyMigrations(client, [first, second], silent);
  const statements = client.calls.map(({ sql }) => sql);
  assert.equal(statements[0], 'BEGIN');
  assert.ok(statements.indexOf('SELECT pg_advisory_xact_lock(731924, 1)') < statements.indexOf(first.sql));
  assert.ok(statements.indexOf(first.sql) < statements.indexOf(second.sql));
  assert.deepEqual(client.calls.filter(({ params }) => params).map(({ params }) => params),
    [[first.name, first.checksum], [second.name, second.checksum]]);
  assert.equal(statements.at(-1), 'COMMIT');
});

test('repeat runs skip previously applied migrations', async () => {
  const client = fakeClient([first]);
  await applyMigrations(client, [first, second], silent);
  assert.ok(!client.calls.some(({ sql }) => sql === first.sql));
  assert.ok(client.calls.some(({ sql }) => sql === second.sql));
});

test('SQL failure rolls back the batch and prevents subsequent migrations', async () => {
  const client = fakeClient([], first.sql);
  await assert.rejects(applyMigrations(client, [first, second], silent), /SQL failed/);
  assert.equal(client.calls.at(-1).sql, 'ROLLBACK');
  assert.ok(!client.calls.some(({ sql }) => sql === second.sql || sql === 'COMMIT'));
});

test('changed or deleted applied files fail before new SQL executes', async () => {
  for (const migrations of [[{ ...first, checksum: 'changed' }, second], [second]]) {
    const client = fakeClient([first]);
    await assert.rejects(applyMigrations(client, migrations, silent), /changed or is missing/);
    assert.equal(client.calls.at(-1).sql, 'ROLLBACK');
    assert.ok(!client.calls.some(({ sql }) => sql === second.sql));
  }
});

test('rejects adding migrations before already applied versions', async () => {
  const client = fakeClient([second]);
  await assert.rejects(applyMigrations(client, [first, second], silent), /precedes an applied migration/);
  assert.equal(client.calls.at(-1).sql, 'ROLLBACK');
});

test('loads the real baseline without overwriting existing seed data', async () => {
  const migrations = await readMigrations();
  assert.equal(migrations[0].name, '0001_initial_schema.sql');
  for (const table of ['chandra_kalas', 'events', 'event_bookings', 'consultation_bookings', 'enquiries', 'consultation_platform_store']) {
    assert.ok(migrations[0].sql.includes('CREATE TABLE IF NOT EXISTS ' + table + ' ('));
  }
  assert.match(migrations[0].sql, /ON CONFLICT DO NOTHING/);
});

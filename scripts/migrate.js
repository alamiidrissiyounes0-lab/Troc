import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripMigrationTransactionWrappers } from '../src/db/strip-migration-wrappers.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const migrationsDir = resolve(root, 'database/migrations');
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL_REQUIRED');
// Production schema changes require a deliberate, separately documented opt-in.
if (process.env.NODE_ENV === 'production' && process.env.TROC_ALLOW_PRODUCTION_MIGRATIONS !== 'true') {
  throw new Error('PRODUCTION_MIGRATIONS_REQUIRE_EXPLICIT_APPROVAL_FLAG');
}

const { Pool } = await import('pg');
const pool = new Pool({
  connectionString: databaseUrl,
  max: 1,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined
});
const lockKey = '1414677315';
const client = await pool.connect();
try {
  await client.query('SELECT pg_advisory_lock($1::bigint)', [lockKey]);
  await client.query(`CREATE TABLE IF NOT EXISTS troc_schema_migrations (
    version text PRIMARY KEY,
    checksum text NOT NULL,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  // The application runtime must never read or alter migration metadata.
  // Default privileges may grant new tables to troc_app, so explicitly keep
  // this control table owner-only whenever the migration runner starts.
  await client.query(`DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'troc_app') THEN
      EXECUTE 'REVOKE ALL ON TABLE public.troc_schema_migrations FROM troc_app';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'troc_runtime') THEN
      EXECUTE 'REVOKE ALL ON TABLE public.troc_schema_migrations FROM troc_runtime';
    END IF;
  END $$`);
  const names = (await readdir(migrationsDir)).filter(n => /^\d{3}_[a-z0-9_]+\.sql$/.test(n)).sort();
  if (!names.length) throw new Error('NO_MIGRATIONS_FOUND');
  for (const name of names) {
    const sql = await readFile(resolve(migrationsDir, name), 'utf8');
    const checksum = createHash('sha256').update(sql).digest('hex');
    const prior = await client.query('SELECT checksum FROM troc_schema_migrations WHERE version = $1', [name]);
    if (prior.rowCount) {
      if (prior.rows[0].checksum !== checksum) throw new Error(`MIGRATION_CHECKSUM_MISMATCH:${name}`);
      process.stdout.write(`SKIP ${name}\n`);
      continue;
    }
    process.stdout.write(`APPLY ${name}\n`);
    // Keep each migration and its tracking row in one transaction. Existing
    // migration files have outer BEGIN/COMMIT wrappers; strip only those
    // wrappers so a crash cannot commit schema changes without recording them.
    const body = stripMigrationTransactionWrappers(sql);
    await client.query('BEGIN');
    try {
      await client.query(body);
      await client.query('INSERT INTO troc_schema_migrations(version, checksum) VALUES ($1, $2)', [name, checksum]);
      await client.query('COMMIT');
    } catch (error) {
      try { await client.query('ROLLBACK'); } catch {}
      throw error;
    }
    process.stdout.write(`DONE ${name}\n`);
  }
  process.stdout.write(`MIGRATIONS_OK ${names.length}\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
} finally {
  try { await client.query('SELECT pg_advisory_unlock($1::bigint)', [lockKey]); } catch {}
  client.release();
  await pool.end();
}

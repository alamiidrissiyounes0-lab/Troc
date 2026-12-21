import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMigrationPlan } from '../src/db/migration-plan.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  process.stderr.write('DATABASE_URL_REQUIRED — aucun accès à la base effectué.\n');
  process.exit(2);
}
const migrationsDir = resolve(root, 'database/migrations');
const names = (await readdir(migrationsDir)).filter(name => /^\d{3}_[a-z0-9_]+\.sql$/.test(name)).sort();
const migrations = await Promise.all(names.map(async version => ({
  version,
  checksum: createHash('sha256').update(await readFile(resolve(migrationsDir, version))).digest('hex')
})));
const { Pool } = await import('pg');
const pool = new Pool({ connectionString: databaseUrl, max: 1, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined });
try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const identity = await client.query('SELECT current_database() AS database_name, current_user AS database_user');
    const exists = await client.query("SELECT to_regclass('public.troc_schema_migrations') IS NOT NULL AS exists");
    let appliedRows = [];
    if (exists.rows[0].exists) {
      const result = await client.query('SELECT version, checksum FROM troc_schema_migrations ORDER BY version');
      appliedRows = result.rows;
    }
    const plan = buildMigrationPlan(migrations, appliedRows);
    process.stdout.write(`DATABASE ${identity.rows[0].database_name}\nUSER ${identity.rows[0].database_user}\n`);
    process.stdout.write(`MIGRATIONS_TOTAL ${migrations.length}\nAPPLIED ${appliedRows.length}\nPENDING ${plan.pending.length}\n`);
    for (const version of plan.pending) process.stdout.write(`WOULD_APPLY ${version}\n`);
    for (const version of plan.drift) process.stdout.write(`CHECKSUM_DRIFT ${version}\n`);
    for (const version of plan.unknownApplied) process.stdout.write(`UNKNOWN_APPLIED_MIGRATION ${version}\n`);
    process.stdout.write(`PLAN ${plan.safe ? 'SAFE_TO_REVIEW' : 'BLOCKED'}\nREAD_ONLY true — aucune migration exécutée.\n`);
    if (!plan.safe) process.exitCode = 2;
    await client.query('ROLLBACK');
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    throw error;
  } finally { client.release(); }
} catch (error) {
  process.stderr.write(`MIGRATION_PLAN_FAILED ${error.code ?? error.name}\n`);
  process.exitCode = 1;
} finally { await pool.end(); }

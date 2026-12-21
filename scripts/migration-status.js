import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareMigrationStatus } from '../src/db/migration-status.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL_REQUIRED');
const { Pool } = await import('pg');
const pool = new Pool({ connectionString: databaseUrl, max: 1, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined });
try {
  const client = await pool.connect();
  try {
    await client.query('BEGIN READ ONLY');
    const exists = await client.query("SELECT to_regclass('public.troc_schema_migrations') AS table_name");
    if (!exists.rows[0].table_name) {
      await client.query('ROLLBACK');
      process.stdout.write('MIGRATION_LEDGER_NOT_FOUND — aucune migration enregistrée.\n');
      process.exitCode = 2;
    } else {
      const result = await client.query('SELECT version, checksum FROM public.troc_schema_migrations ORDER BY version');
      await client.query('COMMIT');
      const dir = resolve(root, 'database/migrations');
      const names = (await readdir(dir)).filter(name => /^\d{3}_[a-z0-9_]+\.sql$/.test(name)).sort();
      const local = [];
      for (const version of names) {
        const sql = await readFile(resolve(dir, version), 'utf8');
        local.push({ version, checksum: createHash('sha256').update(sql).digest('hex') });
      }
      const status = compareMigrationStatus(local, result.rows);
      process.stdout.write(`MIGRATIONS ${status.applied}/${status.total} appliquées\n`);
      process.stdout.write(`PENDING ${status.pending.length}: ${status.pending.join(', ') || 'aucune'}\n`);
      process.stdout.write(`CHECKSUM_DRIFT ${status.drift.length}: ${status.drift.join(', ') || 'aucun'}\n`);
      process.stdout.write(`UNKNOWN_APPLIED ${status.unknownApplied.length}: ${status.unknownApplied.join(', ') || 'aucune'}\n`);
      process.stdout.write(status.healthy ? 'MIGRATION_STATUS_OK\n' : 'MIGRATION_STATUS_REVIEW_REQUIRED\n');
      if (!status.healthy) process.exitCode = 2;
    }
  } finally { client.release(); }
} finally { await pool.end(); }

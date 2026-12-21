import { evaluatePilotEnvironment } from '../src/deployment/pilot-preflight.js';
import { EXPECTED_MIGRATION_COUNT } from '../src/db/postgres-preflight.js';

const result = evaluatePilotEnvironment(process.env);
if (!result.ready) {
  process.stderr.write(`TROC_PILOT_PREFLIGHT_BLOCKED ${result.problems.join(' ')}\n`);
  process.exitCode = 1;
} else {
  try {
    const { Pool } = await import('pg');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, ssl: { rejectUnauthorized: true }, connectionTimeoutMillis: 5000 });
    try {
      const db = await pool.query('SELECT current_database() AS name, pg_is_in_recovery() AS recovery');
      const migrations = await pool.query('SELECT count(*)::int AS count FROM troc_schema_migrations');
      const issues = [];
      if (db.rows[0].recovery) issues.push('DATABASE_IS_STANDBY');
      if (migrations.rows[0].count !== EXPECTED_MIGRATION_COUNT) issues.push('MIGRATION_COUNT_MISMATCH');
      if (issues.length) {
        process.stderr.write(`TROC_PILOT_PREFLIGHT_BLOCKED ${issues.join(' ')}\n`);
        process.exitCode = 1;
      } else process.stdout.write(`TROC_PILOT_PREFLIGHT_READY migrations=${migrations.rows[0].count}\n`);
    } finally { await pool.end(); }
  } catch {
    process.stderr.write('TROC_PILOT_PREFLIGHT_BLOCKED DATABASE_CONNECTION_OR_SCHEMA_CHECK_FAILED\n');
    process.exitCode = 1;
  }
}

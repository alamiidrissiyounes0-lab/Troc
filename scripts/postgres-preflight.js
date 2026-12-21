import { validateDedicatedTestDatabaseUrl, evaluatePostgresPreflight } from '../src/db/postgres-preflight.js';

const target = validateDedicatedTestDatabaseUrl(process.env.TROC_TEST_DATABASE_URL);
if (!target.valid) {
  process.stderr.write(`${target.code} — aucune connexion ni modification effectuée.\n`);
  process.exit(2);
}

const { Pool } = await import('pg');
const pool = new Pool({
  connectionString: process.env.TROC_TEST_DATABASE_URL,
  max: 1,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined
});
try {
  const result = await pool.query(`
    SELECT current_database() AS "databaseName",
           current_user AS "databaseUser",
           current_setting('server_version') AS "serverVersion",
           pg_is_in_recovery() AS "inRecovery",
           has_database_privilege(current_user, current_database(), 'CONNECT') AS "canConnect",
           has_database_privilege(current_user, current_database(), 'TEMP') AS "canUseTemp",
           has_schema_privilege(current_user, 'public', 'CREATE') AS "canCreateInPublic"
  `);
  const probe = evaluatePostgresPreflight(result.rows[0], target.databaseName);
  process.stdout.write(`DATABASE ${result.rows[0].databaseName}\n`);
  process.stdout.write(`USER ${result.rows[0].databaseUser}\n`);
  process.stdout.write(`POSTGRES ${result.rows[0].serverVersion}\n`);
  process.stdout.write(`PREFLIGHT ${probe.ready ? 'READY' : 'BLOCKED'}\n`);
  for (const problem of probe.problems) process.stdout.write(`PROBLEM ${problem}\n`);
  process.stdout.write('READ_ONLY_PROBE true — aucune migration ni fixture créée.\n');
  if (!probe.ready) process.exitCode = 2;
} catch (error) {
  process.stderr.write(`POSTGRES_PREFLIGHT_FAILED ${error.code ?? error.name}\n`);
  process.exitCode = 1;
} finally {
  await pool.end();
}

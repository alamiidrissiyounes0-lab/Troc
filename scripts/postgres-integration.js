import { spawn } from 'node:child_process';
import { validateDedicatedTestDatabaseUrl } from '../src/db/postgres-preflight.js';
import { runNodeScript } from '../src/db/run-child-process.js';

const migrationUrl = process.env.TROC_TEST_DATABASE_URL;
const runtimeUrl = process.env.TROC_RUNTIME_TEST_DATABASE_URL || migrationUrl;
const target = validateDedicatedTestDatabaseUrl(migrationUrl);
const runtimeTarget = validateDedicatedTestDatabaseUrl(runtimeUrl);
if (!target.valid) {
  process.stderr.write(`${target.code} — aucune migration exécutée.\n`);
  process.exit(2);
}
if (!runtimeTarget.valid || runtimeTarget.databaseName !== target.databaseName) {
  process.stderr.write('TROC_RUNTIME_TEST_DATABASE_URL_INVALID_OR_DATABASE_MISMATCH — aucun test exécuté.\n');
  process.exit(2);
}

// Schema preflight/migrations use the owner credential. Live application tests
// use the least-privilege runtime credential when it is supplied.
const migrationEnv = { ...process.env, DATABASE_URL: migrationUrl, TROC_TEST_DATABASE_URL: migrationUrl };
const runtimeEnv = { ...process.env, TROC_TEST_DATABASE_URL: runtimeUrl };

async function runStage(label, args, env = migrationEnv) {
  try {
    const result = await runNodeScript(args, { spawnProcess: spawn, env });
    if (result.code === 0) return 0;
    if (result.code !== null) {
      process.stderr.write(`${label}_FAILED exit=${result.code}\n`);
      return result.code;
    }
    process.stderr.write(`${label}_INTERRUPTED signal=${result.signal ?? 'unknown'}\n`);
    return 1;
  } catch (error) {
    process.stderr.write(`${label}_SPAWN_FAILED ${error.code ?? error.name}\n`);
    return 1;
  }
}

const preflightCode = await runStage('POSTGRES_PREFLIGHT', ['scripts/postgres-preflight.js'], migrationEnv);
if (preflightCode !== 0) process.exit(preflightCode);

const migrationCode = await runStage('POSTGRES_MIGRATION', ['scripts/migrate.js'], migrationEnv);
if (migrationCode !== 0) process.exit(migrationCode);

const testCode = await runStage('POSTGRES_LIVE_TESTS', ['--test', 'tests/postgres-live.integration.test.mjs'], runtimeEnv);
if (testCode !== 0) process.exit(testCode);

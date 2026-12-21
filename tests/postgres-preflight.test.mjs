import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { evaluatePostgresPreflight, validateDedicatedTestDatabaseUrl } from '../src/db/postgres-preflight.js';

test('PostgreSQL test target requires a syntactically valid dedicated test database URL', () => {
  assert.deepEqual(validateDedicatedTestDatabaseUrl(undefined), { valid: false, code: 'TROC_TEST_DATABASE_URL_REQUIRED' });
  assert.equal(validateDedicatedTestDatabaseUrl('not a url').code, 'TROC_TEST_DATABASE_URL_INVALID');
  assert.equal(validateDedicatedTestDatabaseUrl('https://localhost/troc_test').code, 'TROC_TEST_DATABASE_URL_INVALID_PROTOCOL');
  assert.equal(validateDedicatedTestDatabaseUrl('postgresql://localhost/troc_test%ZZ').code, 'TROC_TEST_DATABASE_URL_INVALID');
  assert.equal(validateDedicatedTestDatabaseUrl('postgresql://localhost/troc').code, 'TROC_TEST_DATABASE_NAME_UNSAFE');
  assert.deepEqual(validateDedicatedTestDatabaseUrl('postgresql://tester:secret@localhost/troc_test'), { valid: true, databaseName: 'troc_test' });
});

test('PostgreSQL preflight blocks standby, mismatched database and insufficient privileges', () => {
  const result = evaluatePostgresPreflight({
    databaseName: 'troc_test', inRecovery: true, canConnect: true,
    canCreateInPublic: false, canUseTemp: true
  }, 'troc_test');
  assert.equal(result.ready, false);
  assert.deepEqual(result.problems, ['DATABASE_IS_STANDBY', 'PUBLIC_SCHEMA_CREATE_PRIVILEGE_MISSING']);
});

test('PostgreSQL preflight accepts a writable dedicated database with required privileges', () => {
  const result = evaluatePostgresPreflight({
    databaseName: 'troc_test', inRecovery: false, canConnect: true,
    canCreateInPublic: true, canUseTemp: true
  }, 'troc_test');
  assert.deepEqual(result, { ready: true, problems: [] });
});


test('PostgreSQL live runner performs the read-only preflight before migrations', async () => {
  const runner = await readFile(new URL('../scripts/postgres-integration.js', import.meta.url), 'utf8');
  const preflight = runner.indexOf("['scripts/postgres-preflight.js']");
  const migration = runner.indexOf("['scripts/migrate.js']");
  assert.ok(preflight >= 0 && migration > preflight);
  assert.match(runner, /runNodeScript/);
  assert.match(runner, /POSTGRES_LIVE_TESTS.*tests\/postgres-live\.integration\.test\.mjs/);
  assert.match(runner, /if \(preflightCode !== 0\) process\.exit/);
});

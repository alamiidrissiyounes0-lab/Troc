import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluatePilotEnvironment } from '../src/deployment/pilot-preflight.js';

const valid = { NODE_ENV: 'production', DATABASE_URL: 'postgresql://troc@db.example/troc_prod', PGSSL: 'true', TROC_PUBLIC_BASE_URL: 'https://troc.example' };

test('pilot preflight accepts production PostgreSQL over SSL and an HTTPS public origin', () => {
  assert.deepEqual(evaluatePilotEnvironment(valid), { ready: true, problems: [] });
});

test('pilot preflight rejects the ephemeral memory-mode deployment configuration', () => {
  const result = evaluatePilotEnvironment({ ...valid, DATABASE_URL: '', NODE_ENV: 'development' });
  assert.equal(result.ready, false);
  assert.ok(result.problems.includes('DATABASE_URL_REQUIRED'));
  assert.ok(result.problems.includes('NODE_ENV_MUST_BE_PRODUCTION'));
});

test('pilot preflight rejects non-PostgreSQL storage and insecure transport', () => {
  const result = evaluatePilotEnvironment({ ...valid, DATABASE_URL: 'mysql://db/troc', PGSSL: 'false', TROC_PUBLIC_BASE_URL: 'http://troc.example' });
  assert.deepEqual(result.problems, ['DATABASE_URL_MUST_BE_POSTGRESQL', 'PGSSL_REQUIRED', 'PUBLIC_BASE_URL_MUST_USE_HTTPS']);
});

test('pilot preflight rejects malformed URLs and URL credentials or query strings in public origin', () => {
  assert.ok(evaluatePilotEnvironment({ ...valid, DATABASE_URL: 'bad', TROC_PUBLIC_BASE_URL: 'https://user:secret@troc.example/?x=1' }).problems.includes('DATABASE_URL_INVALID'));
  assert.ok(evaluatePilotEnvironment({ ...valid, TROC_PUBLIC_BASE_URL: 'https://user:secret@troc.example/?x=1' }).problems.includes('PUBLIC_BASE_URL_MUST_BE_ORIGIN'));
});

import { EXPECTED_MIGRATION_COUNT } from '../src/db/postgres-preflight.js';

test('pilot migration requirement matches the shipped schema migration count', () => {
  assert.equal(EXPECTED_MIGRATION_COUNT, 33);
});

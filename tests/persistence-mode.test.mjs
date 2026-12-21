import test from 'node:test';
import assert from 'node:assert/strict';
import { resolvePersistenceMode } from '../src/deployment/persistence-mode.js';

test('development may use the explicitly ephemeral memory adapter', () => {
  assert.equal(resolvePersistenceMode({ NODE_ENV: 'development' }), 'memory-ephemeral');
});

test('a configured database selects PostgreSQL outside production', () => {
  assert.equal(resolvePersistenceMode({ NODE_ENV: 'test', DATABASE_URL: 'postgresql://localhost/troc_test' }), 'postgresql');
});

test('production refuses to start without DATABASE_URL', () => {
  assert.throws(() => resolvePersistenceMode({ NODE_ENV: 'production', PGSSL: 'true' }), { message: 'PRODUCTION_DATABASE_URL_REQUIRED' });
});

test('production refuses PostgreSQL without explicit TLS configuration', () => {
  assert.throws(() => resolvePersistenceMode({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://localhost/troc', PGSSL: 'false' }), { message: 'PRODUCTION_PGSSL_REQUIRED' });
});

test('production selects PostgreSQL only when database and TLS are configured', () => {
  assert.equal(resolvePersistenceMode({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://localhost/troc', PGSSL: 'true' }), 'postgresql');
});

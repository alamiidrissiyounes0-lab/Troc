import test from 'node:test';
import assert from 'node:assert/strict';
import { compareMigrationStatus } from '../src/db/migration-status.js';

test('migration status reports a fully aligned database', () => {
  const local = [{ version: '001_core.sql', checksum: 'a' }, { version: '002_next.sql', checksum: 'b' }];
  const result = compareMigrationStatus(local, local);
  assert.equal(result.healthy, true);
  assert.equal(result.applied, 2);
  assert.deepEqual(result.pending, []);
});

test('migration status distinguishes pending, checksum drift and unknown applied migrations', () => {
  const local = [{ version: '001_core.sql', checksum: 'new' }, { version: '002_next.sql', checksum: 'b' }];
  const applied = [{ version: '001_core.sql', checksum: 'old' }, { version: '099_legacy.sql', checksum: 'x' }];
  const result = compareMigrationStatus(local, applied);
  assert.equal(result.healthy, false);
  assert.deepEqual(result.pending, ['002_next.sql']);
  assert.deepEqual(result.drift, ['001_core.sql']);
  assert.deepEqual(result.unknownApplied, ['099_legacy.sql']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMigrationPlan } from '../src/db/migration-plan.js';

test('migration plan lists pending migrations without treating them as drift', () => {
  const plan = buildMigrationPlan([
    { version: '001_core.sql', checksum: 'a' },
    { version: '002_more.sql', checksum: 'b' }
  ], [{ version: '001_core.sql', checksum: 'a' }]);
  assert.deepEqual(plan, { safe: true, pending: ['002_more.sql'], drift: [], unknownApplied: [] });
});

test('migration plan blocks a checksum change to an already applied migration', () => {
  const plan = buildMigrationPlan([{ version: '001_core.sql', checksum: 'new' }], [{ version: '001_core.sql', checksum: 'old' }]);
  assert.deepEqual(plan, { safe: false, pending: [], drift: ['001_core.sql'], unknownApplied: [] });
});

test('migration plan blocks applied versions missing from the current release', () => {
  const plan = buildMigrationPlan([], [{ version: '099_removed.sql', checksum: 'old' }]);
  assert.deepEqual(plan, { safe: false, pending: [], drift: [], unknownApplied: ['099_removed.sql'] });
});

test('migration plan runner opens a read-only transaction and never invokes migrations', async () => {
  const { readFile } = await import('node:fs/promises');
  const script = await readFile(new URL('../scripts/migration-plan.js', import.meta.url), 'utf8');
  assert.match(script, /BEGIN READ ONLY/);
  assert.match(script, /ROLLBACK/);
  assert.doesNotMatch(script, /scripts\/migrate\.js/);
  assert.doesNotMatch(script, /INSERT INTO|UPDATE\s+|DELETE FROM|CREATE TABLE/i);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { stripMigrationTransactionWrappers } from '../src/db/strip-migration-wrappers.js';

const root = resolve(import.meta.dirname, '..');

test('migration files are sequentially named and checksummed reproducibly', async () => {
  const dir = resolve(root, 'database/migrations');
  const files = (await readdir(dir)).filter(n => n.endsWith('.sql')).sort();
  assert.ok(files.length >= 9);
  assert.deepEqual(files.map(f => f.slice(0, 3)), files.map((_, i) => String(i + 1).padStart(3, '0')));
  const hashes = [];
  for (const file of files) {
    const sql = await readFile(resolve(dir, file), 'utf8');
    assert.match(sql, /^\s*--/);
    assert.match(sql, /\bBEGIN\s*;/i);
    assert.match(sql, /\bCOMMIT\s*;/i);
    hashes.push(createHash('sha256').update(sql).digest('hex'));
  }
  assert.equal(new Set(hashes).size, hashes.length);
});

test('migration runner uses advisory lock and refuses changed applied migrations', async () => {
  const runner = await readFile(resolve(root, 'scripts/migrate.js'), 'utf8');
  assert.match(runner, /pg_advisory_lock/);
  assert.match(runner, /MIGRATION_CHECKSUM_MISMATCH/);
  assert.match(runner, /troc_schema_migrations/);
});

test('restore script requires an explicit destructive confirmation', async () => {
  const script = await readFile(resolve(root, 'scripts/restore.sh'), 'utf8');
  assert.match(script, /CONFIRM_RESTORE/);
  assert.match(script, /YES_REPLACE_DATABASE/);
  assert.match(script, /--exit-on-error/);
});

test('migration SQL and its tracking record are committed atomically', async () => {
  const runner = await readFile(resolve(root, 'scripts/migrate.js'), 'utf8');
  assert.match(runner, /await client\.query\('BEGIN'\)/);
  assert.match(runner, /await client\.query\('COMMIT'\)/);
  assert.match(runner, /await client\.query\('ROLLBACK'\)/);
  assert.ok(runner.indexOf("INSERT INTO troc_schema_migrations") < runner.indexOf("client.query('COMMIT')"));
});


test('migration runner strips transaction wrappers after leading comments for every migration', async () => {
  const dir = resolve(root, 'database/migrations');
  const files = (await readdir(dir)).filter(n => n.endsWith('.sql')).sort();
  for (const file of files) {
    const sql = await readFile(resolve(dir, file), 'utf8');
    const body = stripMigrationTransactionWrappers(sql);
    assert.doesNotMatch(body, /^\s*BEGIN\s*;/i, `${file}: BEGIN wrapper remains`);
    assert.doesNotMatch(body, /\bCOMMIT\s*;\s*$/i, `${file}: COMMIT wrapper remains`);
  }
});

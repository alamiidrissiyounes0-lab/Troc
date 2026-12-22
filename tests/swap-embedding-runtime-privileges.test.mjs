import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const migration = await readFile(new URL('../database/migrations/038_swap_embedding_runtime_privileges.sql', import.meta.url), 'utf8');
const roleSetup = await readFile(new URL('../database/operations/postgres-runtime-role.sql', import.meta.url), 'utf8');

test('SWAP embedding migration grants only application data access to the runtime group', () => {
  assert.match(migration, /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public\.swap_listing_embeddings TO troc_app/);
  assert.doesNotMatch(migration, /GRANT .*troc_schema_migrations/i);
});

test('fresh runtime-role setup includes the SWAP embedding table', () => {
  assert.match(roleSetup, /GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE[\s\S]*?swap_listing_embeddings[\s\S]*?TO troc_app/);
  assert.match(roleSetup, /REVOKE ALL ON TABLE public\.troc_schema_migrations FROM troc_app/);
});

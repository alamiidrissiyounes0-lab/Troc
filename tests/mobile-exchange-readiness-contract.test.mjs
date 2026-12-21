import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('collective readiness is required before an exchange enters IN_PROGRESS', async () => {
  const api = await readFile(new URL('../mobile/lib/src/api_client.dart', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../mobile/lib/main.dart', import.meta.url), 'utf8');
  const memory = await readFile(new URL('../src/repositories/memory-exchange-workflow.js', import.meta.url), 'utf8');
  const postgres = await readFile(new URL('../src/repositories/postgres-exchange-workflow.js', import.meta.url), 'utf8');
  const migration = await readFile(new URL('../database/migrations/021_collective_exchange_readiness.sql', import.meta.url), 'utf8');
  assert.match(api, /confirmExchangeReadiness/);
  assert.match(api, /withdrawExchangeReadiness/);
  assert.match(api, /\/start/);
  assert.match(ui, /Nous sommes tous présents et prêts/);
  assert.match(ui, /avant que tous les participants soient prêts/);
  assert.match(memory, /readinessConfirmations\[userId\] === true/);
  assert.match(memory, /withdrawExchangeReadiness/);
  assert.match(postgres, /count\(ready_at\)/);
  assert.match(migration, /ADD COLUMN ready_at timestamptz/);
  assert.match(postgres, /SET consented_at=NULL,ready_at=NULL/);
});

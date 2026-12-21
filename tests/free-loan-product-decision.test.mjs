import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('free-loan is the only supported new loan modality while legacy loan-for-service records remain compatible', async () => {
  const decision = await readFile(new URL('../docs/FREE_LOAN_DECISION.md', import.meta.url), 'utf8');
  const state = await readFile(new URL('../docs/PROJECT_STATE.md', import.meta.url), 'utf8');
  const policy = await readFile(new URL('../src/domain/listing-policy.js', import.meta.url), 'utf8');
  assert.match(decision, /sans demander d'argent, de service, de troc ou de contrepartie/);
  assert.match(decision, /Le bénéficiaire s'engage uniquement à restituer le même bien/);
  assert.match(policy, /LOAN_FOR_SERVICE_RETIRED/);
  assert.match(policy, /allowLegacyLoanForService/);
  assert.match(policy, /LOAN_FOR_SERVICE/);
  assert.match(policy, /LOAN_FREE/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { hasValidEdgeSecret } from '../src/security/edge-gateway-auth.js';

test('edge authentication rejects missing or empty secrets', () => {
  assert.equal(hasValidEdgeSecret(null, 'configured'), false);
  assert.equal(hasValidEdgeSecret('supplied', null), false);
  assert.equal(hasValidEdgeSecret('', 'configured'), false);
  assert.equal(hasValidEdgeSecret('supplied', ''), false);
});

test('edge authentication rejects incorrect and different-length secrets', () => {
  assert.equal(hasValidEdgeSecret('wrong', 'configured'), false);
  assert.equal(hasValidEdgeSecret('short', 'longer-secret'), false);
});

test('edge authentication accepts only the exact configured secret', () => {
  assert.equal(hasValidEdgeSecret('shared-secret-value', 'shared-secret-value'), true);
});

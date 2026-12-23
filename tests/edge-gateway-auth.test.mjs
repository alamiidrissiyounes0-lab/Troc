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


test('edge gateway requires the shared secret and a valid Cloudflare client IP', async () => {
  const { validateEdgeGatewayRequest } = await import('../src/security/edge-gateway-auth.js');
  const makeRequest = (secret, ip) => new Request('https://api.example/api/health', {
    headers: {
      ...(secret === null ? {} : { 'x-troc-edge-secret': secret }),
      ...(ip === null ? {} : { 'x-troc-client-ip': ip })
    }
  });

  assert.deepEqual(validateEdgeGatewayRequest(makeRequest(null, '203.0.113.1'), 'shared'), {
    ok: false, status: 403, error: 'EDGE_GATEWAY_REQUIRED'
  });
  assert.deepEqual(validateEdgeGatewayRequest(makeRequest('shared', 'spoofed'), 'shared'), {
    ok: false, status: 400, error: 'TRUSTED_CLIENT_IP_REQUIRED'
  });
  assert.deepEqual(validateEdgeGatewayRequest(makeRequest('shared', '203.0.113.1'), 'shared'), {
    ok: true, clientIp: '203.0.113.1'
  });
});

import { timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

export function hasValidEdgeSecret(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string' || !received || !expected) return false;
  const supplied = Buffer.from(received);
  const configured = Buffer.from(expected);
  return supplied.length === configured.length && timingSafeEqual(supplied, configured);
}


export function validateEdgeGatewayRequest(request, expectedSecret) {
  if (!request || typeof request.headers?.get !== 'function') {
    return { ok: false, status: 400, error: 'INVALID_REQUEST' };
  }
  if (!hasValidEdgeSecret(request.headers.get('x-troc-edge-secret'), expectedSecret)) {
    return { ok: false, status: 403, error: 'EDGE_GATEWAY_REQUIRED' };
  }
  const clientIp = request.headers.get('x-troc-client-ip');
  if (!clientIp || !isIP(clientIp)) {
    return { ok: false, status: 400, error: 'TRUSTED_CLIENT_IP_REQUIRED' };
  }
  return { ok: true, clientIp };
}

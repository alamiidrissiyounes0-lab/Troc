import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import { isIP } from 'node:net';

const HOP_BY_HOP_HEADERS = new Set([
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization',
  'te', 'trailer', 'transfer-encoding', 'upgrade'
]);

function requestHeaders(headers) {
  return Object.fromEntries(headers.entries());
}

/**
 * Adapts the existing Node-style TROC HTTP handler to the Web Fetch contract
 * required by Neon Functions. Request bodies and response streams stay streamed.
 */
export function createFetchHandler(nodeHandler, { trustedClientIp = false } = {}) {
  if (typeof nodeHandler !== 'function') throw new TypeError('NODE_HTTP_HANDLER_REQUIRED');

  return async function fetchHandler(request) {
    if (!(request instanceof Request)) throw new TypeError('WEB_REQUEST_REQUIRED');

    const incoming = request.body
      ? Readable.fromWeb(request.body)
      : Readable.from([]);
    incoming.method = request.method;
    const parsedUrl = new URL(request.url);
    incoming.url = parsedUrl.pathname + parsedUrl.search;
    incoming.headers = requestHeaders(request.headers);
    // Only enable this option after the deployment entrypoint has authenticated
    // its trusted edge gateway. Never trust generic forwarding headers by default.
    const edgeClientIp = trustedClientIp ? request.headers.get('x-troc-client-ip') : null;
    incoming.socket = { remoteAddress: edgeClientIp && isIP(edgeClientIp) ? edgeClientIp : 'unknown' };

    const outgoing = new EventEmitter();
    let status = 200;
    let headers = {};
    let headersSent = false;
    let ended = false;
    let destroyed = false;
    let controller;

    const body = new ReadableStream({
      start(streamController) {
        controller = streamController;
      },
      cancel() {
        destroyed = true;
        outgoing.destroyed = true;
        outgoing.emit('close');
        incoming.emit('aborted');
      }
    });

    outgoing.writeHead = (nextStatus, nextHeaders = {}) => {
      if (headersSent) throw new Error('RESPONSE_HEADERS_ALREADY_SENT');
      status = nextStatus;
      headers = { ...nextHeaders };
      headersSent = true;
      outgoing.headersSent = true;
      return outgoing;
    };
    outgoing.write = chunk => {
      if (ended || destroyed) return false;
      if (!headersSent) outgoing.writeHead(200);
      const bytes = typeof chunk === 'string'
        ? new TextEncoder().encode(chunk)
        : new Uint8Array(chunk);
      try {
        controller.enqueue(bytes);
        return true;
      } catch {
        destroyed = true;
        outgoing.destroyed = true;
        return false;
      }
    };
    outgoing.end = chunk => {
      if (ended || destroyed) return outgoing;
      if (chunk !== undefined && chunk !== null) outgoing.write(chunk);
      ended = true;
      outgoing.writableEnded = true;
      if (!headersSent) outgoing.writeHead(200);
      try { controller.close(); } catch { /* stream already cancelled */ }
      outgoing.emit('finish');
      outgoing.emit('close');
      return outgoing;
    };
    outgoing.destroy = () => {
      if (destroyed) return outgoing;
      destroyed = true;
      outgoing.destroyed = true;
      try { controller.error(new Error('RESPONSE_DESTROYED')); } catch { /* already closed */ }
      outgoing.emit('close');
      return outgoing;
    };
    outgoing.destroyed = false;
    outgoing.writableEnded = false;
    outgoing.headersSent = false;

    const onAbort = () => {
      incoming.emit('aborted');
      outgoing.destroy();
    };
    request.signal.addEventListener('abort', onAbort, { once: true });
    if (request.signal.aborted) onAbort();

    try {
      await nodeHandler(incoming, outgoing);
      if (!headersSent) {
        outgoing.writeHead(204);
        outgoing.end();
      }
    } catch {
      if (!headersSent && !ended && !destroyed) {
        outgoing.writeHead(500, { 'content-type': 'application/json; charset=utf-8' });
        outgoing.end(JSON.stringify({ error: 'INTERNAL_ERROR' }));
      } else if (!ended && !destroyed) {
        outgoing.destroy();
      }
    } finally {
      if (ended || destroyed) request.signal.removeEventListener('abort', onAbort);
    }

    const responseHeaders = new Headers();
    for (const [name, value] of Object.entries(headers)) {
      if (value !== undefined && value !== null && !HOP_BY_HOP_HEADERS.has(name.toLowerCase())) {
        responseHeaders.set(name, Array.isArray(value) ? value.join(', ') : String(value));
      }
    }
    const bodylessStatus = status === 204 || status === 205 || status === 304;
    return new Response(bodylessStatus ? null : body, { status, headers: responseHeaders });
  };
}

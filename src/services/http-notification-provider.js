// Generic HTTPS push gateway adapter. A provider-specific gateway can be placed behind this contract.
export function createHttpNotificationProvider({ endpoint, bearerToken, fetchImpl = globalThis.fetch, timeoutMs = 8_000 }) {
  let url;
  try { url = new URL(endpoint); } catch { throw new Error('INVALID_NOTIFICATION_ENDPOINT'); }
  if (url.protocol !== 'https:') throw new Error('NOTIFICATION_ENDPOINT_MUST_USE_HTTPS');
  if (typeof fetchImpl !== 'function') throw new Error('FETCH_UNAVAILABLE');
  return {
    async deliver(notification) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), Math.max(1_000, Math.min(30_000, timeoutMs)));
      try {
        const response = await fetchImpl(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            ...(bearerToken ? { authorization: `Bearer ${bearerToken}` } : {}),
            'idempotency-key': String(notification.id)
          },
          body: JSON.stringify({ eventId: notification.id, userId: notification.userId, eventType: notification.eventType, payload: notification.payload }),
          signal: controller.signal
        });
        if (!response.ok) {
          const error = new Error('NOTIFICATION_GATEWAY_REJECTED');
          error.code = response.status >= 500 ? 'GATEWAY_UNAVAILABLE' : 'GATEWAY_REJECTED';
          throw error;
        }
      } catch (error) {
        if (error?.name === 'AbortError') { const timeoutError = new Error('NOTIFICATION_GATEWAY_TIMEOUT'); timeoutError.code = 'GATEWAY_TIMEOUT'; throw timeoutError; }
        throw error;
      } finally { clearTimeout(timeout); }
    }
  };
}

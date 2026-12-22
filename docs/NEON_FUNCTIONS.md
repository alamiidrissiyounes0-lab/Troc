# TROC API on Neon Functions

## Purpose

The TROC API can be hosted on a native Neon Functions HTTPS endpoint. No custom domain is required. Neon issues and manages the TLS certificate for the native invocation URL.

The function slug is permanent once first deployed. The intended slug is `api`; do not create it until the test deployment is approved and the production target is ready.

## Runtime adapter

- `src/neon-function.js` composes the existing PostgreSQL repositories, authentication service, private Neon Object Storage adapter and optional semantic matching provider.
- `src/deployment/fetch-adapter.js` bridges the existing Node `req/res` HTTP handler to the Web `Request/Response` contract used by Neon Functions.
- Request bodies and SSE response bodies remain streamed.
- Neon SSE uses bounded PostgreSQL cursor polling (`TROC_SSE_POLL_INTERVAL_MS`, default 1200 ms), not a pinned `LISTEN` connection. The cursor is initialized before streaming, messages are delivered in ascending ID order, and cancellation clears the next poll.
- The classic Node server retains its existing PostgreSQL `LISTEN/NOTIFY` implementation; the polling adapter is applied only by the Neon Function entrypoint.
- The function does not start the classic server, maintenance worker or notification-delivery worker. Those background responsibilities must be scheduled or moved to durable triggers before production launch.

## Branch and deployment safeguards

1. Deploy and test only on the dedicated Neon test branch first.
2. Confirm the branch has all required migrations and a private `troc-photos` bucket.
3. Confirm Neon injects `DATABASE_URL` and the S3-compatible Object Storage credentials.
4. Verify login, authenticated API calls, private photo upload/download/delete, SSE messaging under burst load, message ordering, and cancellation/cleanup.
5. Verify the app can reach the test URL through its build-time `TROC_API_URL` setting.
6. Do not deploy to the production branch until its database exists, all migrations are applied, storage is configured, and the owner explicitly approves production deployment.

## Security notes

The function URL is public. The existing application authentication and participant authorization remain mandatory; the URL itself is not a secret. Never place database or Object Storage credentials in the Android app.

The current login limiter is process-local. It is not a durable cross-instance rate limiter and must be replaced with a shared atomic limiter before a public production launch.

## Android configuration

The app already reads `TROC_API_URL` at build time. Once a test or production function has actually reached deployment state `completed`, its exact invocation URL can be supplied to the build pipeline with `--dart-define=TROC_API_URL=...`. Users must never type or manually configure the URL.

Do not add a guessed or temporary endpoint to the APK or release manifest. Document each confirmed endpoint in the deployment record only after Neon returns it.

# TROC API on Neon Functions

## Current verified deployment — 2026-12-24

The test API is deployed on the dedicated Neon test branch:

- Neon project: `Troc- test` (`late-scene-61906762`), region `aws-us-east-2`.
- Test branch: `troc-schema-test` (`br-shy-pond-bna6c87u`).
- Function slug: `api`.
- Active deployment: `6`, status `completed`, Node.js 24 runtime.
- Test invocation URL: `https://br-shy-pond-bna6c87u-api.compute.c-10.us-east-2.aws.neon.tech/`.
- Function secret name `TROC_EDGE_SHARED_SECRET` is configured. The value must remain secret and is not recorded here.
- Migration `039_shared_auth_rate_limit.sql` is applied and recorded in `troc_schema_migrations` with checksum `82dcf8990975b5fe9b921ad663809d4433ee45d8a30483a1a3077be5a5bc61c2`.
- Private Object Storage buckets `troc-photos` and `troc-transfer` are present.
- Trigger `troc-maintenance` is enabled at `/internal/scheduled-tasks` with cron `* * * * *` UTC and has a next scheduled run.

The separate `production` branch currently has no Function, trigger, Object Storage bucket, migration ledger, or `auth_rate_limit_buckets` table. Do not deploy or migrate production without a separate explicit approval.

The Worker deployment and end-to-end API path are not yet verified. The native Function URL is a test origin, not the official Android API URL. Do not build a connected APK against it directly.

## Purpose

The TROC API is hosted by a native Neon Functions HTTPS endpoint. Neon manages TLS for the invocation URL. A Cloudflare Worker is the intended public Android API gateway; the native Function origin must reject ordinary API traffic that bypasses the Worker.

## Runtime adapter

- `src/neon-function.js` composes the existing PostgreSQL repositories, authentication service, private Neon Object Storage adapter and optional semantic matching provider.
- `src/deployment/fetch-adapter.js` bridges the existing Node `req/res` HTTP handler to the Web `Request/Response` contract used by Neon Functions.
- Request bodies and SSE response bodies remain streamed.
- Neon SSE uses bounded PostgreSQL cursor polling (`TROC_SSE_POLL_INTERVAL_MS`, default 1200 ms), not a pinned `LISTEN` connection. The cursor is initialized before streaming, messages are delivered in ascending ID order, and cancellation clears the next poll.
- The classic Node server retains its existing PostgreSQL `LISTEN/NOTIFY` implementation; the polling adapter is applied only by the Neon Function entrypoint.
- The function does not start the classic server or process-local maintenance workers. Durable maintenance runs through the native Neon Function Trigger; the notification worker is invoked by that trigger when a delivery gateway is configured.

## Test branch safeguards

1. Keep all integration testing on `troc-schema-test`.
2. Confirm the branch has the required migrations and private `troc-photos` bucket; both were verified on 2026-12-24.
3. Confirm Neon injects `DATABASE_URL` and the S3-compatible Object Storage credentials before photo-flow tests.
4. Verify login, authenticated API calls, private photo upload/download/delete, SSE messaging under burst load, message ordering, and cancellation/cleanup.
5. Verify the Android app can reach the API only through the deployed Worker using build-time `TROC_API_URL`.
6. Keep production isolated until its database, migrations, storage, edge gateway, monitoring, and signing are ready and the owner explicitly approves production rollout.

## Security notes

The native Function URL is publicly reachable. The application rejects ordinary API calls unless the trusted edge secret and a valid edge-provided client IP are present. This protects application routes from direct use but does not prevent an unauthenticated request from consuming some Function invocation capacity before rejection. Edge WAF/DDoS controls belong on the production Cloudflare custom domain.

Never place database, Object Storage, or edge shared-secret credentials in the Android app.

## Shared security and scheduled operations

- Authentication throttling uses PostgreSQL atomic reservations across Function instances.
- Migration `039_shared_auth_rate_limit.sql` is already applied on the test branch; do not rerun or duplicate it.
- Neon Functions do not start the classic process-local workers. The endpoint `POST /internal/scheduled-tasks` accepts verified Neon schedule-trigger deliveries through `parseTriggerDelivery`; it does not use a manually managed bearer secret.
- The test branch already has the native Neon schedule trigger `troc-maintenance`, function slug `api`, function path `/internal/scheduled-tasks`, cron `* * * * *` UTC, enabled.
- Each invocation runs bounded exchange expiry and, when `NOTIFICATION_DELIVERY_URL` is configured, the leased notification outbox worker, plus cleanup of expired authentication limiter buckets.
- Outbox claims use PostgreSQL leases and `FOR UPDATE SKIP LOCKED`; overlapping invocations are safe and abandoned leases can be reclaimed. Delivery is at-least-once, so the downstream gateway must honor the `Idempotency-Key` header.
- Continue to inspect Function logs and confirm repeated calls, overlap, retries, and expiry on the test branch before any production decision.

## Android configuration

The app reads `TROC_API_URL` at build time. Once the Worker is deployed and end-to-end verified, supply its exact HTTPS URL to the build pipeline with `--dart-define=TROC_API_URL=...`. Users must never type or manually configure the URL.

Do not add a guessed, temporary, or direct Neon origin URL to a connected APK or release manifest. Document each confirmed public endpoint only after its deployment and smoke test are complete.

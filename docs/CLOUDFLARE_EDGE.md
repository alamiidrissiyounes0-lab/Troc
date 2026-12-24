# TROC Cloudflare edge gateway

## Verified deployment state — 2026-12-24

The Neon test backend is deployed and ready for an edge-gateway smoke test:

- Neon project: `Troc- test` (`late-scene-61906762`), region `aws-us-east-2`.
- Test branch: `troc-schema-test` (`br-shy-pond-bna6c87u`).
- Function: `api`, active deployment `6`, status `completed`.
- Test invocation URL: `https://br-shy-pond-bna6c87u-api.compute.c-10.us-east-2.aws.neon.tech/`.
- Function secret name `TROC_EDGE_SHARED_SECRET` is configured; its value is never stored in Git or documentation.
- Migration `039_shared_auth_rate_limit.sql` is recorded as applied on the test branch, with checksum `82dcf8990975b5fe9b921ad663809d4433ee45d8a30483a1a3077be5a5bc61c2`.
- Private buckets `troc-photos` and `troc-transfer` exist on the test branch.
- Trigger `troc-maintenance` is enabled for `api` at `/internal/scheduled-tasks`, every minute.

The production branch `production` currently has no Neon Function, trigger, Object Storage bucket, migration ledger, or `auth_rate_limit_buckets` table. No production deployment or migration is authorized by this record.

The Worker source is in `edge/cloudflare-worker/`. Its live deployment has not yet been verified. Do not publish an Android API URL or describe the edge gateway as live until a successful Worker deployment and end-to-end test are recorded.

## Decision and production boundary

For the test only, the Worker may use its `workers.dev` HTTPS address. This is a test transport endpoint, not a production security perimeter.

For production, use a Cloudflare Worker Custom Domain on a domain controlled by the project owner. Apply Cloudflare WAF/DDoS controls to that hostname, and disable `workers.dev` and Preview URLs (`workers_dev = false`, `preview_urls = false`) before production rollout. Do not claim hostname-scoped WAF rules protect `workers.dev` or preview endpoints.

## Trust boundary

- Android and browsers call only the Worker URL.
- The Worker discards caller-supplied `x-troc-edge-secret` and `x-troc-client-ip` headers, then injects its own origin secret and Cloudflare-observed client IP.
- The Neon Function rejects every ordinary API request unless the shared origin secret matches and the client IP is valid. It removes the secret before passing the request to the application.
- The native Neon Function URL remains publicly reachable at the network layer. The application rejects direct ordinary API requests without the origin secret; this does not prevent requests from occupying Function capacity before rejection.
- Keep the secret only in Cloudflare Worker secrets and Neon Function environment secrets; never put it in Android, GitHub source, logs, or documentation.
- The scheduled maintenance route remains separate and requires Neon-signed trigger delivery.

## Authentication throttling

The PostgreSQL limiter receives the trusted source IP from the edge gateway. Its key remains a hash of normalized account identity plus source IP. The database reservation is atomic across Neon Function instances.

The Worker is a transport and trust boundary, not a replacement for edge filtering. Add Cloudflare WAF/DDoS controls at the production custom domain. Do not treat the Workers Rate Limiting binding as a strict global counter because it is approximate and location-scoped.

## Test configuration

Worker secrets:
- `NEON_ORIGIN_URL`: the exact test Function invocation URL above.
- `TROC_ORIGIN_SECRET`: the same long random value as the test Function's `TROC_EDGE_SHARED_SECRET`.

Neon test Function secret:
- `TROC_EDGE_SHARED_SECRET`.

Never reuse the test secret in production. Configure secrets only through the secret managers; do not paste them into GitHub source or chat.

## Validation gates

1. Deploy the Worker only to the test environment.
2. Confirm direct calls to the native Neon URL fail with 403; calls through the Worker reach health and authenticated routes.
3. Confirm caller-supplied `x-troc-edge-secret` and `x-troc-client-ip` are overwritten.
4. Confirm login attempts from two distinct client IPs use distinct PostgreSQL limiter buckets; repeated attempts from one source are bounded.
5. Verify path, query, request body, response status, and streaming behavior through the Worker.
6. Build a new Android test APK with the exact verified Worker URL using build-time `TROC_API_URL`; users must never type or manually configure the URL.
7. Before production: use a project-owned custom domain, disable `workers.dev` and Preview URLs, apply WAF/DDoS controls, configure separate production secrets, and obtain explicit owner approval.

The test backend deployment does not imply that the Worker or production API is live.

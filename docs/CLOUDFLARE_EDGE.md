# TROC Cloudflare edge gateway

## Decision

Use a Cloudflare Worker on its permanent `workers.dev` HTTPS hostname as the public Android API address. The Worker proxies requests to the Neon Function URL stored as a Worker secret. No custom domain is required.

## Trust boundary

- Android and browsers call only the Worker URL.
- The Worker discards caller-supplied `x-troc-edge-secret` and `x-troc-client-ip` headers, then injects its own origin secret and Cloudflare-observed client IP.
- The Neon Function rejects every ordinary API request unless the shared origin secret matches. It removes that secret before passing the request to the application.
- The Neon Function URL is therefore not a usable public bypass. Keep the secret only in Cloudflare Worker secrets and Neon Function environment secrets; never put it in Android, GitHub source, logs, or documentation.
- The scheduled maintenance route remains separate and continues to require Neon-signed trigger delivery.

## Authentication throttling

The PostgreSQL limiter receives the trusted source IP from the edge gateway. Its key remains a hash of normalized account identity plus source IP. A remote attacker can no longer force all clients into the same `unknown` bucket. Failed attempts from one source do not lock the account for every other source.

The database reservation remains atomic across Neon Function instances. The Worker is a transport and trust boundary, not a replacement for the database limiter. Add Cloudflare WAF/DDoS controls at the account edge as an additional layer; do not treat the Workers Rate Limiting binding as a strict global counter because it is approximate and location-scoped.

## Configuration (not yet deployed)

Worker secrets:
- `NEON_ORIGIN_URL`: exact Neon test Function invocation URL.
- `TROC_ORIGIN_SECRET`: long random secret shared with the test Neon Function environment.

Neon test Function secret:
- `TROC_EDGE_SHARED_SECRET`: exactly the same random value.

Do not set these values until the owner approves test deployment. Never reuse the test secret in production.

## Validation gates

1. Unit-test Worker header replacement, URL/path/query forwarding, missing-IP rejection, and scheduled-route denial.
2. Unit-test Neon origin-secret rejection, secret removal, and trusted-IP propagation.
3. Deploy only to the Neon test branch after required migrations/storage are ready and deployment is explicitly approved.
4. Confirm direct calls to the Neon URL fail with 403; calls through the Worker reach health and authenticated routes.
5. Confirm login attempts from two distinct client IPs use distinct PostgreSQL limiter buckets; repeated attempts from one source are bounded.
6. Build a new Android APK with the exact deployed `workers.dev` URL using build-time `TROC_API_URL`. No manual URL entry.

No Worker, Neon Function, migration, or billing resource is created by this source change.


## URL routing note

The Worker preserves any path prefix configured in `NEON_ORIGIN_URL` before appending the incoming API path. Configure the exact Neon Function invocation URL, not only its hostname.

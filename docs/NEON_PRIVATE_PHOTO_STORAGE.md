# Private photo storage on Neon Object Storage

TROC can use Neon Object Storage through its S3-compatible HTTPS endpoint. The bucket must be private.

## Runtime configuration

Set these environment variables on the API host (never in the Android app or Git repository):

- `PHOTO_STORAGE_DRIVER=neon-s3`
Neon provides branch-specific AWS-standard variables; the adapter reads these first:

- `AWS_ENDPOINT_URL_S3`: branch-specific S3 endpoint
- `AWS_REGION`: region returned by Neon
- `AWS_ACCESS_KEY_ID`: access key identifier
- `AWS_SECRET_ACCESS_KEY`: secret access key

The bucket defaults to `troc-photos` and can be overridden with `NEON_STORAGE_BUCKET` or `TROC_PHOTO_BUCKET`. The older explicit aliases remain supported: `NEON_STORAGE_ENDPOINT`, `NEON_STORAGE_REGION`, `NEON_STORAGE_ACCESS_KEY_ID`, and `NEON_STORAGE_SECRET_ACCESS_KEY`.

Issue a scoped credential on the intended branch with only `storage:read` and `storage:write` scopes. Keep its secret in the hosting provider's secret manager. Do not use a test-branch credential in production.

## Safety properties

- The adapter accepts JPEG, PNG, and WebP only after checking their file signatures.
- Object names are generated UUIDs; client-supplied object keys are never accepted.
- GET and DELETE accept only the generated UUID filename format.
- Objects remain private; the API's existing authentication and listing ownership checks remain in front of photo operations.
- Production PostgreSQL mode refuses the local filesystem photo driver. Use Neon object storage for durable production photos.
- Do not enable the Neon driver until a private bucket and scoped credential exist on the same branch as the production database.

## Rollout

1. Configure a private bucket and a scoped credential on a non-production branch.
2. Add the environment variables to a staging API deployment.
3. Run upload, read, delete, invalid-signature, and unauthorized-owner tests.
4. Only after staging passes, provision a separate private production bucket and credential.
5. Deploy the API with `PHOTO_STORAGE_DRIVER=neon-s3`; do not expose storage credentials to Android clients.

## Operational rule

If Neon Object Storage returns an error, treat it as an infrastructure failure: do not silently fall back to local disk, do not make the object public, and alert the operator. Keep the database photo record and object lifecycle reconciled through the existing application workflow.

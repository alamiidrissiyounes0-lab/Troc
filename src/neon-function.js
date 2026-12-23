import { createHandler } from './http/app.js';
import { createAuthService } from './security/auth-service.js';
import { createNeonObjectPhotoStorage } from './services/neon-object-photo-storage.js';
import { createHttpEmbeddingProvider } from './services/semantic-matching-provider.js';
import { createFetchHandler } from './deployment/fetch-adapter.js';
import { createPostgresLoginRateLimiter } from './security/postgres-login-rate-limiter.js';
import { createNotificationDeliveryWorker } from './services/notification-delivery-worker.js';
import { createHttpNotificationProvider } from './services/http-notification-provider.js';
import { createScheduledTasksHandler } from './deployment/scheduled-tasks.js';
import { createPostgresPollingMessageSubscription } from './deployment/postgres-polling-subscription.js';
import { attachDatabasePool } from '@neon/functions';
import { timingSafeEqual } from 'node:crypto';

if (!process.env.DATABASE_URL) throw new Error('NEON_FUNCTION_DATABASE_URL_REQUIRED');

const { Pool } = await import('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000
});
// Let the Neon runtime release idle pooled connections before suspending an isolate.
attachDatabasePool(pool);
pool.on('error', () => {
  // A serverless isolate may be resumed after the database has closed an idle
  // connection. The next pool query obtains a fresh connection.
});

const [
  coreModule,
  authModule,
  listingModule,
  exchangeModule,
  maintenanceModule,
  communityModule,
  messagingModule,
  inboxModule,
  loanModule,
  donationModule,
  freeLoanModule,
  swapFeedbackModule
] = await Promise.all([
  import('./repositories/postgres-repository.js'),
  import('./repositories/postgres-auth-repository.js'),
  import('./repositories/postgres-listing-repository.js'),
  import('./repositories/postgres-exchange-workflow.js'),
  import('./repositories/postgres-exchange-maintenance.js'),
  import('./repositories/postgres-community-repository.js'),
  import('./repositories/postgres-exchange-messaging.js'),
  import('./repositories/postgres-notification-inbox.js'),
  import('./repositories/postgres-loan-workflow.js'),
  import('./repositories/postgres-donation-workflow.js'),
  import('./repositories/postgres-free-loan-workflow.js'),
  import('./repositories/postgres-swap-feedback.js')
]);

const repository = {
  ...coreModule.createPostgresRepository(pool),
  ...authModule.createPostgresAuthRepository(pool),
  ...listingModule.createPostgresListingRepository(pool),
  ...exchangeModule.createPostgresExchangeWorkflow(pool),
  ...maintenanceModule.createPostgresExchangeMaintenance(pool),
  ...communityModule.createPostgresCommunityRepository(pool),
  ...messagingModule.createPostgresExchangeMessaging(pool),
  ...inboxModule.createPostgresNotificationInbox(pool),
  ...loanModule.createPostgresLoanWorkflow(pool),
  ...donationModule.createPostgresDonationWorkflow(pool),
  ...freeLoanModule.createPostgresFreeLoanWorkflow(pool),
  ...swapFeedbackModule.createPostgresSwapFeedbackRepository(pool),
  persistenceMode: 'postgresql',
  healthCheck: async () => { await pool.query('SELECT 1'); }
};

const photoStorageDriver = process.env.PHOTO_STORAGE_DRIVER ?? 'neon-s3';
if (photoStorageDriver !== 'neon-s3') {
  throw new Error('NEON_FUNCTION_REQUIRES_PRIVATE_OBJECT_STORAGE');
}
const photoStorage = createNeonObjectPhotoStorage({
  endpoint: process.env.AWS_ENDPOINT_URL_S3 ?? process.env.NEON_STORAGE_ENDPOINT,
  region: process.env.AWS_REGION ?? process.env.NEON_STORAGE_REGION,
  bucket: process.env.NEON_STORAGE_BUCKET ?? process.env.TROC_PHOTO_BUCKET ?? 'troc-photos',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? process.env.NEON_STORAGE_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? process.env.NEON_STORAGE_SECRET_ACCESS_KEY
});

// Neon Functions cannot safely hold a dedicated PostgreSQL LISTEN connection
// for every open SSE stream. Replace only this deployment's subscription with
// bounded cursor polling; the traditional Node server keeps LISTEN/NOTIFY.
repository.subscribeExchangeMessages = createPostgresPollingMessageSubscription({
  pool,
  intervalMs: Number.parseInt(process.env.TROC_SSE_POLL_INTERVAL_MS ?? '1200', 10)
});

const authService = createAuthService({
  repository,
  loginLimiter: createPostgresLoginRateLimiter({ pool, maxAttempts: 8 }),
  passwordChangeLimiter: createPostgresLoginRateLimiter({ pool, maxAttempts: 5 }),
  passwordChangeAccountLimiter: createPostgresLoginRateLimiter({ pool, maxAttempts: 10 })
});
const semanticEmbedder = createHttpEmbeddingProvider({
  endpoint: process.env.TROC_EMBEDDINGS_URL,
  apiKey: process.env.TROC_EMBEDDINGS_API_KEY,
  model: process.env.TROC_EMBEDDINGS_MODEL ?? 'text-embedding-3-small'
});
const nodeHandler = createHandler({ repository, authService, photoStorage, semanticEmbedder });
const fetchApi = createFetchHandler(nodeHandler);

const notificationProvider = process.env.NOTIFICATION_DELIVERY_URL
  ? createHttpNotificationProvider({ endpoint: process.env.NOTIFICATION_DELIVERY_URL, bearerToken: process.env.NOTIFICATION_DELIVERY_TOKEN })
  : null;
const notificationWorker = notificationProvider
  ? createNotificationDeliveryWorker({ repository, provider: notificationProvider, batchSize: 25, leaseSeconds: 300 })
  : null;
const scheduledTasks = createScheduledTasksHandler({
      repository,
      notificationWorker,
      cleanupRateLimits: async () => {
        const result = await pool.query('DELETE FROM auth_rate_limit_buckets WHERE reset_at < now() - interval \'1 day\'');
        return result.rowCount ?? 0;
      }
    });

function matchesSecret(received, expected) {
  if (typeof received !== 'string' || typeof expected !== 'string' || !received || !expected) return false;
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export default async function fetchHandler(request) {
  const url = new URL(request.url);
  if (url.pathname === '/internal/scheduled-tasks') {
    return scheduledTasks(request);
  }

  // Fail closed: the public Neon invocation URL must not bypass the Cloudflare edge.
  if (!matchesSecret(request.headers.get('x-troc-edge-secret'), process.env.TROC_EDGE_SHARED_SECRET)) {
    return Response.json({ error: 'EDGE_GATEWAY_REQUIRED' }, { status: 403 });
  }
  if (!request.headers.get('x-troc-client-ip')) {
    return Response.json({ error: 'TRUSTED_CLIENT_IP_REQUIRED' }, { status: 400 });
  }

  // Do not expose the shared secret to the application handler or its logs.
  const headers = new Headers(request.headers);
  headers.delete('x-troc-edge-secret');
  const trustedRequest = new Request(request, { headers });
  return fetchApi(trustedRequest);
}

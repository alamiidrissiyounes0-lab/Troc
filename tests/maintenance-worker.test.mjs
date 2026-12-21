import test from 'node:test';
import assert from 'node:assert/strict';
import { startMaintenanceWorker } from '../src/services/maintenance-worker.js';

test('maintenance worker requires an expiry-capable repository', () => {
  assert.throws(() => startMaintenanceWorker({ repository: {} }), /EXPIRY_REPOSITORY_REQUIRED/);
});

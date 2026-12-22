/** Current schema migration count shipped with this release. */
export const EXPECTED_MIGRATION_COUNT = 35;

/** Validate a PostgreSQL test target before any migration or fixture operation. */
export function validateDedicatedTestDatabaseUrl(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return { valid: false, code: 'TROC_TEST_DATABASE_URL_REQUIRED' };
  }
  let parsed;
  try { parsed = new URL(value); }
  catch { return { valid: false, code: 'TROC_TEST_DATABASE_URL_INVALID' }; }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    return { valid: false, code: 'TROC_TEST_DATABASE_URL_INVALID_PROTOCOL' };
  }
  let databaseName;
  try { databaseName = decodeURIComponent(parsed.pathname.replace(/^\//, '')); }
  catch { return { valid: false, code: 'TROC_TEST_DATABASE_URL_INVALID' }; }
  if (!databaseName) return { valid: false, code: 'TROC_TEST_DATABASE_NAME_REQUIRED' };
  if (!/(^|[_-])test($|[_-])/i.test(databaseName)) {
    return { valid: false, code: 'TROC_TEST_DATABASE_NAME_UNSAFE' };
  }
  return { valid: true, databaseName };
}

export function evaluatePostgresPreflight(row, expectedDatabaseName) {
  if (!row || typeof row !== 'object') return { ready: false, problems: ['DATABASE_PROBE_EMPTY'] };
  const problems = [];
  if (row.databaseName !== expectedDatabaseName) problems.push('CONNECTED_DATABASE_MISMATCH');
  if (row.inRecovery) problems.push('DATABASE_IS_STANDBY');
  if (!row.canConnect) problems.push('DATABASE_CONNECT_PRIVILEGE_MISSING');
  if (!row.canCreateInPublic) problems.push('PUBLIC_SCHEMA_CREATE_PRIVILEGE_MISSING');
  if (!row.canUseTemp) problems.push('TEMP_PRIVILEGE_MISSING');
  return { ready: problems.length === 0, problems };
}

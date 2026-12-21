/**
 * Selects the persistence adapter without allowing production to silently
 * fall back to volatile in-memory storage.
 */
export function resolvePersistenceMode(env = process.env) {
  const databaseUrl = typeof env.DATABASE_URL === 'string' ? env.DATABASE_URL.trim() : '';
  if (env.NODE_ENV === 'production') {
    if (!databaseUrl) throw new Error('PRODUCTION_DATABASE_URL_REQUIRED');
    if (env.PGSSL !== 'true') throw new Error('PRODUCTION_PGSSL_REQUIRED');
    return 'postgresql';
  }
  return databaseUrl ? 'postgresql' : 'memory-ephemeral';
}

export function evaluatePilotEnvironment(env = {}) {
  const problems = [];
  if (env.NODE_ENV !== 'production') problems.push('NODE_ENV_MUST_BE_PRODUCTION');
  if (typeof env.DATABASE_URL !== 'string' || !env.DATABASE_URL.trim()) problems.push('DATABASE_URL_REQUIRED');
  else {
    try {
      const url = new URL(env.DATABASE_URL);
      if (!['postgres:', 'postgresql:'].includes(url.protocol)) problems.push('DATABASE_URL_MUST_BE_POSTGRESQL');
      if (!url.hostname || !url.pathname || url.pathname === '/') problems.push('DATABASE_URL_INCOMPLETE');
    } catch { problems.push('DATABASE_URL_INVALID'); }
  }
  if (env.PGSSL !== 'true') problems.push('PGSSL_REQUIRED');
  if (typeof env.TROC_PUBLIC_BASE_URL !== 'string') problems.push('TROC_PUBLIC_BASE_URL_REQUIRED');
  else {
    try {
      const url = new URL(env.TROC_PUBLIC_BASE_URL);
      if (url.protocol !== 'https:') problems.push('PUBLIC_BASE_URL_MUST_USE_HTTPS');
      if (url.username || url.password || url.search || url.hash) problems.push('PUBLIC_BASE_URL_MUST_BE_ORIGIN');
    } catch { problems.push('PUBLIC_BASE_URL_INVALID'); }
  }
  return { ready: problems.length === 0, problems };
}

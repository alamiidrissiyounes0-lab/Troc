import { Pool } from 'pg';
import { bootstrapFirstAdmin } from '../src/security/admin-bootstrap.js';

const email = process.env.TROC_BOOTSTRAP_ADMIN_EMAIL;
const confirmation = process.env.TROC_BOOTSTRAP_CONFIRM;
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL_REQUIRED');
if (!email) throw new Error('TROC_BOOTSTRAP_ADMIN_EMAIL_REQUIRED');

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined });
try {
  const result = await bootstrapFirstAdmin({ pool, email, confirmation });
  process.stdout.write(`FIRST_ADMIN_CREATED user_id=${result.userId} role=${result.role}\n`);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
} finally {
  await pool.end();
}

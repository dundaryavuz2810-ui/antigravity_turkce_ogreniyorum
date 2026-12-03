import pg from 'pg';

const { Pool } = pg;

let pool = null;
let schemaReadyPromise = null;

export function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export function getSupabaseServerConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').replace(/\/$/, '');
  const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';
  const pgUrl = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL || '';
  return { url, anonKey, serviceKey, pgUrl };
}

export function isCloudConfigured() {
  const cfg = getSupabaseServerConfig();
  return Boolean(cfg.url && cfg.anonKey && cfg.serviceKey && cfg.pgUrl);
}

export function getPool() {
  if (pool) return pool;
  const { pgUrl } = getSupabaseServerConfig();
  if (!pgUrl) {
    throw new Error('Veritabanı bağlantı adresi (POSTGRES_URL) yapılandırılmamış.');
  }
  let cleanConnStr = pgUrl;
  try {
    const parsed = new URL(pgUrl);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('sslrootcert');
    cleanConnStr = parsed.toString();
  } catch {
    // URL parse edilemezse ham dizeyle devam et
  }
  pool = new Pool({
    connectionString: cleanConnStr,
    max: 3,
    ssl: { rejectUnauthorized: false }
  });
  return pool;
}

export async function ensureSchema() {
  if (schemaReadyPromise) return schemaReadyPromise;
  schemaReadyPromise = (async () => {
    const db = getPool();
    await db.query(`
      CREATE TABLE IF NOT EXISTS public.profiles (
        user_id uuid PRIMARY KEY,
        first_name text NOT NULL,
        last_name text NOT NULL,
        username text NOT NULL UNIQUE,
        email text NOT NULL UNIQUE,
        birth_date text,
        avatar_url text,
        preferred_level text NOT NULL DEFAULT 'B1',
        reset_attempts integer NOT NULL DEFAULT 0,
        reset_locked_until timestamptz,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await db.query(`
      ALTER TABLE public.profiles
      ADD COLUMN IF NOT EXISTS birth_date text,
      ADD COLUMN IF NOT EXISTS reset_attempts integer NOT NULL DEFAULT 0,
      ADD COLUMN IF NOT EXISTS reset_locked_until timestamptz;
    `);
    await db.query(`
      CREATE TABLE IF NOT EXISTS public.student_progress (
        user_id uuid PRIMARY KEY,
        progress jsonb NOT NULL DEFAULT '{}'::jsonb,
        updated_at timestamptz NOT NULL DEFAULT now()
      );
    `);
    await db.query(`
      ALTER TABLE public.student_progress
      ADD COLUMN IF NOT EXISTS progress jsonb NOT NULL DEFAULT '{}'::jsonb;
    `);
  })().catch((err) => {
    schemaReadyPromise = null;
    throw err;
  });
  return schemaReadyPromise;
}

export async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    return req.body ? JSON.parse(req.body) : {};
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

export function extractBearerToken(req) {
  const auth = req.headers?.authorization || req.headers?.Authorization || '';
  if (!auth.startsWith('Bearer ')) return '';
  return auth.slice(7).trim();
}

export async function verifyBearerUser(req) {
  const token = extractBearerToken(req);
  if (!token) return null;
  const { url, anonKey } = getSupabaseServerConfig();
  if (!url || !anonKey) return null;
  const resp = await fetch(`${url}/auth/v1/user`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${token}`
    }
  });
  if (!resp.ok) return null;
  return await resp.json();
}

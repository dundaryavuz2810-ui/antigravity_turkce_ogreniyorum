import {
  setCors,
  isCloudConfigured,
  getPool,
  ensureSchema,
  parseJsonBody,
  verifyBearerUser
} from './_lib/db.js';

export default async function handler(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (!isCloudConfigured()) {
    return res.status(503).json({ error: 'Bulut veritabanı yapılandırılmamış.' });
  }

  try {
    const authUser = await verifyBearerUser(req);
    if (!authUser?.id) {
      return res.status(401).json({ error: 'Oturum geçersiz veya süresi dolmuş.' });
    }

    await ensureSchema();
    const db = getPool();

    if (req.method === 'GET') {
      const q = await db.query(
        'SELECT progress, updated_at FROM public.student_progress WHERE user_id = $1 LIMIT 1',
        [authUser.id]
      );
      return res.status(200).json({
        progress: q.rows[0]?.progress || null,
        updatedAt: q.rows[0]?.updated_at || null
      });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = await parseJsonBody(req);
      const progress = body?.progress;
      if (!progress || typeof progress !== 'object') {
        return res.status(400).json({ error: 'Geçerli ilerleme verisi gerekli.' });
      }

      const up = await db.query(
        `INSERT INTO public.student_progress (user_id, progress, updated_at)
         VALUES ($1, $2::jsonb, now())
         ON CONFLICT (user_id) DO UPDATE
         SET progress = EXCLUDED.progress, updated_at = now()
         RETURNING updated_at`,
        [authUser.id, JSON.stringify(progress)]
      );

      return res.status(200).json({
        ok: true,
        updatedAt: up.rows[0]?.updated_at || new Date().toISOString()
      });
    }

    return res.status(405).json({ error: 'Desteklenmeyen yöntem.' });
  } catch (err) {
    console.error('Progress API hatası:', err?.message || err);
    return res.status(500).json({ error: 'İlerleme sunucuya kaydedilemedi.' });
  }
}

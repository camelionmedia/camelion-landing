// Recibe un paso del embudo de una landing y lo suma en Upstash.
// Clave por día: ab:<experimento>:<AAAA-MM-DD>, campo «variante|paso» y
// «variante|paso|anuncio». El portal lo lee con /api/ab-stats.
const PASOS = new Set(['visita', 'contacto', 'califico', 'descalificado', 'agendo', 'gracias', 'vsl']);
const limpio = (s, n) => String(s || '').trim().slice(0, n).replace(/[^\w\-.]/g, '_');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) { res.status(500).json({ error: 'Redis not configured' }); return; }

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};
  const exp = limpio(b.exp, 40), v = limpio(b.v, 12), step = String(b.step || ''), ad = limpio(b.ad, 60);
  if (!exp || !v || !PASOS.has(step)) { res.status(400).json({ error: 'bad event' }); return; }

  const day = new Date().toISOString().slice(0, 10);
  const key = `ab:${exp}:${day}`;
  const cmds = [['HINCRBY', key, `${v}|${step}`, 1], ['SADD', 'ab:exps', exp], ['EXPIRE', key, 60 * 60 * 24 * 400]];
  if (ad) cmds.push(['HINCRBY', key, `${v}|${step}|${ad}`, 1]);
  try {
    const r = await fetch(`${url}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
    if (!r.ok) { res.status(502).json({ error: 'Upstash rejected' }); return; }
  } catch { res.status(502).json({ error: 'Could not reach Upstash' }); return; }
  res.status(204).end();
};

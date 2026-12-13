// Devuelve los conteos del A/B por día para el portal.
// GET /api/ab-stats?exp=agencia-2026&days=30  → { exps, days: { 'AAAA-MM-DD': { 'v1|visita': 12, ... } } }
// Solo conteos agregados (sin datos de personas). CORS abierto al portal.
const ORIGENES = ['https://clientes.camelionmedia.com', 'http://localhost:5173', 'http://localhost:4174'];

module.exports = async function handler(req, res) {
  const o = req.headers.origin;
  if (ORIGENES.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  if (req.method !== 'GET') { res.status(405).end(); return; }
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) { res.status(500).json({ error: 'Redis not configured' }); return; }

  const exp = String(req.query.exp || 'agencia-2026').replace(/[^\w\-.]/g, '_').slice(0, 40);
  const n = Math.min(Math.max(parseInt(req.query.days, 10) || 30, 1), 365);
  const dias = [];
  for (let i = 0; i < n; i++) dias.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
  const cmds = [['SMEMBERS', 'ab:exps'], ...dias.map(d => ['HGETALL', `ab:${exp}:${d}`])];
  try {
    const r = await fetch(`${url}/pipeline`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
    const out = await r.json();
    const exps = (out[0] && out[0].result) || [];
    const days = {};
    dias.forEach((d, i) => {
      const arr = (out[i + 1] && out[i + 1].result) || [];
      if (!arr.length) return;
      const o2 = {};
      for (let k = 0; k < arr.length; k += 2) o2[arr[k]] = Number(arr[k + 1]) || 0;
      days[d] = o2;
    });
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ exp, exps, days });
  } catch { res.status(502).json({ error: 'Could not reach Upstash' }); }
};

// Temporary: which roads each Tasmania drive leg uses (OSRM steps) and any unsealed ways on it (Overpass).
import fs from 'node:fs';
import { readPage } from './fetch-routes.mjs';
const UA = 'aus-trip-route-check/1.0 (+https://github.com/a330209159/aus-trip)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function get(url) { for (let i = 0; i < 4; i++) { try { const r = await fetch(url, { headers: { 'User-Agent': UA } }); if (r.ok) return await r.json(); console.log('  http', r.status); } catch (e) { console.log('  err', e.message); } await sleep(2000 * (i + 1)); } return null; }
async function overpass(q) { for (let i = 0; i < 6; i++) { const u = OVERPASS[i % OVERPASS.length]; try { const r = await fetch(u, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) }); if (r.ok) return await r.json(); console.log('  overpass', r.status); } catch (e) { console.log('  overpass err', e.message); } await sleep(4000 * (i + 1)); } return null; }
const html = fs.readFileSync('tas/index.html', 'utf8');
const { segs } = readPage(html);
const extra = JSON.parse(process.env.EXTRA || '[]');   // [[label, [[lat,lng],...]], ...] alternatives to test
const ONLY = process.env.ONLY === '1';
// "A10@-41.20" in EXTRA = the point on the A10 nearest that latitude
// "B14@lon146.38" = the point on that road nearest that longitude ("A10@-41.25" = nearest latitude)
for (const job of extra) for (let i = 0; i < job[1].length; i++) { const p = job[1][i]; if (typeof p !== 'string') continue;
  const [ref, v] = p.split('@'), byLon = v.startsWith('lon'), x = +v.replace('lon', '');
  const o = await overpass(`[out:json][timeout:60];way["ref"="${ref}"](-41.7,145.3,-40.9,146.6);out geom;`);
  const pts = ((o && o.elements) || []).flatMap(w => (w.geometry || []).map(g => [g.lat, g.lon]));
  const best = pts.reduce((a, b) => Math.abs(b[byLon ? 1 : 0] - x) < Math.abs(a[byLon ? 1 : 0] - x) ? b : a);
  console.log('  ' + p + ' -> ' + best.join(',')); job[1][i] = best; }
const jobs = ONLY ? extra : [...segs].filter(([, { g }]) => g.mode === 'car').map(([k, { g, day }]) => [day + ' ' + k.slice(0, 60), [g.A, ...(g.via || []), g.B]]).concat(extra);
for (const [label, pts] of jobs) {
  const coords = pts.map(p => `${p[1].toFixed(6)},${p[0].toFixed(6)}`).join(';');
  const j = await get(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${coords}?overview=false&steps=true&annotations=nodes`);
  await sleep(500);
  if (!j || j.code !== 'Ok') { console.log('# ' + label + ' — no route'); continue; }
  const rt = j.routes[0], seq = [];
  for (const leg of rt.legs) for (const st of leg.steps) {
    const key = (st.ref || '').split(';')[0] || st.name || '(unnamed)';
    if (seq.length && seq[seq.length - 1][0] === key) seq[seq.length - 1][1] += st.distance; else seq.push([key, st.distance, st.name]);
  }
  console.log(`# ${label} — ${(rt.distance / 1000).toFixed(1)} km, ${Math.round(rt.duration / 60)} min`);
  console.log('  ' + seq.filter(s => s[1] > 300).map(s => `${s[0]}${s[2] && s[2] !== s[0] ? ' (' + s[2] + ')' : ''} ${(s[1] / 1000).toFixed(1)}`).join(' → '));
  if (process.env.SKIPSURF === '1') continue;
  const nodes = [...new Set(rt.legs.flatMap(l => l.annotation.nodes))].filter((_, i) => i % 6 === 0);
  const o = await overpass(`[out:json][timeout:60];node(id:${nodes.join(',')});way(bn)[highway];out tags;`);
  await sleep(1500);
  if (!o) { console.log('  (surface lookup failed)'); continue; }
  const bad = new Map();
  for (const w of o.elements) { const t = w.tags || {}, s = t.surface || '';
    if (/unpaved|gravel|dirt|compacted|fine_gravel|ground|earth/.test(s) || (!s && /track|unclassified/.test(t.highway))) { const n = `${t.ref || t.name || 'way ' + w.id} [${t.highway}${s ? ', ' + s : ''}]`; bad.set(n, (bad.get(n) || 0) + 1); } }
  console.log('  unsealed/unknown: ' + (bad.size ? [...bad].map(([n, c]) => n + ' ×' + c).join('; ') : 'none'));
}

// surfaces of the numbered roads the legs use
const refs = (process.env.REFS || '').split(',').filter(Boolean);
if (refs.length) {
  const o = await overpass(`[out:json][timeout:90];way["ref"~"^(${refs.join('|')})$"](-43.7,144.5,-40.6,148.5);out tags;`);
  const by = {};
  for (const w of (o && o.elements) || []) { const t = w.tags; const r = t.ref; by[r] = by[r] || {}; const k = t.surface || '(no tag)'; by[r][k] = (by[r][k] || 0) + 1; }
  for (const r of refs) console.log(`# surface ${r}: ` + JSON.stringify(by[r] || {}));
}

// Temporary: which roads the changed 1/17 and 1/18 drive legs use (OSRM steps).
import fs from 'node:fs';
import { readPage } from './fetch-routes.mjs';
const UA = 'aus-trip-route-check/1.0 (+https://github.com/a330209159/aus-trip)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const { segs } = readPage(fs.readFileSync('tas/index.html', 'utf8'));
for (const [k, { g, day }] of segs) {
  if (g.mode !== 'car' || !/d0117|d0118/.test(day)) continue;
  const pts = [g.A, ...(g.via || []), g.B], coords = pts.map(p => `${p[1].toFixed(6)},${p[0].toFixed(6)}`).join(';');
  const r = await fetch(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${coords}?overview=false&steps=true`, { headers: { 'User-Agent': UA } });
  const j = await r.json(); await sleep(600);
  if (j.code !== 'Ok') { console.log('# ' + day + ' ' + k + ' — no route'); continue; }
  const rt = j.routes[0], seq = [];
  for (const leg of rt.legs) for (const st of leg.steps) { const key = (st.ref || '').split(';')[0] || st.name || '(unnamed)'; if (seq.length && seq[seq.length - 1][0] === key) seq[seq.length - 1][1] += st.distance; else seq.push([key, st.distance, st.name]); }
  console.log(`# ${day} ${k.slice(0, 50)} — ${(rt.distance / 1000).toFixed(1)} km, ${Math.round(rt.duration / 60)} min`);
  console.log('  ' + seq.filter(x => x[1] > 300).map(x => `${x[0]}${x[2] && x[2] !== x[0] ? ' (' + x[2] + ')' : ''} ${(x[1] / 1000).toFixed(1)}`).join(' → '));
}

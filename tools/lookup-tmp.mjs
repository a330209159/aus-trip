// 临时：查 T5 Gold Coast 线在 Helensvale / Boggo Road 附近的走向，用完删掉
const UA = 'aus-trip-route-builder/1.0 (+https://github.com/a330209159/aus-trip)';
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function op(q) {
  for (let round = 0; round < 3; round++) for (const u of OVERPASS) {
    try { const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent('[out:json][timeout:120];' + q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA } });
      if (r.ok) return await r.json(); console.log('  http', r.status, u); } catch (e) { console.log('  err', e.message); }
    await sleep(3000);
  } return { elements: [] };
}
const D2R = Math.PI / 180;
const dist = (a, b) => { const x = (b[1] - a[1]) * D2R * Math.cos((a[0] + b[0]) / 2 * D2R), y = (b[0] - a[0]) * D2R; return Math.sqrt(x * x + y * y) * 6371000; };
const PTS = { helensvaleRail: [-27.9254, 153.3390], boggoRoad: [-27.4937, 153.0307] };
const j = await op(`relation(id:15667051,13916115);out geom;`);
for (const r of j.elements) {
  console.log('\n## relation/' + r.id, r.tags.name, '| members', r.members.length);
  const ways = r.members.filter(m => m.type === 'way' && m.geometry && !/platform|stop/.test(m.role || ''));
  console.log('  route ways', ways.length, '| first', JSON.stringify(ways[0].geometry[0]), '| last', JSON.stringify(ways[ways.length - 1].geometry.slice(-1)[0]));
  // gaps between consecutive ways
  let gaps = 0;
  for (let i = 1; i < ways.length; i++) { const a = ways[i - 1].geometry, b = ways[i].geometry; const ends = [a[0], a[a.length - 1]], starts = [b[0], b[b.length - 1]]; let m = 1e9; for (const p of ends) for (const q of starts) m = Math.min(m, dist([p.lat, p.lon], [q.lat, q.lon])); if (m > 30) { gaps++; if (gaps < 8) console.log('  gap', m.toFixed(0), 'm between way', ways[i - 1].ref, 'and', ways[i].ref, 'near', a[a.length - 1].lat.toFixed(4) + ',' + a[a.length - 1].lon.toFixed(4)); } }
  console.log('  gaps >30 m:', gaps);
  for (const [k, p] of Object.entries(PTS)) {
    let best = [1e9];
    for (const w of ways) for (const g of w.geometry) { const d = dist(p, [g.lat, g.lon]); if (d < best[0]) best = [d, g.lat.toFixed(5) + ',' + g.lon.toFixed(5), w.ref]; }
    console.log('  nearest to', k, best[0].toFixed(0) + ' m at', best[1], 'way', best[2]);
  }
  for (const m of r.members.filter(m => m.type === 'node' && /stop/.test(m.role || ''))) {
    const p = [m.lat, m.lon];
    if (dist(p, PTS.boggoRoad) < 3000 || dist(p, PTS.helensvaleRail) < 3000) console.log('  stop node', m.ref, m.lat.toFixed(5) + ',' + m.lon.toFixed(5));
  }
}
const st = await op(`node(around:1500,-27.4937,153.0307)["railway"~"station|stop"];out;node(around:800,-27.9254,153.3390)["railway"~"station|stop"];out;`);
console.log('\n## stations / stops');
for (const e of st.elements) console.log('  ' + e.lat.toFixed(5) + ',' + e.lon.toFixed(5), 'node/' + e.id, JSON.stringify(e.tags));
const fw = await op(`way(1263199043);out geom;`);
for (const e of fw.elements) console.log('\n## ferry way', e.id, e.geometry.length, 'pts:', e.geometry.map(p => p.lat.toFixed(4) + ',' + p.lon.toFixed(4)).join(' '));

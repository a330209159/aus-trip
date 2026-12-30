// Temporary: surface of the roads into the lavender farm.
const UA = 'aus-trip-route-check/1.0 (+https://github.com/a330209159/aus-trip)';
const q = '[out:json][timeout:60];(way["name"="Gillespies Road"](-41.2,147.2,-41.0,147.5);way["ref"="B81"](-41.5,147.0,-41.0,147.6);way["ref"="A8"](-41.5,147.0,-41.0,147.3););out tags;';
for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
  try { const r = await fetch(u, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) });
    if (!r.ok) { console.log('http', r.status); continue; }
    const by = {}; for (const w of (await r.json()).elements) { const k = (w.tags.ref || w.tags.name); by[k] = by[k] || {}; const s = w.tags.surface || '(no tag)'; by[k][s] = (by[k][s] || 0) + 1; }
    for (const [k, v] of Object.entries(by)) console.log('# surface ' + k + ': ' + JSON.stringify(v)); break;
  } catch (e) { console.log('err', e.message); }
}

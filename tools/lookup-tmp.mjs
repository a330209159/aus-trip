// Temporary: coordinates for new Tasmania stops (Overpass + Nominatim).
const UA = 'aus-trip-route-check/1.0 (+https://github.com/a330209159/aus-trip)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function overpass(q) { for (let i = 0; i < 6; i++) { const u = OVERPASS[i % OVERPASS.length]; try { const r = await fetch(u, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) }); if (r.ok) return await r.json(); console.log('  overpass', r.status); } catch (e) { console.log('  overpass err', e.message); } await sleep(4000 * (i + 1)); } return null; }
async function nominatim(q) { const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=au&q=' + encodeURIComponent(q), { headers: { 'User-Agent': UA } }); await sleep(1200); return r.ok ? r.json() : []; }
const show = (els) => els.forEach(e => { const c = e.center || e; const t = e.tags || {}; console.log(`  ${(c.lat ?? c.lat).toFixed ? c.lat.toFixed(5) : c.lat},${c.lon.toFixed(5)} | ${e.type}/${e.id} | ${Object.entries(t).filter(([k]) => /^(name|tourism|natural|amenity|leisure|highway|parking|access|opening_hours|brand|addr:street|addr:housenumber)$/.test(k)).map(([k, v]) => k + '=' + v).join(' ; ')}`); });
for (const q of ['296 Gillespies Road, Nabowla', 'Bridestowe Lavender Estate', 'Bicheno Blowhole', 'Honeymoon Bay, Coles Bay']) {
  console.log('# nominatim ' + q); for (const x of await nominatim(q)) console.log(`  ${(+x.lat).toFixed(5)},${(+x.lon).toFixed(5)} | ${x.category}/${x.type} | ${x.display_name}`);
}
const Q = [
  ['Bridestowe area', '(-41.20,147.30,-41.12,147.42)', 'nwr["name"~"Bridestowe|Lavender",i]; nwr["amenity"="parking"]'],
  ['Bicheno blowhole area', '(-41.885,148.295,-41.870,148.315)', 'nwr["name"~"Blowhole|Gulch|Lookout|Diamond",i]; nwr["amenity"="parking"]'],
  ['Honeymoon Bay area', '(-42.140,148.280,-42.115,148.310)', 'nwr["name"~"Honeymoon|Richardsons|Coles Bay",i]; nwr["amenity"="parking"]; nwr["natural"="bay"]'],
  ['Fuel Launceston→Cradle (Deloraine / Sheffield / Railton)', '(-41.55,146.30,-41.30,146.70)', 'nwr["amenity"="fuel"]'],
];
for (const [label, bb, parts] of Q) {
  console.log('# ' + label);
  const body = parts.split(';').map(p => p.trim()).filter(Boolean).map(p => p + bb + ';').join('');
  const o = await overpass(`[out:json][timeout:60];(${body});out center tags;`);
  show((o && o.elements) || []); await sleep(1500);
}

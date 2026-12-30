// Temporary: coordinates for the v5 places (Nominatim + Overpass).
const UA = 'aus-trip-route-check/1.0 (+https://github.com/a330209159/aus-trip)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
async function overpass(q) { for (let i = 0; i < 6; i++) { const u = OVERPASS[i % OVERPASS.length]; try { const r = await fetch(u, { method: 'POST', headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(q) }); if (r.ok) return await r.json(); console.log('  overpass', r.status); } catch (e) { console.log('  overpass err', e.message); } await sleep(4000 * (i + 1)); } return null; }
async function nominatim(q) { const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=4&countrycodes=au&q=' + encodeURIComponent(q), { headers: { 'User-Agent': UA } }); await sleep(1200); return r.ok ? r.json() : []; }
for (const q of ['66 Kennedy Drive, Cambridge, Tasmania', '188 Evandale Road, Western Junction, Tasmania', '17 Tasman Highway, Triabunna', 'Tandara Motor Inn, Triabunna', '269 Tasman Highway, Beaumaris, Tasmania', 'Surfside, Beaumaris, Tasmania', 'Lutana, Tasmania', 'Kingston Beach, Tasmania', 'Salamanca Place, Hobart', 'Arthur Circus, Battery Point', 'Constitution Dock, Hobart', 'Melbourne Airport']) {
  console.log('# nominatim ' + q); for (const x of await nominatim(q)) console.log(`  ${(+x.lat).toFixed(5)},${(+x.lon).toFixed(5)} | ${x.category}/${x.type} | ${x.display_name.slice(0, 120)}`);
}
const show = els => els.forEach(e => { const c = e.center || e; const t = e.tags || {}; console.log(`  ${c.lat.toFixed(5)},${c.lon.toFixed(5)} | ${e.type}/${e.id} | ${Object.entries(t).filter(([k]) => /^(name|tourism|amenity|shop|brand|addr:street|addr:housenumber|opening_hours|place)$/.test(k)).map(([k, v]) => k + '=' + v).join(' ; ')}`); });
const Q = [
  ['Apex Hobart area', '(-42.845,147.43,-42.825,147.46)', 'nwr["name"~"Apex",i]; nwr["amenity"="car_rental"]; nwr["addr:street"="Kennedy Drive"]["addr:housenumber"~"^66"]'],
  ['Apex Launceston area', '(-41.555,147.19,-41.525,147.23)', 'nwr["name"~"Apex",i]; nwr["amenity"="car_rental"]; nwr["addr:street"="Evandale Road"]'],
  ['Tandara Triabunna', '(-42.52,147.90,-42.50,147.93)', 'nwr["name"~"Tandara",i]; nwr["tourism"~"motel|hotel"]'],
  ['Surfside Beaumaris', '(-41.44,148.26,-41.38,148.32)', 'nwr["name"~"Surfside",i]; nwr["tourism"~"motel|hotel|guest_house"]; nwr["amenity"~"restaurant|pub|bar"]; nwr["shop"~"supermarket|convenience"]'],
  ['SkyBus / airport bus stops Hobart city', '(-42.89,147.32,-42.875,147.34)', 'nwr["name"~"SkyBus|Airport",i]'],
];
for (const [label, bb, parts] of Q) {
  console.log('# ' + label);
  const body = parts.split(';').map(p => p.trim()).filter(Boolean).map(p => p + bb + ';').join('');
  const o = await overpass(`[out:json][timeout:60];(${body});out center tags;`);
  show((o && o.elements) || []); await sleep(1500);
}

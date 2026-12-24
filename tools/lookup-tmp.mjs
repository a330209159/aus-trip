// 临时：查 12/25 北岛一日游各站在 OSM 里的坐标，用完删掉
const UA = 'aus-trip-route-builder/1.0 (+https://github.com/a330209159/aus-trip)';
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function op(q) {
  for (let round = 0; round < 3; round++) for (const u of OVERPASS) {
    try { const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent('[out:json][timeout:90];' + q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': UA } });
      if (r.ok) return await r.json(); console.log('  http', r.status, u); } catch (e) { console.log('  err', e.message); }
    await sleep(3000);
  } return { elements: [] };
}
const c = e => { const p = e.center || e; return (+p.lat).toFixed(5) + ',' + (+p.lon).toFixed(5); };
function show(title, j, f = () => true) {
  console.log('\n## ' + title);
  for (const e of j.elements) { const t = e.tags || {}; if (!f(t)) continue;
    console.log('  ' + c(e), '|', e.type + '/' + e.id, '|', Object.entries(t).filter(([k]) => /^(name|ref|amenity|railway|public_transport|highway|natural|tourism|leisure|route|operator|platforms|platform|local_ref|translink|gtfs|bus|ferry|network|description)/.test(k)).map(([k, v]) => k + '=' + v).join(' ; ')); }
}
const PL = '(-27.445,153.515,-27.42,153.555)', DUN = '(-27.52,153.385,-27.485,153.42)';
show('Bus stops by Translink stop id', await op(`node["highway"="bus_stop"]["ref"~"^(310063|310393|870029|870010|870014|870018|870015)$"](-27.6,153.2,-27.4,153.6);out;`));
show('Point Lookout named features', await op(`(nwr["name"]["highway"!~"residential|service|unclassified|tertiary|secondary|primary"]["building"!~"."]${PL};);out center tags;`));
show('Dunwich named parks / waterfront', await op(`(nwr["name"~"Ron Stark|Oval|Waterfront|Foreshore|Park",i]${DUN};);out center tags;`));
console.log('\n## Ferry ways in the bay (every 4th point)');
for (const e of (await op(`way["route"="ferry"](-27.55,153.27,-27.48,153.42);out geom tags;`)).elements) {
  const g = (e.geometry || []).filter((_, i, a) => i % 4 === 0 || i === a.length - 1).map(p => p.lat.toFixed(4) + ',' + p.lon.toFixed(4));
  console.log('  way/' + e.id, JSON.stringify(e.tags), (e.geometry || []).length + ' pts:', g.join(' '));
}
for (const e of (await op(`relation["route"="ferry"](-27.55,153.27,-27.48,153.42);out tags;`)).elements) console.log('  rel/' + e.id, JSON.stringify(e.tags));
show('Train route relations Brisbane-Gold Coast-Cleveland', await op(`relation["route"="train"](-27.95,153.0,-27.45,153.35);out tags;`), t => true);

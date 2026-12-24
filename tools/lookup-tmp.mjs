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
const PL = '(-27.445,153.515,-27.42,153.555)', DUN = '(-27.51,153.39,-27.49,153.415)', CLE = '(-27.54,153.26,-27.515,153.30)';
show('Boggo Road / Cleveland / Helensvale stations', await op(`nwr["railway"="station"]["name"~"Boggo Road|Cleveland|Helensvale|Park Road"](-28.0,153.0,-27.4,153.4);out center tags;`));
show('Cleveland bus stops near station & Toondah', await op(`node["highway"="bus_stop"]${CLE};out tags;`));
show('Cleveland / Dunwich ferry terminals', await op(`(nwr["amenity"="ferry_terminal"]${CLE};nwr["amenity"="ferry_terminal"]${DUN};nwr["public_transport"]["ferry"="yes"]${CLE};nwr["public_transport"]["ferry"="yes"]${DUN};);out center tags;`));
show('Dunwich bus stops', await op(`node["highway"="bus_stop"]${DUN};out tags;`));
show('Point Lookout bus stops', await op(`node["highway"="bus_stop"]${PL};out tags;`));
show('Point Lookout beaches, viewpoints, parks, named paths', await op(`(nwr["natural"="beach"]${PL};nwr["tourism"~"viewpoint|picnic_site|information"]["name"]${PL};nwr["leisure"~"park|picnic_table"]["name"]${PL};way["highway"~"footway|path|steps|track"]["name"]${PL};nwr["natural"~"cape|peak|cliff"]["name"]${PL};nwr["amenity"="toilets"]${PL};);out center tags;`));
show('Dunwich waterfront parks', await op(`(nwr["leisure"~"park|pitch|recreation_ground"]["name"]${DUN};nwr["name"~"Ron Stark"](-27.52,153.38,-27.48,153.43););out center tags;`));
show('Transit route relations on Straddie / Cleveland', await op(`(relation["route"~"ferry|bus"](-27.55,153.25,-27.40,153.56););out tags;`), t => /880|271|SeaLink|Stradbroke|Dunwich|Point Lookout|Cleveland|Toondah/i.test(Object.values(t).join(' ')));
show('Varsity Lakes/Gold Coast & Cleveland train route relations', await op(`relation["route"="train"](-27.95,153.0,-27.45,153.35);out tags;`), t => /T4|T5|Cleveland|Gold Coast|Varsity|Airport/i.test(Object.values(t).join(' ')));

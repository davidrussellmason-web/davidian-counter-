// Online lookups in Open Food Facts (free, open data). Everything here is optional: if it fails, the app uses what is on the phone.
const OFF = 'https://world.openfoodfacts.org', OFF_FIELDS = 'code,product_name,product_name_en,brands,quantity,product_quantity_unit,serving_quantity,serving_quantity_unit,nutriments,image_front_small_url';
const onlineFoods = {}, onlineCache = new Map();

async function getJSON(url, ms = 9000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, {signal:c.signal}); const type = r.headers.get('content-type') || ''; if (!type.includes('json')) throw new Error('busy'); return await r.json(); } finally { clearTimeout(t); }
}
// Open Food Facts stores every nutrient in grams per 100 g or 100 ml.
function fromOFF(p) {
  const nu = p.nutriments || {}, code = String(p.code || ''), g = (k, m = 1) => { const v = Number(nu[k + '_100g']); return nu[k + '_100g'] == null || !Number.isFinite(v) || v < 0 ? null : v*m; };
  const kj = g('energy-kj') ?? g('energy'), n = {
    kcal: g('energy-kcal') ?? (kj == null ? null : kj/KJ), protein:g('proteins'), carb:g('carbohydrates'), sugar:g('sugars'), fat:g('fat'), sat:g('saturated-fat'), fibre:g('fiber'), sodium:g('sodium', 1e3) ?? g('salt', 393),
    iron:g('iron', 1e3), calcium:g('calcium', 1e3), potassium:g('potassium', 1e3), magnesium:g('magnesium', 1e3), zinc:g('zinc', 1e3), vitA:g('vitamin-a', 1e6), vitC:g('vitamin-c', 1e3), vitD:g('vitamin-d', 1e6), b12:g('vitamin-b12', 1e6), folate:g('folates', 1e6) ?? g('vitamin-b9', 1e6), vitE:g('vitamin-e', 1e3), b1:g('vitamin-b1', 1e3), b2:g('vitamin-b2', 1e3), b3:g('vitamin-pp', 1e3), b5:g('pantothenic-acid', 1e3), b6:g('vitamin-b6', 1e3), phos:g('phosphorus', 1e3), iodine:g('iodine', 1e6)};
  const calm = t => /[a-z]/.test(t) || t.length < 5 ? t : t[0] + t.slice(1).toLowerCase(); // names in all capitals
  const up = t => t && t[0].toUpperCase() + t.slice(1), name = up(calm(String(p.product_name_en || p.product_name || '').trim().replace(/\s+/g, ' '))), brand = String(Array.isArray(p.brands) ? p.brands[0] || '' : p.brands || '').split(',')[0].replace(/^[a-z]{2}:/, '').trim().replace(/^[a-z' -]+$/, t => t.replace(/(^|[ -])[a-z]/g, c => c.toUpperCase()));
  const ml = p.product_quantity_unit === 'ml' || p.serving_quantity_unit === 'ml' || /\d\s*(ml|cl|l|litres?|ltr)\b/i.test(p.quantity || ''), serving = num(p.serving_quantity);
  const img = /^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_small_url || '') ? p.image_front_small_url : '';
  return {id:'off' + code, name, maker:brand, brand: name.toLowerCase().includes(brand.toLowerCase()) ? '' : brand, barcode:code, per: ml ? 'ml' : 'g', serving: serving && serving < 2000 ? serving : null, measures:[], n, img, src:'off'};
}
const usable = f => f.name && /^\d{6,14}$/.test(f.barcode) && f.n.kcal != null && f.n.kcal <= 905 && ['protein','carb','fat','sugar'].every(k => f.n[k] == null || f.n[k] <= 100);
const doubtful = f => { const c = energyCheck(f.n); return !c || !c.ok; };

// The database has a separate entry for every pack size and country. Entries with the same brand, the same name
// (ignoring words like "bar" or "150 g") and nearly the same nutrition are shown as one product.
const FILLER = new Set('bar bars block slab duo single mini minis big large giant small medium share sharing family pack packs multipack size treat treatsize the a of new original classic chocolate chocolates choc g kg ml l gram grams x'.split(' '));
const plain = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').split(/[^a-z0-9%]+/).filter(Boolean);
function sameProduct(a, b) {
  const A = plain(a.maker), B = plain(b.maker), brand = new Set([...A, ...B]);
  if (A.length && B.length && !A.every(w => B.includes(w)) && !B.every(w => A.includes(w))) return false;
  const core = f => { const w = plain(f.name).filter(x => !brand.has(x)), c = w.filter(x => !FILLER.has(x) && !/^\d+(g|kg|ml|l)?$/.test(x)); return [...new Set(c)].sort().join(' '); };
  if (core(a) !== core(b) || a.per !== b.per) return false;
  if (Math.abs(a.n.kcal - b.n.kcal) > Math.max(6, Math.max(a.n.kcal, b.n.kcal)*.07)) return false;
  return ['protein','carb','fat','sugar'].every(k => a.n[k] == null || b.n[k] == null || Math.abs(a.n[k] - b.n[k]) <= Math.max(1, Math.max(a.n[k], b.n[k])*.12));
}
function groupProducts(list) {
  const groups = []; for (const f of list) { const g = groups.find(g => sameProduct(g[0], f)); g ? g.push(f) : groups.push([f]); }
  return groups.map(g => { // lead with the South African pack, then the most complete and typical entry
    const mid = g.map(f => f.n.kcal).sort((a, b) => a-b)[g.length >> 1], pts = f => (f.za || /^60[01]/.test(f.barcode) ? 4 : 0) + (doubtful(f) ? 0 : 3) + (f.img ? 1 : 0) + KEYS.filter(k => f.n[k] != null).length*.1 - Math.abs(f.n.kcal-mid)/mid*20;
    return [...g].sort((a, b) => pts(b)-pts(a)); });
}

async function offBarcode(code) {
  const j = await getJSON(`${OFF}/api/v2/product/${code}.json?fields=${OFF_FIELDS}&app_name=Kosboek`);
  if (!j.product) return null;
  const f = fromOFF({...j.product, code}); onlineFoods[f.id] = f; return f;
}
// Two searches run together: South African products, and the whole world. Either one may be busy.
async function offSearch(q, onPart) {
  const key = q.trim().toLowerCase(); if (onlineCache.has(key)) return onlineCache.get(key);
  const e = encodeURIComponent(key), za = `${OFF}/cgi/search.pl?action=process&json=1&page_size=20&sort_by=unique_scans_n&tagtype_0=countries&tag_contains_0=contains&tag_0=south-africa&app_name=Kosboek&fields=${OFF_FIELDS}&search_terms=${e}`;
  const parts = [[], []]; let ok = 0;
  const merged = () => { const seen = new Set(), out = []; for (const f of parts.flat()) { const k = (f.name + f.brand + Math.round(f.n.kcal)).toLowerCase(); if (seen.has(f.id) || seen.has(k)) continue; seen.add(f.id).add(k); out.push(f); } const sa = f => /^60[01]/.test(f.barcode) || parts[0].includes(f); return [...out.filter(sa), ...out.filter(f => !sa(f))].slice(0, 44); };
  const take = i => j => { parts[i] = (j.products || j.hits || []).map(fromOFF).filter(usable); parts[i].forEach(f => { if (!i) f.za = true; onlineFoods[f.id] = f; }); ok++; onPart?.(merged()); };
  await Promise.allSettled([
    getJSON(za).catch(() => new Promise(r => setTimeout(r, 1500)).then(() => getJSON(za))).then(take(0)),
    getJSON(`https://search.openfoodfacts.org/search?page_size=24&langs=en&fields=${OFF_FIELDS}&q=${encodeURIComponent(key.replace(/[^\p{L}\p{N}\s%-]/gu, ' '))}`).then(take(1))]);
  if (!ok) throw new Error('unreachable');
  const r = merged(); if (ok === 2) onlineCache.set(key, r); else r.partial = true; return r;
}

// ----- Product pictures -----
// Looks for a photo of the named product. A picture is "sure" only when every word of the name matches (brand, flavour, type).
const picCache = new Map();
const picWords = s => [...new Set(plain(s).map(w => /^(yog|jog)h?urt/.test(w) ? 'yoghurt' : w.length > 3 ? w.replace(/s$/, '') : w).filter(w => !/^\d+(g|kg|ml|l)?$/.test(w) && !/^(the|a|of|and|with|g|kg|ml|l|flavou?r|flavoured|flavored)$/.test(w)))];
function rankPics(name, products) {
  // What the product is (guava, yoghurt) counts for more than who makes it, so another brand's guava beats the same brand's strawberry.
  const want = picWords(name), seen = new Set(), makers = new Set(products.flatMap(p => picWords(p.maker))), W = w => makers.has(w) ? .4 : 1, all = want.reduce((a, w) => a + W(w), 0);
  return products.map(p => { const has = picWords(`${p.name} ${p.maker || ''}`), hit = want.reduce((a, w) => a + (has.includes(w) ? W(w) : 0), 0)/all; return {img:p.img, name:p.name, sure:hit > .999, s:hit - .02*has.filter(w => !want.includes(w)).length + (p.za || /^60[01]/.test(p.barcode) ? .05 : 0), hit}; })
    .filter(p => p.img && p.hit >= .5 && !seen.has(p.img) && seen.add(p.img)).sort((a, b) => b.sure-a.sure || b.s-a.s).slice(0, 6);
}
function findPics(name) {
  const key = picWords(name).join(' '); if (key.length < 3 || !navigator.onLine) return Promise.resolve([]);
  if (picCache.has(key)) return picCache.get(key);
  const e = encodeURIComponent, F = 'code,product_name,product_name_en,brands,image_front_small_url', ws = key.split(' '), kind = ws.slice(-2).join(' ');
  const off = q => getJSON(`https://search.openfoodfacts.org/search?page_size=24&langs=en&fields=${F}&q=${e(q)}`).then(j => (j.hits || j.products || []).map(fromOFF));
  const za = getJSON(`${OFF}/cgi/search.pl?action=process&json=1&page_size=20&sort_by=unique_scans_n&tagtype_0=countries&tag_contains_0=contains&tag_0=south-africa&app_name=Kosboek&fields=${F}&search_terms=${e(key)}`).then(j => (j.products || []).map(fromOFF).map(f => ({...f, za:true})));
  // General photos (Wikimedia Commons) of the kind of food, offered as choices only.
  const wiki = getJSON(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${e(kind + ' filetype:bitmap')}&prop=imageinfo&iiprop=url&iiurlwidth=320`).then(j => Object.values(j.query?.pages || {}).sort((a, b) => a.index-b.index).map(p => ({name:p.title.replace(/^File:|\.\w+$/g, ''), img:p.imageinfo?.[0]?.thumburl})).filter(p => /^https:\/\/upload\.wikimedia\.org\//.test(p.img || '') && picWords(kind).every(w => picWords(p.name).includes(w))).slice(0, 3));
  const job = Promise.allSettled([za, off(key), ws.length > 2 ? off(kind) : Promise.resolve([]), wiki]).then(r => {
    const got = r.map(x => x.status === 'fulfilled' ? x.value : []); if (r.some(x => x.status === 'rejected')) picCache.delete(key); // busy: try again next time
    return [...rankPics(name, got.slice(0, 3).flat()), ...got[3].map(p => ({...p, sure:false, general:true}))].slice(0, 8); });
  picCache.set(key, job); return job;
}

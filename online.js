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
    iron:g('iron', 1e3), calcium:g('calcium', 1e3), potassium:g('potassium', 1e3), magnesium:g('magnesium', 1e3), zinc:g('zinc', 1e3), vitA:g('vitamin-a', 1e6), vitC:g('vitamin-c', 1e3), vitD:g('vitamin-d', 1e6), b12:g('vitamin-b12', 1e6), folate:g('folates', 1e6) ?? g('vitamin-b9', 1e6)};
  const calm = t => /[a-z]/.test(t) || t.length < 5 ? t : t[0] + t.slice(1).toLowerCase(); // names in all capitals
  const name = calm(String(p.product_name_en || p.product_name || '').trim()), brand = String(Array.isArray(p.brands) ? p.brands[0] || '' : p.brands || '').split(',')[0].replace(/^[a-z]{2}:/, '').trim();
  const ml = p.product_quantity_unit === 'ml' || p.serving_quantity_unit === 'ml' || /\d\s*(ml|cl|l|litres?|ltr)\b/i.test(p.quantity || ''), serving = num(p.serving_quantity);
  const img = /^https:\/\/images\.openfoodfacts\.org\//.test(p.image_front_small_url || '') ? p.image_front_small_url : '';
  return {id:'off' + code, name, brand: name.toLowerCase().includes(brand.toLowerCase()) ? '' : brand, barcode:code, per: ml ? 'ml' : 'g', serving: serving && serving < 2000 ? serving : null, measures:[], n, img, src:'off'};
}
const usable = f => f.name && /^\d{6,14}$/.test(f.barcode) && f.n.kcal != null && f.n.kcal <= 905 && ['protein','carb','fat','sugar'].every(k => f.n[k] == null || f.n[k] <= 100);
const doubtful = f => { const c = energyCheck(f.n); return !c || !c.ok; };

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
  const merged = () => { const seen = new Set(), out = []; for (const f of parts.flat()) { const k = (f.name + f.brand + Math.round(f.n.kcal)).toLowerCase(); if (seen.has(f.id) || seen.has(k)) continue; seen.add(f.id).add(k); out.push(f); } const sa = f => /^60[01]/.test(f.barcode) || parts[0].includes(f); return [...out.filter(sa), ...out.filter(f => !sa(f))].slice(0, 25); };
  const take = i => j => { parts[i] = (j.products || j.hits || []).map(fromOFF).filter(usable); parts[i].forEach(f => onlineFoods[f.id] = f); ok++; onPart?.(merged()); };
  await Promise.allSettled([
    getJSON(za).catch(() => new Promise(r => setTimeout(r, 1500)).then(() => getJSON(za))).then(take(0)),
    getJSON(`https://search.openfoodfacts.org/search?page_size=24&langs=en&fields=${OFF_FIELDS}&q=${encodeURIComponent(key.replace(/[^\p{L}\p{N}\s%-]/gu, ' '))}`).then(take(1))]);
  if (!ok) throw new Error('unreachable');
  const r = merged(); if (ok === 2) onlineCache.set(key, r); else r.partial = true; return r;
}

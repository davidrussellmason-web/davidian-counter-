// Pure logic: nutrients, targets, units and label parsing. No screen code here.
const NUTS = [ // key, name, unit, decimals
  ['kcal','Energy','kcal',0],['protein','Protein','g',1],['carb','Carbs','g',1],['sugar','of which sugar','g',1],
  ['fat','Fat','g',1],['sat','of which saturated','g',1],['fibre','Fibre','g',1],['sodium','Sodium','mg',0],
  ['iron','Iron','mg',1],['calcium','Calcium','mg',0],['potassium','Potassium','mg',0],['magnesium','Magnesium','mg',0],['zinc','Zinc','mg',1],
  ['vitA','Vitamin A','µg',0],['vitC','Vitamin C','mg',0],['vitD','Vitamin D','µg',1],['b12','Vitamin B12','µg',1],['folate','Folate','µg',0]];
const KEYS = NUTS.map(n => n[0]);
const NUT = Object.fromEntries(NUTS.map(n => [n[0], {name:n[1], unit:n[2], dec:n[3]}]));
const MICROS = KEYS.slice(8);
const KJ = 4.184;

const num = s => { const v = parseFloat(String(s ?? '').trim().replace(/\s/g,'').replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : null; };
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dparse = k => { const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d, 12); };
const dadd = (k, n) => { const d = dparse(k); d.setDate(d.getDate()+n); return dkey(d); };

const fromRow = (r, common) => ({id:'u'+r[0], name:r[1], alias:r[2], measures:r[3], per:'g', builtin:true, common,
  n:Object.fromEntries(KEYS.map((k,i) => [k, r[4][i]]))});

// null means "not known" and stays null, so it is never shown as zero.
const scale = (n, f) => Object.fromEntries(KEYS.map(k => [k, n[k] == null ? null : n[k]*f]));
function total(list) {
  const sum = {}, miss = {};
  for (const k of KEYS) { sum[k] = 0; miss[k] = 0; for (const n of list) n[k] == null ? miss[k]++ : sum[k] += n[k]; }
  return {sum, miss, count:list.length};
}

function unitsFor(f) {
  const p = f.per || 'g', u = [];
  if (f.serving) u.push({l:'serving', g:f.serving, note:`${f.serving} ${p}`});
  for (const [l,g] of f.measures || []) if (l && g) u.push({l, g, note:`${g} ${p}`});
  u.push({l:p, g:1});
  if (p === 'ml') { const has = s => u.some(x => x.l === s); for (const [l,g] of [['tsp',5],['tbsp',15],['cup',250]]) if (!has(l)) u.push({l, g, note:`${g} ml`}); }
  return u;
}

const ACTIVITY = [['1.2','Mostly sitting'],['1.375','Light: exercise 1–3 days a week'],['1.55','Moderate: exercise 3–5 days a week'],['1.725','Very active: hard exercise most days']];

// Energy: Mifflin-St Jeor resting rate x activity (weight maintenance, adults).
// Macros: 20% protein, 50% carbs, 30% fat, inside the US/Canada (National Academies) recommended ranges.
// Vitamins and minerals: National Academies RDA/AI values for age and sex. Limits: WHO (sodium, saturated fat).
function calcTargets(p) {
  const m = p.sex === 'm', a = p.age, teen = a < 19;
  const rest = 10*p.weight + 6.25*p.height - 5*a + (m ? 5 : -161);
  const kcal = Math.round(rest * Number(p.activity) / 10) * 10;
  const g = (share, per) => Math.round(kcal*share/per);
  return {
    kcal, protein:g(.2,4), carb:g(.5,4), fat:g(.3,9), fibre:Math.round(kcal*14/1000), sat:g(.1,9), sodium:2000,
    iron: teen ? (m?11:15) : m ? 8 : a > 50 ? 8 : 18,
    calcium: teen ? 1300 : a > 70 ? 1200 : a > 50 && !m ? 1200 : 1000,
    potassium: teen ? (m?3000:2300) : m ? 3400 : 2600,
    magnesium: teen ? (m?410:360) : a > 30 ? (m?420:320) : (m?400:310),
    zinc: m ? 11 : teen ? 9 : 8, vitA: m ? 900 : 700, vitC: teen ? (m?75:65) : (m?90:75), vitD: a > 70 ? 20 : 15,
    b12: 2.4, folate: 400, water: m ? 2000 : 1600
  };
}

// ---- Nutrition label text -> numbers ----
const LABEL = [
  ['sat', /satur\w*(\s+fat\w*)?/i, /unsat|mono|poly/i], ['sugar', /(total\s+)?sugars?/i, /polyol|alcohol/i], ['fibre', /(dietary\s+)?fib(re|er)s?#?/i],
  ['carb', /carbo\w*/i], ['protein', /prote?[il1]n\w*/i], ['fat', /\bfats?\b|\blipids?\b/i, /satur|trans|mono|poly/i], ['sodium', /sodium|\bnatrium/i],
  ['iron', /\biron\b/i], ['calcium', /calcium/i], ['potassium', /potassium/i], ['magnesium', /magnesium/i], ['zinc', /\bzinc\b/i],
  ['vitA', /vit(amin|\.)?\s*A\b/i], ['vitC', /vit(amin|\.)?\s*C\b/i], ['vitD', /vit(amin|\.)?\s*D[23]?\b/i], ['b12', /(vit(amin|\.)?\s*)?B\s*[1Il]2\b/i], ['folate', /folate|folic\s*acid/i]];

function numbersIn(s) {
  s = s.replace(/\([^)]*\)/g, ' ').replace(/(\d)[oO](?=[\d.,\s]|$)/g, '$10').replace(/\b[oO](?=[.,]\d)/g, '0').replace(/(\d)\s*([.,])\s*(?=\d)/g, '$1$2')
       .replace(/per\s*100\s*(g|ml)/gi, ' ').replace(/\d+([.,]\d+)?\s*%/g, ' ');
  return (s.match(/\d+(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(',', '.')));
}
function parseLabel(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), rows = {}, all = lines.join('\n');
  for (let line of lines) {
    if (!rows.kcal && /ener[gq]|\bk[jJ]\b|kcal|calories/i.test(line)) {
      line = line.replace(/(\d\s*)k[)\]}Il1!]/gi, '$1kJ');
      const kc = [...line.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:kcal|cal\b)/gi)].map(m => num(m[1]));
      const kj = [...line.matchAll(/(\d+(?:[.,]\d+)?)\s*kj/gi)].map(m => num(m[1]));
      const any = numbersIn(line.replace(/ener[gq]\w*/i, ''));
      let v = null;
      if (kj.length && !kc.length && any.length > kj.length && any.length < 4) v = any.map(x => x/KJ);
      else if (kj.length) v = kj.map(x => x/KJ);
      else if (kc.length) v = kc;
      else { const ns = numbersIn(line.replace(/ener[gq]\w*/i, '')); if (ns.length) v = /kcal|calories/i.test(line) && !/kj/i.test(line) ? ns : ns.map(x => x/KJ); }
      if (v && v.length) { rows.kcal = v; continue; }
    }
    for (const [k, re, not] of LABEL) {
      if (rows[k] || (not && not.test(line))) continue;
      const m = line.match(re); if (!m) continue;
      const ns = numbersIn(line.slice(m.index + m[0].length)); if (ns.length) rows[k] = ns;
      break;
    }
  }
  const h = all.match(/100\s*(g|ml)\b/i);
  const sv = all.match(/(?:serving|portion)(?:\s*size)?[^\d\n]{0,25}(\d+(?:[.,]\d+)?)\s*(g|ml)\b/i) || [...all.matchAll(/per\s+(\d+(?:[.,]\d+)?)\s*(g|ml)\b/gi)].find(m => num(m[1]) !== 100)
    || [...all.matchAll(/(\d+(?:[.,]\d+)?)\s*(g|ml)\s*(?:serving|portion)/gi)][0];
  const per = (h ? h[1] : sv ? sv[2] : 'g').toLowerCase();
  const head = lines.find(l => /100\s*(g|ml)/i.test(l) && /serv|portion|per\s+(?!100)\d/i.test(l));
  let col = 0;
  if (head) { const i = head.search(/100\s*(g|ml)/i), j = head.search(/serv|portion|per\s+(?!100)\d/i); if (j < i) col = 1; }
  return {rows, per, serving: sv ? num(sv[1]) : null, has100: !!h, col, found:Object.keys(rows).length};
}
function pickColumn(p, col) {
  const n = {};
  for (const k of KEYS) {
    const r = p.rows[k]; if (!r) { n[k] = null; continue; }
    let v = r[col] ?? (r.length === 1 && col === 0 ? r[0] : null);
    // "10g" is easily misread as "109": more than 100 g per 100 g is impossible.
    if (v != null && p.has100 && NUT[k].unit === 'g' && v > 100 && Number.isInteger(v) && v % 10 === 9) v = (v-9)/10;
    n[k] = v == null ? null : Math.round(v*100)/100;
  }
  return n;
}
// Repair lost decimal commas ("3,9" read as 39) and unit letters read as digits ("3,9g" read as 3.98).
// A fix is accepted because the numbers must agree: per-serving = per-100 x serving size, and energy = 4P + 4C + 9F.
function repairLabel(p) {
  const s = p.serving, c0 = p.has100 ? p.col : 0, fixed = [], G = KEYS.filter(k => NUT[k].unit === 'g' && p.rows[k]);
  // If every two-decimal value ends in 8 or 9, those are almost certainly a misread "g".
  const two = G.flatMap(k => p.rows[k]).map(String).filter(t => /\.\d\d$/.test(t)), gg = two.length && two.every(t => /[89]$/.test(t));
  const variants = v => { const t = String(v), o = [[v,0]], cut = /[089]$/.test(t) && t.length > 1;
    if (Number.isInteger(v) && v >= 10) { o.push([v/10,1]); if (cut) { const w = Math.floor(v/10); o.push([w,1.5]); if (w >= 10) o.push([w/10,1.5]); } }
    if (!Number.isInteger(v) && cut) { const g = gg && /\.\d[89]$/.test(t); if (g) o[0][1] = .6; o.push([parseFloat(t.slice(0,-1)), g ? .1 : 1]); } return o; };
  const opt = {};
  for (const k of G) {
    const r = p.rows[k], o = [];
    for (const [a,ca] of variants(r[c0] ?? r[0])) {
      if (p.has100 && a > 100) continue;
      if (r.length > 1 && p.has100 && s) for (const [b,cb] of variants(r[1-c0])) { const e = a*s/100; o.push({a, b, cost:ca + cb*.5 + (Math.abs(e-b) <= (.052 + .052*s/100) ? 0 : 3)}); }
      else o.push({a, b:r[1-c0], cost:ca + (r.length > 1 ? .2 : 0)});
    }
    const best = {}; for (const x of o) if (!best[x.a] || x.cost < best[x.a].cost) best[x.a] = x;
    opt[k] = Object.values(best).sort((x,y) => x.cost-y.cost); if (!opt[k].length) opt[k] = [{a:r[c0] ?? r[0], b:r[1-c0], cost:9}];
  }
  const Er = p.rows.kcal || [], Es = [Er[c0] ?? Er[0] ?? null], one = [{a:null, cost:0}], pick = {};
  if (p.has100 && s && Er[1-c0] && Math.abs(Er[1-c0]*100/s - Es[0]) > Math.max(3, Es[0]*.03)) Es.push(Er[1-c0]*100/s); // the other column can rescue a misread energy value
  let best = null; const fib = opt.fibre?.[0].a || 0;
  for (const P of opt.protein || one) for (const C of opt.carb || one) for (const F of opt.fat || one) for (const E of Es) {
    let cost = P.cost + C.cost + F.cost + (E === Es[0] ? 0 : 2);
    if (E != null && P.a != null && C.a != null && F.a != null) { const est = 4*P.a + 4*C.a + 9*F.a + 2*fib; if (Math.abs(est-E) > Math.max(6, E*.1)) cost += 5; }
    if (!best || cost < best.cost) best = {cost, E, protein:P, carb:C, fat:F};
  }
  for (const k of ['protein','carb','fat']) if (opt[k]) pick[k] = best[k];
  for (const [k,parent] of [['sugar','carb'],['sat','fat'],['fibre',null]]) if (opt[k]) { const lim = parent && pick[parent] ? pick[parent].a + .05 : 100; pick[k] = opt[k].find(x => x.a <= lim) || opt[k][0]; }
  const rows = {...p.rows};
  if (best.E != null && best.E !== Es[0]) { const r = [...Er]; r[c0] = best.E; rows.kcal = r; fixed.push('kcal'); }
  for (const k of G) { const x = pick[k]; if (!x) continue; if (x.a !== (p.rows[k][c0] ?? p.rows[k][0])) fixed.push(k); if (p.rows[k].length > 1) { const r = []; r[c0] = x.a; r[1-c0] = x.b; rows[k] = r; } else rows[k] = [x.a]; }
  return {...p, rows, fixed, cost:best.cost};
}
// Do the energy and the macros agree? Catches most misread digits.
function energyCheck(n) {
  if ([n.kcal, n.protein, n.carb, n.fat].some(v => v == null)) return null;
  const est = 4*n.protein + 4*n.carb + 9*n.fat + 2*(n.fibre || 0);
  return {est:Math.round(est), ok: Math.abs(est - n.kcal) <= Math.max(15, n.kcal*.2)};
}
if (typeof module !== 'undefined') module.exports = {NUTS,KEYS,NUT,num,dkey,dadd,scale,total,unitsFor,calcTargets,parseLabel,pickColumn,repairLabel,energyCheck,fromRow,KJ};

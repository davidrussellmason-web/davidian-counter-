// Pure logic: nutrients, targets, units and label parsing. No screen code here.
const NUTS = [ // key, name, unit, decimals
  ['kcal','Energy','kcal',0],['protein','Protein','g',1],['carb','Carbs','g',1],['sugar','of which sugar','g',1],
  ['fat','Fat','g',1],['sat','of which saturated','g',1],['fibre','Fibre','g',1],['sodium','Sodium','mg',0],
  ['iron','Iron','mg',1],['calcium','Calcium','mg',0],['potassium','Potassium','mg',0],['magnesium','Magnesium','mg',0],['zinc','Zinc','mg',1],
  ['vitA','Vitamin A','µg',0],['vitC','Vitamin C','mg',0],['vitD','Vitamin D','µg',1],['b12','Vitamin B12','µg',1],['folate','Folate (B9)','µg',0],['vitE','Vitamin E','mg',1],
  ['b1','Vitamin B1','mg',1],['b2','Vitamin B2','mg',1],['b3','Vitamin B3','mg',1],['b5','Vitamin B5','mg',1],['b6','Vitamin B6','mg',1],['phos','Phosphorus','mg',0],['iodine','Iodine','µg',0]]; // new ones always go last: food rows are stored in this order
const KEYS = NUTS.map(n => n[0]);
const NUT = Object.fromEntries(NUTS.map(n => [n[0], {name:n[1], unit:n[2], dec:n[3]}]));
const VITS = ['vitA','b1','b2','b3','b5','b6','folate','b12','vitC','vitD','vitE'], MINS = ['calcium','iodine','iron','magnesium','phos','potassium','zinc'], MICROS = [...VITS, ...MINS];
const KJ = 4.184;

const num = s => { const v = parseFloat(String(s ?? '').trim().replace(/\s/g,'').replace(',', '.')); return Number.isFinite(v) && v >= 0 ? v : null; };
const pad = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const dparse = k => { const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d, 12); };
const dadd = (k, n) => { const d = dparse(k); d.setDate(d.getDate()+n); return dkey(d); };

const fromRow = (r, common) => ({id:'u'+r[0], name:r[1], alias:r[2], measures:r[3], per:'g', builtin:true, common,
  n:Object.fromEntries(KEYS.map((k,i) => [k, r[4][i] ?? null]))});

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
    b12: 2.4, folate: 400, vitE: 15, b1: m ? 1.2 : teen ? 1 : 1.1, b2: m ? 1.3 : teen ? 1 : 1.1, b3: m ? 16 : 14, b5: 5, b6: a > 50 ? (m?1.7:1.5) : m ? 1.3 : teen ? 1.2 : 1.3, phos: teen ? 1250 : 700, iodine: 150, water: m ? 2000 : 1600
  };
}

// ---- Nutrition label text -> numbers ----
const LABEL = [
  ['sat', /sat[uvn]?r\w*(\s+[ft]at\w*)?/i, /unsat|mono|poly/i], ['sugar', /(total\s+)?sugars?/i, /polyol|alcohol/i], ['fibre', /(d\w{4,7}\s+)?fi[bh]?(re|er)\w?#?/i],
  ['carb', /car[bh]o\w*/i], ['protein', /\bpr[o0]t\w{1,5}/i], ['fat', /\b[ft]ats?\b|\blipids?\b/i, /sat[uvn]?r|trans|mono|poly/i], ['sodium', /\bs[o0]d\w{1,5}|\bnatrium/i],
  ['iron', /\biron\b/i], ['calcium', /calcium/i], ['potassium', /potassium/i], ['magnesium', /magnesium/i], ['zinc', /\bzinc\b/i],
  ['vitA', /vit(amin|\.)?\s*A\b/i], ['vitC', /vit(amin|\.)?\s*C\b/i], ['vitD', /vit(amin|\.)?\s*D[23]?\b/i], ['vitE', /vit(amin|\.)?\s*E\b/i], ['b1', /(vit(amin|\.)?\s*)?\bB\s*1\b|thiamine?/i], ['b2', /(vit(amin|\.)?\s*)?\bB\s*2\b|riboflavin/i], ['b3', /(vit(amin|\.)?\s*)?\bB\s*3\b|niacin\w*/i], ['b5', /(vit(amin|\.)?\s*)?\bB\s*5\b|pantothen\w*(\s+acid)?/i], ['b6', /(vit(amin|\.)?\s*)?\bB\s*6\b|pyridoxine?/i], ['phos', /phosphor\w*/i], ['iodine', /\biod(ine|ide)\b/i], ['b12', /(vit(amin|\.)?\s*)?B\s*[1Il]2\b/i], ['folate', /folate|folic\s*acid/i]];

function numbersIn(s) {
  s = s.replace(/\([^)\d]*\)|\([^)]*\)/g, ' ').replace(/(\d)[oO](?=[\d.,\s]|$)/g, '$10').replace(/\b[oO](?=[.,]\d)/g, '0').replace(/(\d)\s*([.,])\s*(?=\d)/g, '$1$2')
       .replace(/per\s*100\s*(g|ml)/gi, ' ').replace(/\d+([.,]\d+)?\s*%/g, ' ')
       .replace(/(^|[^\d.,])0(\d{1,2})(?![\d.,])/g, '$10.$2'); // "05" is always "0,5" with a lost comma
  return (s.match(/\d+(?:[.,]\d+)?/g) || []).map(x => parseFloat(x.replace(',', '.')));
}
function parseLabel(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean), rows = {}; let all = lines.join('\n');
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
  all = all.replace(/\b(p[eo]r)\s*100\s*[49q]\b/gi, 'per 100 g'); // a "g" misread as 4, 9 or q
  const h = all.match(/100\s*(g|ml)\b/i);
  const sv = [...all.matchAll(/(?:serving|portion)(?:\s*size)?[^\d\n]{0,25}(\d+(?:[.,]\d+)?)\s*(g|ml)\b/gi)].find(m => num(m[1]) !== 100) || [...all.matchAll(/per\s+(\d+(?:[.,]\d+)?)\s*(g|ml)\b/gi)].find(m => num(m[1]) !== 100)
    || [...all.matchAll(/(\d+(?:[.,]\d+)?)\s*(g|ml)\s*(?:serving|portion)/gi)][0];
  const per = (h ? h[1] : sv ? sv[2] : 'g').toLowerCase();
  const head = all.replace(/(single\s+)?(serving|portion)\s+s\w{1,4}\W*\d+([.,]\d+)?\s*(g|ml)/gi, '').split('\n').find(l => /100\s*(g|ml)/i.test(l) && /serv|portion|per\s+(?!100)\d/i.test(l));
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
  const s = p.serving, c0 = p.has100 ? p.col : 0, fixed = [], unsure = [], G = KEYS.filter(k => NUT[k].unit === 'g' && p.rows[k]);
  // If every two-decimal value ends in 8 or 9, those are almost certainly a misread "g".
  const two = G.flatMap(k => p.rows[k]).map(String).filter(t => /\.\d\d$/.test(t)), gg = two.length && two.every(t => /[89]$/.test(t));
  // Labels that round to whole grams need a looser match between the two columns.
  const whole = !G.flatMap(k => p.rows[k]).some(v => !Number.isInteger(v)), fits = (a, b) => Math.abs(a*s/100 - b) <= (whole ? .55 : .052) + .052*s/100;
  const variants = v => { const t = String(v), o = [[v,0]], cut = /[089]$/.test(t) && t.length > 1;
    if (Number.isInteger(v) && v > 0 && v < 10) o.push([v/10, 1.2]);
    if (Number.isInteger(v) && v >= 10) { o.push([v/10,1]); if (cut) { const w = Math.floor(v/10); o.push([w,1.5]); if (w >= 10) o.push([w/10,1.5]); } }
    if (!Number.isInteger(v) && cut) { const g = gg && /\.\d[89]$/.test(t); if (g) o[0][1] = .6; o.push([parseFloat(t.slice(0,-1)), g ? .1 : 1]); } return o; };
  const opt = {};
  for (const k of G) {
    const r = p.rows[k], o = [];
    for (const [a,ca] of variants(r[c0] ?? r[0])) {
      if (p.has100 && a > 100) continue;
      if (r.length > 1 && p.has100 && s) for (const [b,cb] of variants(r[1-c0])) o.push({a, b, cost:ca + cb*.5 + (fits(a, b) ? 0 : 3)});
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
  const lost = ['protein','carb','fat'].some(k => pick[k] && Math.abs(pick[k].a*10 - (p.rows[k][c0] ?? p.rows[k][0])) < .001 && pick[k].a);
  for (const [k,parent] of [['sugar','carb'],['sat','fat'],['fibre',null]]) if (opt[k]) { const lim = parent && pick[parent] ? pick[parent].a + .05 : 100; pick[k] = opt[k].find(x => x.a <= lim) || opt[k][0];
    // "31 | 12" and "3,1 | 1,2" both agree. If this photo lost commas elsewhere, it most likely lost this one too, but say so.
    const x = pick[k], alt = lost && Number.isInteger(x.a) && x.a >= 10 && opt[k].find(o => Math.abs(o.a - x.a/10) < .001 && o.cost < 3); if (alt) { pick[k] = alt; unsure.push(k); } }
  const rows = {...p.rows};
  if (best.E != null && best.E !== Es[0]) { const r = [...Er]; r[c0] = best.E; rows.kcal = r; fixed.push('kcal'); }
  for (const k of G) { const x = pick[k]; if (!x) continue; if (x.a !== (p.rows[k][c0] ?? p.rows[k][0])) fixed.push(k); if (p.rows[k].length > 1) { const r = []; r[c0] = x.a; r[1-c0] = x.b; rows[k] = r; } else rows[k] = [x.a]; }
  // Point out values the label itself can't confirm, so they get checked first.
  const two2 = p.has100 && s && KEYS.filter(k => p.rows[k]?.length > 1).length >= 3;
  if (two2) for (const k of KEYS) { const r = p.rows[k]; if (!r) continue;
    if (r.length === 1 || (pick[k] ? pick[k].cost >= 3 : k !== 'kcal' && Math.abs(r[c0]*s/100 - r[1-c0]) > Math.max(1.1, r[1-c0]*.06))) unsure.push(k); }
  const n = pickColumn({...p, rows}, p.col), chk = energyCheck(n);
  if (!chk) unsure.push(...KEYS.filter(k => n[k] != null)); else if (!chk.ok) unsure.push('kcal','protein','carb','fat');
  return {...p, rows, fixed, unsure:[...new Set(unsure)], cost:best.cost};
}
// Join several readings of the same label: for each nutrient, keep the reading whose two columns agree, then the most common one.
function mergeReads(ps) {
  const most = f => { const c = new Map(); for (const p of ps) { const v = f(p); if (v != null) c.set(v, (c.get(v) || 0) + 1); } return [...c].sort((a, b) => b[1]-a[1])[0]?.[0] ?? null; };
  const has100 = ps.some(p => p.has100), serving = most(p => p.serving), col = most(p => p.has100 ? p.col : null) ?? 0, per = most(p => p.per) || 'g', rows = {};
  for (const k of KEYS) {
    const rs = ps.map(p => p.rows[k]).filter(Boolean); if (!rs.length) continue;
    const rank = r => { let v = rs.filter(x => String(x) === String(r)).length*.5; if (has100 && serving) { if (r.length > 1) { v += 2; const e = r[col]*serving/100, b = r[1-col], near = (x, y) => Math.abs(x-y) <= Math.max(.12, y*.02); if (near(e, b)) v += 4; else if ([10,.1].some(m => near(e*m, b)) || near(e/10, b/10)) v += 2; } if (r.length > 2) v -= 1; } if (r.some(x => !Number.isInteger(x))) v += .4; return v; };
    rows[k] = rs.map(r => [rank(r), r]).sort((a, b) => b[0]-a[0])[0][1];
  }
  return {rows, per, serving, has100, col, found:Object.keys(rows).length};
}
// Do the energy and the macros agree? Catches most misread digits.
function energyCheck(n) {
  if ([n.kcal, n.protein, n.carb, n.fat].some(v => v == null)) return null;
  const est = 4*n.protein + 4*n.carb + 9*n.fat + 2*(n.fibre || 0);
  return {est:Math.round(est), ok: Math.abs(est - n.kcal) <= Math.max(15, n.kcal*.2)};
}
if (typeof module !== 'undefined') module.exports = {NUTS,KEYS,NUT,num,dkey,dadd,scale,total,unitsFor,calcTargets,parseLabel,pickColumn,repairLabel,mergeReads,energyCheck,fromRow,KJ};

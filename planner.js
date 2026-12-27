// Kitchen stock, recipe suggestions, week plan and shopping list.
'use strict';
let ptab = 'plan', rfilter = 'All', rquick = false, rhave = false;
let recCache = {};
function allRecipes() { const key = diet().join() + '|' + Object.values(S.recipes).map(r => r.id + r.t).join(); if (recCache.key !== key) recCache = {key, v:Object.fromEntries(Object.entries({...RECIPES, ...S.recipes}).map(([k, r]) => [k, dietRecipe(r)]))}; return recCache.v; }
const prefs = () => ({tools:{}, avoid:[], ...(S.kv.kitchen || {})});
const savePrefs = o => put('kv', {...prefs(), ...o, id:'kitchen'});
const rate = id => S.kv.ratings?.v?.[id] || {like:0, made:0};
const setRate = (id, o) => put('kv', {id:'ratings', v:{...(S.kv.ratings?.v || {}), [id]:{...rate(id), ...o}}});

// ----- Amounts -----
const FR = {0.25:'¼', 0.5:'½', 0.75:'¾'};
const qty = v => { v = Math.round(v*4)/4; const w = Math.floor(v), f = FR[v-w] || ''; return (w || !f ? w : '') + f; };
const plural = (u, n) => n <= 1 ? u : /(o|x|sh)$/.test(u) ? u + 'es' : u.endsWith('s') ? u : u + 's';
function amt(key, g) {
  const i = ING[key], n = g/i.gu;
  if (i.basic) return i.unit === 'ml' ? (n < 12 ? `${qty(Math.max(.5, n/5))} tsp` : `${qty(n/15)} tbsp`) : n < 1.2 ? 'a pinch' : n < 12 ? `${qty(Math.max(.5, n/(key === 'stock' ? 4 : key === 'salt' ? 5 : 2.5)))} ${key === 'stock' ? plural('cube', n/4) : 'tsp'}` : `${qty(n/15)} tbsp`;
  if (i.unit === 'g' || i.unit === 'ml') return n >= 1000 ? `${Math.round(n/50)/20} ${i.unit === 'g' ? 'kg' : 'litres'}` : `${n < 20 ? Math.round(n) : Math.round(n/5)*5} ${i.unit}`;
  const r = Math.max(.25, Math.round(n*4)/4); return `${qty(r)} ${plural(i.unit, r)}`;
}
const stockOf = k => S.pantry[k] ? (ING[k].basic ? Infinity : S.pantry[k].g) : 0;
const usedIng = () => { const s = new Set(); for (const r of Object.values(allRecipes())) if (fitsDiet(r)) r.ing.forEach(([k]) => s.add(k)); return Object.keys(ING).filter(k => (s.has(k) && ingOK(k)) || S.pantry[k]); };
const nutCache = new Map();
function recipeN(r) { // nutrients per portion
  const key = r.id + (r.t || ''); if (nutCache.has(key)) return nutCache.get(key);
  const t = total(r.ing.map(([k, g]) => scale((foodById(ING[k].food) || ING[k]).n || {}, g/100))), n = Object.fromEntries(KEYS.map(k => [k, t.miss[k] === t.count ? null : t.sum[k]/r.portions]));
  nutCache.set(key, n); return n;
}
async function takeStock(r, portions) {
  for (const [k, g] of r.ing) { const p = S.pantry[k]; if (!p || ING[k].basic) continue; const left = p.g - g*portions/r.portions; left < ING[k].gu*(ING[k].gu > 1 ? .2 : 5) ? await del('pantry', k) : await put('pantry', {...p, g:left}); }
}
const ageLeft = k => { const p = S.pantry[k]; return p ? ING[k].days - Math.round((dparse(dkey(new Date())) - dparse(p.d))/864e5) : 99; };

// ----- Suggestions -----
const SHARE = {Breakfast:.25, Lunch:.3, Supper:.35, Snacks:.1};
const okTools = r => r.tools.every(t => prefs().tools[t] !== false);
// "mac and cheese" blocks a dish named macaroni cheese; "brussels sprouts" blocks any recipe that contains them.
const hitWord = (text, phrase) => { const t = words(text).map(stem), p = words(phrase).map(stem).filter(w => !['and','with','the'].includes(w)); return p.length > 0 && p.every(w => t.some(x => x.startsWith(w) || (x.length > 4 && w.startsWith(x)))); };
const disliked = r => (prefs().dislikes || []).find(d => hitWord(r.name, d) || namesOf(r).some(n => hitWord(n, d)));
const loved = r => (prefs().loves || []).some(d => hitWord(r.name, d));
const okFood = r => !r.ing.some(([k]) => prefs().avoid.includes(k)) && !disliked(r);
const mins = r => r.prep + r.cook;
function haveOf(r, stock = stockOf, factor = 1) { const main = r.ing.filter(([k]) => !ING[k].basic), got = main.filter(([k, g]) => stock(k) >= g*factor*.95); return {got:got.length, of:main.length, miss:main.filter(x => !got.includes(x)).map(x => x[0])}; }
function scoreOf(r, meal, stock, used = {}) {
  const h = haveOf(r, stock), rt = rate(r.id), n = recipeN(r), T = targets(), want = T.kcal*SHARE[meal || r.meals[0]];
  const fit = 1 - Math.min(1, Math.abs(Math.log(Math.max(1, n.kcal)/want))/.9), prot = Math.min(1, (n.protein/n.kcal)/(T.protein/T.kcal*1.1));
  const soon = r.ing.some(([k]) => S.pantry[k] && !ING[k].basic && ageLeft(k) <= 2) ? 8 : 0;
  return 45*h.got/Math.max(1, h.of) + 18*fit + 12*prot + (rt.like > 0 ? 14 : 0) + (loved(r) ? 11 : 0) + Math.min(6, rt.made*2) + soon - (used[r.id] || 0)*30;
}
const candidates = (meal, max = 999) => Object.values(allRecipes()).filter(r => (!meal || r.meals.includes(meal)) && okTools(r) && okFood(r) && fitsDiet(r) && rate(r.id).like >= 0 && mins(r) <= max);
const why = r => { const h = haveOf(r), rt = rate(r.id); return h.got === h.of ? 'You have everything' : h.got ? `You have ${h.got} of ${h.of} ingredients` : rt.like > 0 ? 'You liked this' : loved(r) ? 'One of your favourites' : `${h.of} ingredients to buy`; };

// ----- Plan -----
const runs = () => Object.values(S.plan).filter(p => allRecipes()[p.recipe]);
const planFor = (d, m) => runs().find(p => p.meal === m && p.dates.includes(d));
const planN = p => scale(recipeN(allRecipes()[p.recipe]), p.mult);
const multFor = (r, meal) => Math.max(.75, Math.min(1.5, Math.round(targets().kcal*SHARE[meal]/recipeN(r).kcal*4)/4));
function cookDay(r, meal, first) { const t = dkey(new Date()), eve = dadd(first, -1); return meal !== 'Supper' && r.keep > 0 && mins(r) > 0 && eve >= t ? eve : first; }
const maxRun = (r, meal) => r.keep === 0 ? 1 : meal === 'Supper' ? 2 : Math.min(r.keep, meal === 'Snacks' ? 4 : 3);
const mkRun = (r, meal, dates, people) => ({id:uid(), recipe:r.id, meal, dates, cook:cookDay(r, meal, dates[0]), mult:multFor(r, meal), people, cooked:false, eaten:[]});
const cookPortions = p => p.mult*p.people*p.dates.length;
const popt = () => ({meals:['Breakfast','Lunch','Supper'], days:5, start:0, people:1, max:45, shops:1, ...(S.kv.planopt?.v || {})});
const packed = d => (prefs().packDays || []).includes(dparse(d).getDay());
// Which days to cook on: n sessions spread evenly over each week, starting on the first day.
function sessionDays(days, n) { if (!n) return []; const s = new Set(); for (let w = 0; w < days.length; w += 7) { const len = Math.min(7, days.length - w), k = Math.min(n, Math.ceil(len/2)); for (let i = 0; i < k; i++) s.add(days[w + Math.round(i*len/k)]); } return [...s].filter(Boolean); }
const QUICK = 15;
async function autoPlan(o) {
  const P = prefs(), first = dadd(dkey(new Date()), o.start), days = Array.from({length:o.days}, (_, i) => dadd(first, i)), virt = {}, stock = k => virt[k] ?? stockOf(k), used = {}, made = [], ses = sessionDays(days, P.sessions || 0), cap1 = P.sessMax || 75, load = {};
  let treats = P.treats == null ? 99 : Math.max(1, Math.round(P.treats*o.days/7)); if (P.treats === 0) treats = 0;
  for (const p of runs()) if (!p.cooked && !p.dates.some(d => days.includes(d) && o.meals.includes(p.meal))) for (const [k, g] of allRecipes()[p.recipe].ing) virt[k] = Math.max(0, stock(k) - g*cookPortions(p)/allRecipes()[p.recipe].portions);
  // Suppers first, because they fill the cooking sessions.
  for (const meal of ['Supper','Lunch','Breakfast','Snacks'].filter(m => o.meals.includes(m))) {
    const free = days.filter(d => !planFor(d, meal)?.cooked && !entries(d).some(e => e.meal === meal && e.plan)), pool = candidates(meal, o.max); if (!pool.length) continue; let last = null;
    for (let i = 0; i < free.length;) {
      const d = free[i], wk = dparse(d).getDay(), box = meal === 'Lunch' && packed(d); let opts = [];
      for (const r of pool) {
        if (box && !r.cold) continue; if (r.treat && treats < 1) continue; if (r.treat && P.treats != null && ![5,6,0].includes(wk) && o.days >= 5) continue;
        if (meal === 'Breakfast' && P.fastB && mins(r) > 5) continue;
        let lim = meal === 'Lunch' ? Math.min(maxRun(r, meal), P.lunchRep || 3) : maxRun(r, meal), cook = cookDay(r, meal, d), n = 1, sess = false, bonus = 0;
        if (ses.length && mins(r) > QUICK) {
          const s = ses.filter(x => meal === 'Supper' ? x <= d : x < d).pop(); if (!s || (s !== d && r.keep === 0)) continue;
          const age = x => Math.round((dparse(x) - dparse(s))/864e5); if (age(d) > r.keep || (load[s] || 0) + mins(r) > cap1) continue;
          cook = s; sess = true; const next = ses.find(x => x > s); if (r.treat && age(d) > 1) continue;
          while (n < lim && free[i+n] === dadd(d, n) && age(free[i+n]) <= r.keep && !(meal === 'Supper' ? next && free[i+n] >= next : next && free[i+n] > next) && !(meal === 'Lunch' && packed(free[i+n]) && !r.cold)) n++;
          bonus = 7*(n-1) + 5;
        } else { if (ses.includes(cook) && mins(r) && (load[cook] || 0) + mins(r) > cap1) continue; while (n < lim && free[i+n] === dadd(d, n) && !(meal === 'Lunch' && packed(free[i+n]) && !r.cold)) n++; }
        opts.push([scoreOf(r, meal, stock, used) - (r.id === last ? 40 : 0) + bonus - 6.5*r.ing.filter(([k]) => stock(k) <= 0).length + Math.random()*9, r, n, cook, sess]);
      }
      if (!opts.length) opts = (box && pool.some(r => r.cold) ? pool.filter(r => r.cold) : pool).filter(r => !r.treat || treats > 0).map(r => [-mins(r) - (used[r.id] || 0)*15 + Math.random()*5, r, 1, cookDay(r, meal, d), false]);
      if (!opts.length) { i++; continue; }
      const [, r, n, cook, sess] = opts.sort((a, b) => b[0]-a[0])[0], p = {...mkRun(r, meal, free.slice(i, i+n), o.people), cook};
      made.push(p); used[r.id] = (used[r.id] || 0)+1; last = r.id; i += n; load[cook] = (load[cook] || 0) + mins(r); if (r.treat) treats--;
      // Leftovers from a pack you'd have to buy count as stock, so the next recipes use them up and the shopping list stays short.
      for (const [k, g] of r.ing) { if (ING[k].basic) { virt[k] = Infinity; continue; } const need = g*cookPortions(p)/r.portions, h = stock(k); virt[k] = h >= need ? h - need : h + buyG({k, g:need - h}) - need; }
    }
  }
  const short = o.meals.filter(m => !candidates(m, o.max).length); if (made.length && short.length) toast(`No ${short.join(' or ').toLowerCase()} recipe fits`);
  await clearPlan(days, o.meals); for (const p of made) await put('plan', p); await put('kv', {id:'ticks', v:{}}); return made.length;
}
// Take days out of the plan, keeping anything already cooked.
async function clearPlan(days, meals) { for (const p of runs()) { if (p.cooked || !meals.includes(p.meal)) continue; const keep = p.dates.filter(d => !days.includes(d)); if (keep.length === p.dates.length) continue; keep.length ? await put('plan', {...p, dates:keep}) : await del('plan', p.id); } }
async function setMeal(d, meal, r) { const o = planFor(d, meal); if (o) { const keep = o.dates.filter(x => x !== d); keep.length ? await put('plan', {...o, dates:keep}) : await del('plan', o.id); } if (r) await put('plan', mkRun(r, meal, [d], popt().people)); }
async function markCooked(p) { if (p.cooked) return; await takeStock(allRecipes()[p.recipe], cookPortions(p)); await put('plan', {...p, cooked:true}); await setRate(p.recipe, {made:rate(p.recipe).made+1}); }

// ----- Shopping -----
// With the Sabbath setting on, shopping never lands on Saturday.
const noSat = d => prefs().sabbath && dparse(d).getDay() === 6 ? dadd(d, -1) : d;
function shopping() {
  const o = popt(), today = dkey(new Date()), todo = runs().filter(p => !p.cooked && p.dates[p.dates.length-1] >= today).sort((a, b) => a.cook < b.cook ? -1 : 1), left = {}, out = {}, d2 = S.kv.planopt?.second;
  const second = o.shops === 2 && d2 && noSat(d2) > today ? noSat(d2) : null;
  for (const p of todo) { const r = allRecipes()[p.recipe], when = p.cook < today ? today : p.cook;
    for (const [k, g] of r.ing) { let need = g*cookPortions(p)/r.portions; if (!(k in left)) left[k] = stockOf(k); if (ING[k].basic) { if (left[k]) continue; need = 1; } else { const t = Math.min(left[k], need); left[k] -= t; need -= t; if (need < ING[k].gu*(ING[k].gu > 1 ? .1 : 3)) continue; }
      const wait = Math.round((dparse(when) - dparse(today))/864e5), slot = second && when >= second && wait > Math.min(ING[k].days, 3) && ING[k].days < 15 ? 1 : 0, id = k + '@' + slot, x = out[id] ||= {id, k, slot, g:0, late:0, for:new Set()};
      x.g += need; x.for.add(r.name); const gap = slot ? Math.round((dparse(when) - dparse(second))/864e5) : wait; if (gap > ING[k].days) x.late = 1; } }
  return {items:Object.values(out), days:[today, second]};
}
const COUNTED = k => !['g','ml'].includes(ING[k].unit) && ING[k].pack === 'each';
function buyText(x) { const i = ING[x.k]; if (i.basic) return i.pack; if (i.loose) return amt(x.k, Math.ceil(x.g/10)*10); if (COUNTED(x.k)) { const n = Math.max(1, Math.ceil(x.g/i.gu - .05)); return `${n} ${plural(i.unit, n)}`; } const n = Math.max(1, Math.ceil(x.g/i.packG - .05)); return n === 1 ? i.pack : `${n} × ${i.pack}`; }
const buyG = x => { const i = ING[x.k]; return i.basic ? 1 : i.loose ? Math.ceil(x.g/10)*10 : COUNTED(x.k) ? Math.max(1, Math.ceil(x.g/i.gu - .05))*i.gu : Math.max(1, Math.ceil(x.g/i.packG - .05))*i.packG; };
const FREEZES = ['chick','thigh','mince','bread','wrap'];

// ----- Screens -----
const cap = s => s[0].toUpperCase() + s.slice(1);
const dshort = d => dparse(d).toLocaleDateString('en-ZA', {weekday:'long', day:'numeric', month:'short'});
const near = d => d === dkey(new Date()) ? 'Today' : d === dadd(dkey(new Date()), 1) ? 'Tomorrow' : dshort(d);
const timeText = r => mins(r) ? `${mins(r)} min` : 'No cooking';
function vPlan() {
  const seg = [['plan','Plan'],['shop','Shopping'],['kitchen','Kitchen'],['recipes','Recipes']].map(([k, l]) => `<button data-a="ptab" data-v="${k}" aria-pressed="${ptab === k}">${l}</button>`).join('');
  return `${head('Meal planner', {plan:'What to cook and eat', shop:'What to buy, how much and when', kitchen:'What you have at home', recipes:'Ideas ranked for you'}[ptab])}<div class="seg four">${seg}</div>${{plan:pvPlan, shop:pvShop, kitchen:pvKitchen, recipes:pvRecipes}[ptab]()}`;
}
const rtile = r => `<span class="tile">${r.pic ? `<img src="${esc(r.pic)}" alt="">` : esc(r.icon)}</span>`;
const recRow = (r, a, extra = '') => `<button class="item" data-a="${a}" data-id="${esc(r.id)}" ${extra}>${rtile(r)}<span class="grow"><b>${esc(r.name)}</b><span class="small">${timeText(r)}, ${Math.round(recipeN(r).kcal)} kcal, ${Math.round(recipeN(r).protein)} g protein</span><span class="small has">${why(r)}</span></span></button>`;
function pvPlan() {
  const today = dkey(new Date()), rs = runs(), dates = [...new Set(rs.flatMap(p => p.dates))].filter(d => d >= today).sort(), T = targets();
  if (!dates.length) return `<section class="card stack" style="text-align:center;justify-items:center;padding:28px 20px"><span style="font-size:64px;line-height:1">🗓️</span><h2>Plan your meals</h2><p class="mute">${Object.keys(S.pantry).length ? 'Meals are chosen from what you have, what you like and your daily targets.' : 'First answer a few yes or no questions about what is in your kitchen. Then meals are chosen to use it up.'}</p>${Object.keys(S.pantry).length ? '' : '<button class="btn wide" data-a="quiz" data-v="full">Check my kitchen</button>'}<button class="btn ${Object.keys(S.pantry).length ? '' : 'alt'} wide" data-a="planSetup">Make a plan</button></section>`;
  const cook = rs.filter(p => !p.cooked && mins(allRecipes()[p.recipe]) > 0 && p.dates[p.dates.length-1] >= today && allRecipes()[p.recipe].keep > 0).sort((a, b) => a.cook < b.cook ? -1 : 1), days = [...new Set(cook.map(p => p.cook < today ? today : p.cook))];
  const off = rs.filter(p => !p.cooked && p.dates.at(-1) >= today && !fitsDiet(allRecipes()[p.recipe]));
  return `${off.length ? `<p class="note">${off.length} planned meal${off.length === 1 ? ' doesn\'t' : 's don\'t'} fit your diet: ${off.map(p => esc(allRecipes()[p.recipe].name)).join(', ')}. Swap ${off.length === 1 ? 'it' : 'them'} or remake the plan.</p>` : ''}<div class="two"><button class="btn alt" data-a="planSetup">Remake the plan</button><button class="btn alt" data-a="calOpen">Calendar reminders</button></div>
  ${cook.length ? `<section class="card stack"><h2>Prep schedule</h2>${days.map(d => { const c = cook.filter(p => (p.cook < today ? today : p.cook) === d); return `<div><div class="row sp"><h3>${near(d)}</h3><span class="small">about ${c.reduce((a, p) => a + mins(allRecipes()[p.recipe]), 0)} min</span></div><div class="list">${c.map(p => { const r = allRecipes()[p.recipe]; return `<div class="item"><button class="row grow" style="text-align:left" data-a="openRun" data-id="${p.id}">${rtile(r)}<span class="grow"><b>${esc(r.name)}</b><span class="small">${qty(cookPortions(p))} portion${cookPortions(p) > 1 ? 's' : ''} for ${p.meal.toLowerCase()}${p.dates.length > 1 ? `, ${p.dates.map(x => dparse(x).toLocaleDateString('en-ZA', {weekday:'short'})).join(', ')}` : ` on ${dparse(p.dates[0]).toLocaleDateString('en-ZA', {weekday:'long'})}`}</span></span></button><button class="pill" data-a="cookedRun" data-id="${p.id}">Cooked</button></div>`; }).join('')}</div></div>`; }).join('')}</section>` : ''}
  ${dates.map(d => { const ps = MEALS.map(m => [m, planFor(d, m)]), k = ps.reduce((a, [, p]) => a + (p ? planN(p).kcal : 0), 0), pr = ps.reduce((a, [, p]) => a + (p ? planN(p).protein : 0), 0); return `<section class="card"><div class="row sp"><h2>${near(d)}</h2><span class="small">${Math.round(k).toLocaleString('en-ZA')} of ${T.kcal.toLocaleString('en-ZA')} kcal</span></div><div style="margin:8px 0 4px">${bar(k, T.kcal, 'orange', 'Planned calories')}</div><span class="small">${Math.round(pr)} of ${T.protein} g protein planned</span>
    <div class="list">${ps.filter(x => x[1]).map(([m, p]) => { const r = allRecipes()[p.recipe], done = p.eaten.includes(d); return `<div class="item"><button class="row grow" style="text-align:left" data-a="openRun" data-id="${p.id}">${rtile(r)}<span class="grow"><b>${esc(r.name)}</b><span class="small">${m}, ${qty(p.mult)} portion${p.mult > 1 ? 's' : ''}, ${Math.round(planN(p).kcal)} kcal</span></span></button>${done ? '<span class="small">Eaten</span>' : `<button class="ic" data-a="swap" data-d="${d}" data-m="${m}" aria-label="Swap ${m}">${ic('swap')}</button>${d <= today ? `<button class="pill" data-a="eatPlan" data-id="${p.id}" data-d="${d}">Ate it</button>` : ''}`}</div>`; }).join('')}</div>
    ${ps.some(x => !x[1]) ? `<div class="row" style="flex-wrap:wrap;gap:4px 14px">${ps.filter(x => !x[1]).map(([m]) => `<button class="txt" data-a="swap" data-d="${d}" data-m="${m}">+ ${m}</button>`).join('')}</div>` : ''}</section>`; }).join('')}`;
}
function shopTitle(first, today) {
  const sat = prefs().sabbath && dparse(today).getDay() === 6, by = first && first > today ? noSat(first) : today;
  if (sat) return 'Shop on Sunday'; if (by <= today) return 'Shop today'; const fri = prefs().sabbath && dparse(by).getDay() === 5 && by !== first;
  return `Shop by ${by === dadd(today, 1) ? 'tomorrow' : dshort(by)}${fri ? ', before sunset' : ''}`;
}
function pvShop() {
  const {items, days} = shopping(), first = runs().filter(p => !p.cooked).map(p => p.cook).sort()[0], tk = S.kv.ticks?.v || {}, ex = S.kv.extra?.v || [], n = items.filter(x => tk[x.id]).length;
  const row = x => { const i = ING[x.k]; return `<button class="item tick" role="checkbox" aria-checked="${!!tk[x.id]}" data-a="tick" data-id="${x.id}"><span class="box"></span><span class="tile">${i.icon}</span><span class="grow"><b>${cap(i.name)}</b><span class="small">${i.basic ? `For ${[...x.for].slice(0, 2).join(', ')}` : `Need ${amt(x.k, /^(egg|clove|slice|wrap)$/.test(ING[x.k].unit) ? Math.ceil(x.g/ING[x.k].gu - .05)*ING[x.k].gu : x.g)}`}${x.late ? (FREEZES.includes(x.k) ? '. Freeze it until the day before you cook' : '. Buy this closer to the day') : ''}</span></span><span class="k">${buyText(x)}</span></button>`; };
  const list = s => PLACES.map(p => { const l = items.filter(x => x.slot === s && ING[x.k].place === p); return l.length ? `<h3 style="margin-top:12px">${p === 'Basics' ? 'Basics you may need' : p}</h3><div class="list">${l.map(row).join('')}</div>` : ''; }).join('');
  return `${!items.length ? `<section class="card stack" style="text-align:center;justify-items:center;padding:28px 20px"><span style="font-size:64px;line-height:1">🛒</span><h2>${runs().some(p => !p.cooked) ? 'You have everything you need' : 'Nothing to buy yet'}</h2><p class="mute">${runs().some(p => !p.cooked) ? 'Your kitchen covers the whole plan.' : 'Make a meal plan and the list fills itself in, minus what you already have.'}</p>${runs().some(p => !p.cooked) ? '' : '<button class="btn wide" data-a="planSetup">Make a plan</button>'}</section>` : [0, 1].filter(s => items.some(x => x.slot === s)).map(s => `<section class="card"><div class="row sp"><h2>${s ? `Shop on ${dshort(days[1])}` : shopTitle(first, days[0])}</h2><span class="small">${items.filter(x => x.slot === s).length} items</span></div>${list(s)}</section>`).join('')}
  <section class="card stack"><h2>Other things to buy</h2>${ex.length ? `<div class="list">${ex.map((x, i) => `<div class="item"><button class="row grow tick" role="checkbox" aria-checked="${!!x.done}" data-a="xtick" data-i="${i}" style="text-align:left"><span class="box"></span><b class="grow">${esc(x.t)}</b></button><button class="ic" data-a="xdel" data-i="${i}" aria-label="Remove ${esc(x.t)}">${ic('x')}</button></div>`).join('')}</div>` : ''}<div class="row"><input type="text" id="x-new" placeholder="For example, dish soap" aria-label="Add an item"><button class="btn alt" data-a="xadd">Add</button></div></section>
  ${n ? `<button class="btn wide" data-a="putAway">Put ${n} ticked item${n === 1 ? '' : 's'} in my kitchen</button>` : ''}${items.length || ex.length ? `<button class="btn alt wide" data-a="shareList">Share the list</button>` : ''}${items.length ? '<p class="small">Pack sizes are common ones. If your shop has another size, use the amount you need as a guide.</p>' : ''}`;
}
function pvKitchen() {
  const have = Object.keys(S.pantry).filter(k => ING[k]), soon = have.filter(k => !ING[k].basic && ageLeft(k) <= 2), av = prefs().avoid;
  return `<section class="card stack"><h2>${have.length ? 'Keep it up to date' : 'What do you have?'}</h2><p class="mute">Answer yes or no, and how much. You can stop at any time.</p>${have.length ? `<button class="btn wide" data-a="quiz" data-v="quick">Quick check</button><button class="btn alt wide" data-a="quiz" data-v="full">Go through everything</button>` : `<button class="btn wide" data-a="quiz" data-v="full">Start</button>`}</section>
  ${soon.length ? `<p class="note">Use soon: ${soon.map(k => ING[k].name).join(', ')}. Check them before you eat them.</p>` : ''}
  ${PLACES.map(p => { const l = have.filter(k => ING[k].place === p); return l.length ? `<section class="card"><h2>${p}</h2>${p === 'Basics' ? `<div class="chips" style="margin-top:10px">${l.map(k => `<button data-a="ask1" data-id="${k}">${ING[k].icon} ${ING[k].name}</button>`).join('')}</div>` : `<div class="list">${l.map(k => `<button class="item" data-a="ask1" data-id="${k}"><span class="tile">${ING[k].icon}</span><b class="grow">${cap(ING[k].name)}</b><span class="k">${amt(k, S.pantry[k].g)}</span></button>`).join('')}</div>`}</section>` : ''; }).join('')}
  <button class="btn alt wide" data-a="addStock">Add something</button>${dietCard()}
  <section class="card stack"><h2>Tools and foods to avoid</h2><p class="small">Recipes that need a tool you don't have, or use a food you avoid, are left out.</p><div class="chips">${Object.entries(TOOLS).map(([k, [e, n]]) => `<button data-a="tool" data-id="${k}" aria-pressed="${prefs().tools[k] !== false}">${e} ${cap(n.replace(/^an? /, ''))}</button>`).join('')}</div><button class="btn alt" data-a="avoid">${av.length ? `Avoiding: ${av.map(k => ING[k]?.name).join(', ')}` : 'Choose foods to avoid'}</button></section>`;
}
function pvRecipes() {
  const l = candidates(rfilter === 'All' ? null : rfilter, rquick ? 20 : 999).filter(r => !rhave || haveOf(r).miss.length === 0).map(r => [scoreOf(r, rfilter === 'All' ? null : rfilter, stockOf), r]).sort((a, b) => b[0]-a[0]).map(x => x[1]), no = Object.values(allRecipes()).filter(r => rate(r.id).like < 0);
  return `<button class="web" data-a="mdFindOpen">${ic('globe')}Find recipes online</button><div class="chips">${['All', ...MEALS].map(m => `<button data-a="rf" data-v="${m}" aria-pressed="${rfilter === m}">${m}</button>`).join('')}<button data-a="rq" aria-pressed="${rquick}">20 min or less</button><button data-a="rh" aria-pressed="${rhave}">I have everything</button></div>
  ${l.length ? `<div class="card list" style="padding:4px 14px">${l.map(r => recRow(r, 'openRec')).join('')}</div>` : `<p class="mute">Nothing matches. ${rhave ? 'Turn off “I have everything” to see what you could make with a few extras.' : 'Try another filter.'}</p>`}
  <button class="btn alt wide" data-a="newRec">Add my own recipe</button>${no.length ? `<details><summary>Hidden recipes (${no.length})</summary><div class="card list" style="padding:4px 14px">${no.map(r => recRow(r, 'openRec')).join('')}</div></details>` : ''}`;
}

// ----- Kitchen questions -----
const PLACE_NAME = {Basics:'the basics', Fridge:'the fridge', Vegetables:'the vegetables', Fruit:'the fruit', Freezer:'the freezer', Cupboard:'the cupboard'};
function quizList(mode) {
  if (mode === 'full') return [['many', 'tools'], ...usedIng().filter(k => !ING[k].basic).map(k => ['food', k]), ['many', 'basics']];
  const s = new Set(Object.keys(S.pantry).filter(k => ING[k] && !ING[k].basic)); for (const p of runs()) if (!p.cooked) allRecipes()[p.recipe].ing.forEach(([k]) => !ING[k].basic && s.add(k)); return usedIng().filter(k => s.has(k)).map(k => ['food', k]);
}
function quizLayer(list, one) {
  return {kind:'quiz', title: one ? 'My kitchen' : 'What do you have?', list, i:0, step:'have', one, hist:[],
    view() {
      if (this.i >= this.list.length) { const n = candidates().filter(r => !haveOf(r).miss.length).length; return `<div class="quiz"><span class="huge">✅</span><h1>Your kitchen is up to date</h1><p class="mute">${n ? `You can make ${n} recipe${n === 1 ? '' : 's'} right now without buying anything.` : 'A meal plan will show what you need to buy.'}</p><button class="btn wide" data-a="quizDone" data-v="recipes">See what I can make</button><button class="btn alt wide" data-a="quizDone" data-v="plan">Go to my meal plan</button></div>`; }
      const [t, k] = this.list[this.i], prog = one ? '' : `<div>${bar(this.i, this.list.length, 'orange', 'Progress')}<div class="row sp small" style="margin-top:6px"><span>${t === 'many' ? cap(k) : ING[k].place}</span><span>${this.i+1} of ${this.list.length}</span></div></div>`;
      if (t === 'many') { const tools = k === 'tools', all = tools ? Object.keys(TOOLS) : usedIng().filter(x => ING[x].basic), on = x => tools ? prefs().tools[x] === true : !!S.pantry[x]; return `${prog}<div class="quiz"><h1>${tools ? 'Which of these do you have?' : 'Which basics do you have?'}</h1><p class="mute">Tap the ones you have.</p><div class="chips" style="justify-content:center">${all.map(x => `<button data-a="qPick" data-id="${x}" aria-pressed="${on(x)}">${tools ? `${TOOLS[x][0]} ${cap(TOOLS[x][1].replace(/^an? /, ''))}` : `${ING[x].icon} ${cap(ING[x].name)}`}</button>`).join('')}</div><button class="btn alt wide" data-a="qAll">I have all of these</button><button class="btn tall wide" data-a="qMany">Next</button></div>${this.foot()}`; }
      const i = ING[k], p = S.pantry[k], cnt = !['g','ml'].includes(i.unit);
      if (this.step === 'how') return `${prog}<div class="quiz"><span class="huge">${i.icon}</span><h1>${cnt ? `How many ${/^tins/.test(i.name) ? i.name : i.unit === 'slice' ? 'slices of bread' : i.name}?` : `About how much ${i.name}?`}</h1><div class="chips big">${i.quick.map(q => `<button data-a="qAmt" data-g="${q*i.gu}">${cnt ? qty(q) : q >= 1000 ? `${q/1000} ${i.unit === 'g' ? 'kg' : 'litre' + (q > 1000 ? 's' : '')}` : `${q} ${i.unit}`}</button>`).join('')}</div><div class="row"><div class="uin grow"><input type="text" inputmode="decimal" id="q-amt" placeholder="Another amount" aria-label="Another amount"><span>${cnt ? '' : i.unit}</span></div><button class="btn" data-a="qOwn">OK</button></div></div>${this.foot()}`;
      if (p && !i.basic) return `${prog}<div class="quiz"><span class="huge">${i.icon}</span><h1>Do you still have ${amt(k, p.g)}${cnt && !/^tins/.test(i.name) ? '' : ` of ${i.name.replace(/^tins of /, '')}`}?</h1><button class="btn wide" data-a="qSame">Yes, about that</button><button class="btn alt wide" data-a="qYes">A different amount</button><button class="btn alt wide" data-a="qNo">None left</button></div>${this.foot()}`;
      return `${prog}<div class="quiz"><span class="huge">${i.icon}</span><h1>Do you have ${/s$/.test(i.name) && i.name !== 'hummus' && i.name !== 'couscous' ? 'any ' : ''}${i.name}?</h1>${this.yn()}</div>${this.foot()}`; },
    yn: () => '<div class="two"><button class="btn alt tall" data-a="qNo">No</button><button class="btn tall" data-a="qYes">Yes</button></div>',
    foot() { return one ? '' : `<div class="row sp">${this.i || this.step === 'how' ? '<button class="txt" data-a="qBack">Previous question</button>' : '<span></span>'}<button class="txt" data-a="qStop">Finish now</button></div>${!this.i || this.list[this.i][0] !== 'food' || ING[this.list[this.i][1]].place !== ING[this.list[this.i-1]?.[1]]?.place ? '' : `<button class="btn alt wide" data-a="qRest">Nothing else from ${PLACE_NAME[ING[this.list[this.i][1]].place]}</button>`}`; },
    after() { const q = $('#q-amt', this.el); if (q) q.onkeydown = e => { if (e.key === 'Enter') A.qOwn(); }; }};
}
function quizNext(l) { if (l.one) { history.back(); return; } l.i++; l.step = 'have'; draw(l); l.el.scrollTop = 0; }
const setStock = (k, g) => g > 0 ? put('pantry', {id:k, g:ING[k].basic ? 1 : g, d:dkey(new Date())}) : S.pantry[k] ? del('pantry', k) : null;

// ----- Recipe -----
function recipeLayer(r, run) {
  return {kind:'recipe', title:'Recipe', r, run, por: run ? cookPortions(run) : r.portions, right: S.recipes[r.id] ? `<button class="ic" data-a="editRec" data-id="${esc(r.id)}" aria-label="Edit recipe">${ic('pen')}</button>` : '',
    view() {
      const x = this.r = allRecipes()[r.id] || r, n = recipeN(x), f = this.por/x.portions, rt = rate(x.id), hv = haveOf(x, stockOf, f);
      return `${x.pic ? `<img class="photo" src="${esc(x.pic)}" alt="">` : ''}<div class="row" style="gap:16px">${x.pic ? '' : `<span class="tile xl">${esc(x.icon)}</span>`}<div class="grow"><h1 style="font-size:25px">${esc(x.name)}</h1><span class="small">${x.meals.join(', ')}${x.online ? `. From TheMealDB${x.link ? `, <a href="${esc(x.link)}" target="_blank" rel="noopener" style="color:var(--link)">original recipe</a>` : ''}. Nutrition and times are estimates` : ''}</span></div></div>
      ${dietNote(x)}<div class="facts"><div><b>${x.prep}</b>min prep</div><div><b>${x.cook}</b>min cooking</div><div><b>${x.keep || 'Eat'}</b>${x.keep ? `day${x.keep > 1 ? 's' : ''} in fridge` : 'fresh'}</div></div>
      <section class="card stack"><div class="row sp"><h2>One portion</h2><b>${Math.round(n.kcal)} kcal</b></div>${macros(n, targets())}<details><summary>All nutrients</summary>${nutTable(n)}</details></section>
      <section class="card"><div class="row sp"><h2>Ingredients</h2><div class="row" style="gap:4px"><button class="ic" data-a="por" data-n="-1" aria-label="Fewer portions" ${this.por <= 1 ? 'disabled' : ''}><b style="font-size:26px">−</b></button><span>${qty(this.por)} portion${this.por > 1 ? 's' : ''}</span><button class="ic" data-a="por" data-n="1" aria-label="More portions"><b style="font-size:24px">+</b></button></div></div>
        <div class="list">${x.ing.map(([k, g]) => { const ok = stockOf(k) >= g*f*.95; return `<div class="item" style="min-height:50px"><span style="font-size:24px">${ING[k].icon}</span><b class="grow">${cap(ING[k].name)}<span class="small" style="display:block;font-weight:400">${x.raw ? `${esc(x.raw.filter(w => w.k === k).map(w => w.m).filter(Boolean).join(' + '))}. ` : ''}${ok ? 'You have this' : stockOf(k) ? `You have ${amt(k, stockOf(k))}` : 'Not in your kitchen'}</span></b><span class="k">${amt(k, g*f)}</span></div>`; }).join('')}</div>${x.raw?.some(w => !w.k || w.k === '-' || !w.g) ? `<p class="small">Also in the recipe: ${x.raw.filter(w => !w.k || w.k === '-' || !w.g).map(w => esc(`${w.m} ${w.n}`.trim())).join(', ')}.</p>` : ''}</section>
      ${x.cold && (prefs().packDays || []).length ? '<p class="note ok">Good cold. With no fridge on campus, pack it in a cool bag with an ice brick. Food like chicken, eggs, cheese and cooked pasta shouldn\'t be warm for more than 2 hours.</p>' : ''}<section class="card stack"><h2>Tools</h2><div class="chips static">${['🔪 Knife and board', '🥄 Spoon and bowl', ...x.tools.map(t => `${TOOLS[t][0]} ${cap(TOOLS[t][1].replace(/^an? /, ''))}${prefs().tools[t] === false ? ' (you don\'t have this)' : ''}`)].map(t => `<span>${t}</span>`).join('')}</div></section>
      <section class="card stack"><h2>Method</h2><ol class="steps">${x.steps.map(s => `<li>${stepText(s)}</li>`).join('')}</ol>${f > 1.6 ? '<p class="small">Cooking times are for the original batch. Larger amounts can need longer and a bigger pot.</p>' : ''}${x.keep ? `<p class="small">Cool leftovers and put them in the fridge within an hour or so. Eat within ${x.keep} day${x.keep > 1 ? 's' : ''}${x.freeze ? ', or freeze them' : ''}, and reheat until steaming hot.</p>` : ''}</section>
      <button class="btn wide" data-a="cookMode">Cook step by step</button>${run?.cooked ? '' : `<button class="btn alt wide" data-a="madeIt">I made this</button>`}<button class="btn alt wide" data-a="logRec">Log a portion</button>${run ? '' : `<button class="btn alt wide" data-a="toPlan">Add to my plan</button>`}
      <section class="card stack"><h2>${rt.made ? `Made ${rt.made} time${rt.made === 1 ? '' : 's'}` : 'What do you think?'}</h2><div class="two"><button class="btn ${rt.like > 0 ? '' : 'alt'}" data-a="like" data-n="1" aria-pressed="${rt.like > 0}">👍 I like it</button><button class="btn ${rt.like < 0 ? '' : 'alt'}" data-a="like" data-n="-1" aria-pressed="${rt.like < 0}">👎 Hide it</button></div></section>`; }};
}
const stepText = s => esc(s).replace(/\s*\{(\d+)\}/g, (_, m) => ` <span class="mins">${m} min</span>`);
function cookLayer(r, back) {
  return {kind:'cook', title:r.name, r, i:0, back, end:0,
    view() { const s = r.steps[this.i], t = s.match(/\{(\d+)\}/); return `<div>${bar(this.i+1, r.steps.length, 'orange', 'Steps')}<p class="small" style="margin-top:6px">Step ${this.i+1} of ${r.steps.length}</p></div><p class="stepbig">${esc(s.replace(/\s*\{\d+\}/g, ''))}</p>${t ? `<button class="btn alt tall wide" data-a="timer" data-m="${t[1]}" id="tm">${this.end && this.ti === this.i ? '' : `Start ${t[1]} min timer`}</button>` : ''}${this.end && this.ti !== this.i ? '<p class="note ok" id="tm2"></p>' : ''}<div class="two">${this.i ? '<button class="btn alt tall" data-a="stepGo" data-n="-1">Back</button>' : '<span></span>'}${this.i < r.steps.length-1 ? '<button class="btn tall" data-a="stepGo" data-n="1">Next</button>' : '<button class="btn tall" data-a="cookEnd">Done</button>'}</div>`; },
    after() { this.tickNow(); if (!this.lock && navigator.wakeLock) { this.lock = 1; navigator.wakeLock.request('screen').then(w => this.done ? w.release() : this.lock = w).catch(() => {}); } this.int ||= setInterval(() => this.tickNow(), 500); },
    tickNow() { if (!this.end) return; const left = Math.max(0, Math.round((this.end - Date.now())/1000)), t = `${Math.floor(left/60)}:${pad(left%60)}`, a = $('#tm', this.el), b = $('#tm2', this.el); if (a && this.ti === this.i) a.textContent = left ? `${t} left. Tap to stop` : 'Time is up'; if (b) b.textContent = left ? `Timer for step ${this.ti+1}: ${t}` : `Timer for step ${this.ti+1} is done`; if (!left && !this.rang) { this.rang = true; navigator.vibrate?.([300, 150, 300, 150, 300]); try { const c = new AudioContext(); [0, .4, .8].forEach(s => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; g.gain.value = .2; o.connect(g).connect(c.destination); o.start(c.currentTime+s); o.stop(c.currentTime+s+.25); }); } catch {} toast('Timer is done'); } },
    close() { this.done = true; clearInterval(this.int); this.lock?.release?.(); }};
}
const recEntry = (r, por, date, meal) => ({id:uid(), date, meal, t:Date.now(), name:r.name, mealId:'r:' + r.id, icon:r.icon, qty:por, amount:`${qty(por)} portion${por > 1 ? 's' : ''}`, n:scale(recipeN(r), por)});

// ----- Own recipes -----
function recEditor(r) {
  const d = r ? structuredClone(r) : {name:'', icon:'🍲', meals:['Supper'], portions:2, prep:10, cook:20, keep:2, freeze:false, tools:[], ing:[], steps:[]};
  d.text ??= d.steps.join('\n').replace(/ ?\{(\d+)\}/g, ' {$1}');
  return {kind:'recEdit', title: r ? 'Edit recipe' : 'My own recipe', d,
    view: () => `<label class="f">Name<input type="text" id="r-name" value="${esc(d.name)}"></label><div class="stack" style="gap:6px"><span class="small">Good for</span><div class="chips">${MEALS.map(m => `<button data-a="rMeal" data-v="${m}" aria-pressed="${d.meals.includes(m)}">${m}</button>`).join('')}</div></div>
      <div class="two">${F('Portions', 'r-portions', d.portions)}${F('Days it keeps in the fridge', 'r-keep', d.keep)}${F('Prep minutes', 'r-prep', d.prep)}${F('Cooking minutes', 'r-cook', d.cook)}</div>
      <section class="stack"><h2>Ingredients</h2>${d.ing.length ? `<div class="card list" style="padding:4px 14px">${d.ing.map(([k, g], i) => `<div class="item"><span style="font-size:24px">${ING[k].icon}</span><b class="grow">${cap(ING[k].name)}</b><span class="k">${amt(k, g)}</span><button class="ic" data-a="rDel" data-i="${i}" aria-label="Remove ${ING[k].name}">${ic('x')}</button></div>`).join('')}</div>` : ''}
      <div class="row"><select id="r-ing" class="grow" aria-label="Ingredient">${PLACES.map(p => `<optgroup label="${p}">${Object.values(ING).filter(i => i.place === p).map(i => `<option value="${i.key}">${cap(i.name)} (${i.unit === 'g' || i.unit === 'ml' ? i.unit : plural(i.unit, 2)})</option>`).join('')}</optgroup>`).join('')}</select><input type="text" inputmode="decimal" id="r-amt" placeholder="Amount" aria-label="Amount" style="max-width:96px"></div><button class="btn alt" data-a="rAdd">Add ingredient</button></section>
      <section class="stack"><h2>Tools</h2><div class="chips">${Object.entries(TOOLS).map(([k, [e, n]]) => `<button data-a="rTool" data-v="${k}" aria-pressed="${d.tools.includes(k)}">${e} ${cap(n.replace(/^an? /, ''))}</button>`).join('')}</div></section>
      <label class="f">Method, one step per line. Write {10} for a 10 minute timer.<textarea id="r-text" rows="8">${esc(d.text)}</textarea></label><button class="btn wide" data-a="rSave">Save recipe</button>${r ? `<button class="txt del" data-a="rKill" data-id="${esc(r.id)}">Delete recipe</button>` : ''}`,
    after() { const q = s => $(s, this.el); q('#r-name').oninput = e => d.name = e.target.value; q('#r-text').oninput = e => d.text = e.target.value; for (const k of ['portions','keep','prep','cook']) q('#r-' + k).oninput = e => d[k] = e.target.value; }};
}

// ----- Actions -----
const PLAN_ACTIONS = {
  ptab: d => { ptab = d.v; render(); scrollTo(0, 0); }, rf: d => { rfilter = d.v; render(); }, rq: () => { rquick = !rquick; render(); }, rh: () => { rhave = !rhave; render(); },
  quiz: d => { const l = quizList(d.v); push(quizLayer(l.length ? l : quizList('full'))); }, ask1: d => push(quizLayer([['food', d.id]], true)),
  addStock: () => push({kind:'pick', title:'Add to my kitchen', view: () => PLACES.map(p => `<section class="stack"><h2>${p}</h2><div class="chips">${Object.values(ING).filter(i => i.place === p).map(i => `<button data-a="ask1" data-id="${i.key}" aria-pressed="${!!S.pantry[i.key]}">${i.icon} ${cap(i.name)}</button>`).join('')}</div></section>`).join('')}),
  qPick: async d => { const l = cur(); if (l.list[l.i][1] === 'tools') await savePrefs({tools:{...prefs().tools, [d.id]:prefs().tools[d.id] !== true}}); else await setStock(d.id, S.pantry[d.id] ? 0 : 1); redraw(); },
  qAll: async () => { const l = cur(); if (l.list[l.i][1] === 'tools') await savePrefs({tools:Object.fromEntries(Object.keys(TOOLS).map(t => [t, true]))}); else for (const k of usedIng()) if (ING[k].basic) await setStock(k, 1); quizNext(l); },
  qMany: async () => { const l = cur(); if (l.list[l.i][1] === 'tools') await savePrefs({tools:Object.fromEntries(Object.keys(TOOLS).map(t => [t, prefs().tools[t] === true]))}); quizNext(l); },
  qRest: async () => { const l = cur(), pl = ING[l.list[l.i][1]].place; while (l.i < l.list.length && l.list[l.i][0] === 'food' && ING[l.list[l.i][1]].place === pl) { await setStock(l.list[l.i][1], 0); l.i++; } l.step = 'have'; draw(l); },
  qYes: async () => { const l = cur(), k = l.list[l.i][1]; if (ING[k].basic) { await setStock(k, 1); return quizNext(l); } l.step = 'how'; draw(l); },
  qNo: async () => { const l = cur(); await setStock(l.list[l.i][1], 0); quizNext(l); },
  qSame: () => quizNext(cur()), qAmt: async d => { const l = cur(); await setStock(l.list[l.i][1], +d.g); quizNext(l); },
  qOwn: async () => { const l = cur(), k = l.list[l.i][1], v = num($('#q-amt', l.el).value); if (!v) return toast('Enter an amount.'); await setStock(k, v*(ING[k].unit === 'ml' ? 1 : ING[k].gu)); quizNext(l); },
  qBack: () => { const l = cur(); if (l.step === 'how') l.step = 'have'; else l.i = Math.max(0, l.i-1); draw(l); }, qStop: () => { const l = cur(); l.i = l.list.length; draw(l); }, quizDone: d => { tab = 'plan'; ptab = d.v; if (d.v === 'recipes') { rfilter = 'All'; } closeTo(0); },
  tool: async d => { await savePrefs({tools:{...prefs().tools, [d.id]:prefs().tools[d.id] === false}}); render(); },
  avoid: () => push({kind:'avoid', title:'Foods to avoid', view: () => `<p class="note">If you have an allergy, still check every label. This only filters the main ingredients.</p>${PLACES.map(p => `<section class="stack"><h2>${p}</h2><div class="chips">${Object.values(ING).filter(i => i.place === p).map(i => `<button data-a="avoidT" data-id="${i.key}" aria-pressed="${prefs().avoid.includes(i.key)}">${i.icon} ${cap(i.name)}</button>`).join('')}</div></section>`).join('')}`}),
  avoidT: async d => { const a = prefs().avoid; await savePrefs({avoid:a.includes(d.id) ? a.filter(x => x !== d.id) : [...a, d.id]}); redraw(); },

  planSetup: () => { const o = structuredClone(popt()); push({kind:'setup', title:'Make a plan', o, view() { const c = (k, v, l) => `<button data-a="so" data-k="${k}" data-v="${v}" aria-pressed="${Array.isArray(o[k]) ? o[k].includes(v) : String(o[k]) === String(v)}">${l}</button>`, sect = (h, b) => `<section class="stack"><h2>${h}</h2><div class="chips">${b}</div></section>`;
    return `<section class="stack"><h2>Diet</h2>${dietChips()}</section>` + sect('Which meals?', MEALS.map(m => c('meals', m, `${MEAL_LOOK[m][0]} ${m}`)).join('')) + sect('Starting when?', c('start', 0, 'Today') + c('start', 1, 'Tomorrow') + [2,3,4,5,6].map(n => c('start', n, dparse(dadd(dkey(new Date()), n)).toLocaleDateString('en-ZA', {weekday:'short'}))).join('')) + sect('How many days?', [1,3,5,7].map(n => c('days', n, n)).join('')) + sect('How many people?', [1,2,3,4].map(n => c('people', n, n)).join('')) + sect('Most time per recipe?', [[20,'20 min'],[30,'30 min'],[45,'45 min'],[999,'Any']].map(([v, l]) => c('max', v, l)).join('')) + sect('How many shopping trips?', c('shops', 1, 'One') + c('shops', 2, 'Two, for fresher food')) + `<p class="small">Portions are sized to your calorie target.${prefs().sessions ? ` Cooking is grouped into about ${prefs().sessions} sessions a week of up to ${prefs().sessMax || 75} minutes, with quick meals in between.` : ' Lunches are cooked in batches, usually the evening before.'}</p><button class="btn alt wide" data-a="prefsOpen">My preferences</button><button class="btn wide" data-a="makePlan">Make the plan</button>`; }}); },
  so: d => { const o = cur().o; if (d.k === 'meals') o.meals = o.meals.includes(d.v) ? o.meals.filter(x => x !== d.v) : [...o.meals, d.v]; else o[d.k] = +d.v; redraw(); },
  makePlan: async () => { const o = cur().o; if (!o.meals.length) return toast('Choose at least one meal.'); const first = dadd(dkey(new Date()), o.start); await put('kv', {id:'planopt', v:o, second:o.shops === 2 ? dadd(first, Math.max(1, Math.ceil(o.days/2)-1)) : null}); const n = await autoPlan(o); if (!n) return toast('No recipe fits. Allow more time, or check your diet, tools and foods to avoid.'); tab = 'plan'; ptab = 'plan'; closeTo(0); if ($('#toast').hidden) toast('Your plan is ready'); },
  openRun: d => { const p = S.plan[d.id]; push(recipeLayer(allRecipes()[p.recipe], p)); },
  cookedRun: async d => { const p = S.plan[d.id]; await markCooked(p); render(); toast('Kitchen updated'); },
  eatPlan: async d => { const p = S.plan[d.id]; await markCooked(p); await put('plan', {...S.plan[p.id], eaten:[...p.eaten, d.d]}); await put('log', {...recEntry(allRecipes()[p.recipe], p.mult, d.d, p.meal), plan:p.id}); render(); toast(`Added to ${p.meal.toLowerCase()}`); },
  swap: d => push({kind:'swap', title:`${d.m}, ${near(d.d).toLowerCase().replace(/^./, c => c.toUpperCase())}`, view: () => { const now = planFor(d.d, d.m)?.recipe, l = candidates(d.m).filter(r => r.id !== now).map(r => [scoreOf(r, d.m, stockOf), r]).sort((a, b) => b[0]-a[0]).map(x => x[1]); return `<div class="card list" style="padding:4px 14px">${l.map(r => recRow(r, 'setSwap', `data-d="${d.d}" data-m="${d.m}"`)).join('')}</div>${now ? `<button class="txt del" data-a="setSwap" data-d="${d.d}" data-m="${d.m}">Remove this meal</button>` : ''}`; }}),
  setSwap: async d => { await setMeal(d.d, d.m, d.id ? allRecipes()[d.id] : null); closeTo(0); toast(d.id ? 'Plan updated' : 'Meal removed'); },

  tick: async d => { const v = {...(S.kv.ticks?.v || {})}; v[d.id] ? delete v[d.id] : v[d.id] = 1; await put('kv', {id:'ticks', v}); const y = scrollY; render(); scrollTo(0, y); },
  putAway: async () => { const tk = S.kv.ticks?.v || {}; for (const x of shopping().items) if (tk[x.id]) await setStock(x.k, (ING[x.k].basic ? 0 : S.pantry[x.k]?.g || 0) + buyG(x)); await put('kv', {id:'ticks', v:{}}); render(); toast('Added to your kitchen'); },
  xadd: async () => { const t = $('#x-new').value.trim(); if (!t) return; await put('kv', {id:'extra', v:[...(S.kv.extra?.v || []), {t}]}); render(); }, xdel: async d => { await put('kv', {id:'extra', v:S.kv.extra.v.filter((_, i) => i !== +d.i)}); render(); }, xtick: async d => { await put('kv', {id:'extra', v:S.kv.extra.v.map((x, i) => i === +d.i ? {...x, done:!x.done} : x)}); render(); },
  shareList: async () => { const {items, days} = shopping(), tk = S.kv.ticks?.v || {}, part = s => { const l = items.filter(x => x.slot === s && !tk[x.id]); return l.length ? `${s ? `\nLater, on ${dshort(days[1])}` : 'Shopping list'}\n${l.map(x => `- ${cap(ING[x.k].name)}: ${buyText(x)}`).join('\n')}` : ''; }, text = [part(0), part(1), (S.kv.extra?.v || []).filter(x => !x.done).map(x => '- ' + x.t).join('\n')].filter(Boolean).join('\n'); try { if (navigator.share) await navigator.share({text}); else { await navigator.clipboard.writeText(text); toast('List copied'); } } catch (e) { if (e.name !== 'AbortError') toast('The list could not be shared.'); } },

  openRec: d => push(recipeLayer(allRecipes()[d.id])), por: d => { const l = cur(); l.por = Math.max(1, Math.round(l.por + +d.n)); redraw(); },
  like: async d => { const l = cur(), id = l.r.id, n = +d.n; await setRate(id, {like:rate(id).like === n ? 0 : n}); redraw(); },
  cookMode: () => push(cookLayer(cur().r, cur())), stepGo: d => { const l = cur(); l.i += +d.n; draw(l); l.el.scrollTop = 0; },
  timer: d => { const l = cur(); if (l.end && l.ti === l.i) { l.end = 0; draw(l); } else { l.end = Date.now() + d.m*6e4; l.ti = l.i; l.rang = false; l.tickNow(); } },
  cookEnd: async () => { history.back(); toast('Tap “I made this” to update your kitchen'); },
  madeIt: async () => { const l = cur(), p = l.run && S.plan[l.run.id]; if (p) { await markCooked(p); l.run = S.plan[p.id]; closeTo(0); } else { await takeStock(l.r, l.por); await setRate(l.r.id, {made:rate(l.r.id).made+1}); redraw(); } toast('Kitchen updated'); },
  logRec: () => { const l = cur(), h = new Date().getHours(), m = l.run?.meal || (l.r.meals.length === 1 ? l.r.meals[0] : l.r.meals.find(x => x === (h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : 'Supper')) || l.r.meals[0]); push(portionLayer({id:'r:' + l.r.id, name:l.r.name, icon:l.r.icon, portions:1, items:[{n:recipeN(l.r)}]}, m)); },
  toPlan: () => { const r = cur().r, t = dkey(new Date()); push({kind:'toPlan', title:'Add to my plan', m:r.meals[0], view() { return `<div class="stack"><h2>Which meal?</h2><div class="chips">${r.meals.map(m => `<button data-a="tpMeal" data-v="${m}" aria-pressed="${this.m === m}">${m}</button>`).join('')}</div></div><div class="stack"><h2>Which day?</h2><div class="card list" style="padding:4px 14px">${Array.from({length:7}, (_, i) => { const d = dadd(t, i), p = planFor(d, this.m); return `<button class="item" data-a="setSwap" data-d="${d}" data-m="${this.m}" data-id="${esc(r.id)}"><b class="grow">${near(d)}</b><span class="small">${p ? `Replaces ${esc(allRecipes()[p.recipe].name)}` : 'Free'}</span></button>`; }).join('')}</div></div>`; }}); }, tpMeal: d => { cur().m = d.v; redraw(); },

  newRec: () => push(recEditor()), editRec: d => push(recEditor(S.recipes[d.id])),
  rMeal: d => { const x = cur().d; x.meals = x.meals.includes(d.v) ? x.meals.filter(m => m !== d.v) : [...x.meals, d.v]; redraw(); }, rTool: d => { const x = cur().d; x.tools = x.tools.includes(d.v) ? x.tools.filter(m => m !== d.v) : [...x.tools, d.v]; redraw(); },
  rAdd: () => { const l = cur(), k = $('#r-ing').value, v = num($('#r-amt').value); if (!v) return toast('Enter an amount.'); l.d.ing = [...l.d.ing.filter(x => x[0] !== k), [k, v*ING[k].gu]]; redraw(); }, rDel: d => { cur().d.ing.splice(+d.i, 1); redraw(); },
  rSave: async () => { const d = cur().d, por = num(d.portions), steps = d.text.split('\n').map(s => s.trim()).filter(Boolean); if (!d.name.trim()) return toast('Give the recipe a name.'); if (!d.meals.length) return toast('Choose at least one meal.'); if (!por) return toast('Enter the number of portions.'); if (!d.ing.length) return toast('Add at least one ingredient.'); if (!steps.length) return toast('Write at least one step.'); const {text, ...x} = d; await put('recipes', {...x, id:d.id || 'my' + uid(), name:d.name.trim(), portions:por, prep:num(d.prep) || 0, cook:num(d.cook) || 0, keep:Math.min(5, Math.floor(num(d.keep) || 0)), steps, t:Date.now()}); regDefs(); history.back(); toast('Recipe saved'); },
  rKill: async d => { if (!confirm('Delete this recipe? It is also removed from your plan.')) return; for (const p of runs()) if (p.recipe === d.id) await del('plan', p.id); await del('recipes', d.id); nutCache.clear(); closeTo(0); toast('Recipe deleted'); }
};

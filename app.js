// Screens and storage. Everything you log lives in IndexedDB on the phone, separate from the app files.
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const MEALS = ['Breakfast','Lunch','Supper','Snacks'];
const fmt = (v, k) => v == null ? '–' : v.toLocaleString('en-ZA', {maximumFractionDigits: v >= 100 ? 0 : NUT[k].dec}).replace(/,(\d+)$/, '.$1');
const val = v => v == null ? '' : String(Math.round(v*100)/100);
const PATHS = {swap:'M4 8h13l-3-3M20 16H7l3 3', book:'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 9h6M9 13h6', globe:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9', today:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4', foods:'M4 11h16a8 8 0 0 1-16 0zM12 7c0-3 2-4 5-4 0 3-2 4-5 4z', chart:'M5 20V11M12 20V4M19 20v-6', gear:'M4 7h10M18 7h2M4 17h2M10 17h10M14 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  plus:'M12 5v14M5 12h14', back:'M15 5l-7 7 7 7', next:'M9 5l7 7-7 7', cook:'M5 11h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM3 11h18M9 7V5M12 7V4M15 7V5', cam:'M4 8h4l2-3h4l2 3h4v11H4zM12 16.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6', code:'M4 6v12M8 6v12M11 6v12M15 6v12M17.500 6v12M20 6v12', pen:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', x:'M6 6l12 12M18 6L6 18'};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;

// ---------- Storage ----------
let db;
const STORES = ['foods','log','meals','days','kv','pantry','plan','recipes'];
const openDB = () => new Promise((ok, no) => {
  const r = indexedDB.open('kosboek', 2);
  r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, {keyPath:'id'}); };
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); }; r.onerror = () => no(r.error);
});
const tx = (stores, fn) => new Promise((ok, no) => { const t = db.transaction(stores, 'readwrite'); fn(t); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
const S = Object.fromEntries(STORES.map(s => [s, {}]));
async function loadAll() {
  for (const s of STORES) S[s] = Object.fromEntries((await new Promise((ok, no) => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })).map(x => [x.id, x]));
  regDefs(); fillNewer();
}
async function put(store, obj) {
  try { await tx([store], t => t.objectStore(store).put(obj)); S[store][obj.id] = obj; }
  catch (e) { toast('Could not save. Your phone may be out of storage.'); throw e; }
}
async function del(store, id) { await tx([store], t => t.objectStore(store).delete(id)); delete S[store][id]; }

const USDA = COMMON.map(r => fromRow(r, true));
let USDA_MORE = null;
const more = () => USDA_MORE || (USDA_MORE = MORE.map(r => fromRow(r, false)));
const foodById = id => S.foods[id] || onlineFoods[id] || USDA.find(f => f.id === id) || (String(id)[0] === 'u' ? more().find(f => f.id === id) : null);

const profile = () => S.kv.profile;
const baseTargets = () => { const t = calcTargets(profile()); if (has('veg') || has('vegan')) t.iron = Math.round(t.iron*1.8*10)/10; return t; }; // US National Academies: 1.8 x for vegetarians
const targets = () => ({...baseTargets(), ...(S.kv.targets?.v || {})});

// ---------- Screen stack (Android back button closes the top screen) ----------
let tab = 'today', day = dkey(new Date()), shownToday = day;
const stack = [];
function push(layer) {
  layer.el = document.createElement('section'); layer.el.className = 'layer';
  $('#layers').append(layer.el); stack.push(layer); draw(layer); history.pushState({d:stack.length}, '');
}
function draw(l) { l.el.innerHTML = `<header><button class="ic" data-a="back" aria-label="Back">${ic('back')}</button><h2 class="grow">${esc(l.title)}</h2>${l.right || ''}</header><div class="body">${l.view()}</div>`; l.after?.(); }
const cur = () => stack[stack.length-1];
const redraw = () => { const l = cur(); if (l) { const y = l.el.scrollTop; draw(l); l.el.scrollTop = y; } else render(); };
function replace(layer) { const o = stack.pop(); o.close?.(); o.el.remove(); layer.el = document.createElement('section'); layer.el.className = 'layer'; $('#layers').append(layer.el); stack.push(layer); draw(layer); }
const closeTo = n => { if (stack.length > n) history.go(n - stack.length); };
addEventListener('popstate', e => { const d = e.state?.d || 0; while (stack.length > d) { const l = stack.pop(); l.close?.(); l.el.remove(); } if (stack.length) redraw(); else render(); });

let toastT;
function toast(msg, act, fn) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${act ? `<button>${esc(act)}</button>` : ''}`; t.hidden = false;
  if (act) $('button', t).onclick = () => { t.hidden = true; fn(); };
  clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, act ? 6000 : 3000);
}

// ---------- Main tabs ----------
function render() {
  const now = dkey(new Date()); if (now !== shownToday) { if (day === shownToday) day = now; shownToday = now; }
  if (!profile()) { $('#nav').hidden = true; $('#page').innerHTML = welcome(); return; }
  $('#nav').hidden = false;
  const b = (t, i, l) => `<button data-a="tab" data-t="${t}" ${tab === t ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`;
  $('#nav').innerHTML = b('today','foods','Today') + b('cook','cook','Cook') + b('plan','today','Plan') + b('foods','book','My foods') + b('progress','chart','History') + `<button class="plus" data-a="add" aria-label="Add food">${ic('plus')}</button>`;
  $('#page').innerHTML = {today:vToday, cook:vCook, plan:vPlan, foods:vFoods, progress:vProgress, settings:vSettings}[tab]();
  if (tab === 'settings') fillVersion(); if (tab === 'cook') cookAfter();
}
const entries = d => Object.values(S.log).filter(e => e.date === d).sort((a, b) => a.t - b.t);
const pct = (v, t) => Math.min(100, t ? v/t*100 : 0);
const bar = (v, t, c, name) => `<div class="bar" role="img" aria-label="${esc(name)}: ${Math.round(t ? v/t*100 : 0)}% of target"><i style="width:${pct(v,t)}%;${c ? `--c:var(--${c})` : ''}"></i></div>`;
const dayName = d => d === shownToday ? 'Today' : d === dadd(shownToday, -1) ? 'Yesterday' : dparse(d).toLocaleDateString('en-ZA', {weekday:'long'});

function macros(sum, T) {
  return `<div class="mac">${[['protein','Protein'],['carb','Carbs'],['fat','Fat']].map(([k, l]) => `<div style="--c:var(--${k})"><span class="l">${l}</span><span><b>${Math.round(sum[k])}</b> <span class="small">/ ${T[k]} g</span></span>${bar(sum[k], T[k], k, l)}</div>`).join('')}</div>`;
}
function microGrid(sum, T, miss, count) {
  const grid = ks => `<div class="micro">${ks.map(k => { const un = count && miss[k] === count, p = sum[k]/T[k]; return `<div><span class="w" style="--c:var(--${p >= 1 ? 'fat' : 'carb'})">${ring(un ? 0 : p, 46, 6)}<span>${un ? '?' : Math.min(999, Math.round(p*100)) + '%'}</span></span><span class="grow"><b>${NUT[k].name}</b><span class="small">${un ? 'Unknown' : `${fmt(sum[k], k)} / ${fmt(T[k], k)} ${NUT[k].unit}`}</span></span></div>`; }).join('')}</div>`;
  return `<h3>Vitamins</h3>${grid(VITS)}<h3>Minerals</h3>${grid(MINS)}`;
}
function others(sum, T) {
  return `<table><tr><td>Fibre</td><td>${fmt(sum.fibre,'fibre')} / ${T.fibre} g</td></tr><tr><td>Sugar</td><td>${fmt(sum.sugar,'sugar')} g</td></tr><tr><td>Saturated fat</td><td>${fmt(sum.sat,'sat')} g, limit ${T.sat} g</td></tr><tr><td>Sodium</td><td>${fmt(sum.sodium,'sodium')} mg, limit ${fmt(T.sodium,'sodium')} mg</td></tr></table>`;
}
function week(T) {
  const wd = (dparse(day).getDay()+6) % 7, mon = dadd(day, -wd);
  return `<div class="week">${Array.from({length:7}, (_, i) => { const d = dadd(mon, i), k = total(entries(d).map(e => e.n)).sum.kcal; return `<button data-a="goDay" data-d="${d}" ${d === day ? 'aria-current="date"' : ''} ${d > shownToday ? 'disabled' : ''} aria-label="${dparse(d).toLocaleDateString('en-ZA', {weekday:'long', day:'numeric', month:'long'})}">${dparse(d).toLocaleDateString('en-ZA', {weekday:'short'}).slice(0, 2)}<span class="d">${ring(k/T.kcal, 34, 3.5)}${dparse(d).getDate()}</span></button>`; }).join('')}</div>`;
}
function water(w, T) {
  const n = Math.max(Math.ceil(T.water/250), Math.min(16, Math.ceil(w/250))), full = Math.round(w/250);
  return `<section class="card stack"><div class="row sp"><h2>Water</h2><span><b>${(w/1000).toFixed(2)}</b> <span class="mute">/ ${(T.water/1000).toFixed(1)} litres</span></span></div>
    <div class="glasses">${Array.from({length:n}, (_, i) => `<button data-a="glass" data-n="${i+1}" class="${i < full ? '' : 'e'}" aria-label="${i < full ? 'Drunk' : 'Not drunk'}, glass ${i+1}"><svg viewBox="0 0 30 38" aria-hidden="true">${i < full ? '<path class="f" d="M5.500 12h19l-2 22h-15z"/>' : ''}<path class="o" d="M4 3h22l-3 32H7z"/></svg></button>`).join('')}</div>
    <div class="row sp"><span class="small">Each glass is 250 ml. Tap to fill.</span>${full >= n ? '<button class="txt" data-a="water" data-n="250">Add another</button>' : ''}</div></section>`;
}
function vToday() {
  const es = entries(day), T = targets(), {sum, miss, count} = total(es.map(e => e.n)), left = Math.round(T.kcal - sum.kcal), w = S.days[day]?.water || 0;
  return `<header class="hero"><div class="row sp"><span class="ic"></span><div class="row" style="gap:2px"><button class="ic" data-a="day" data-n="-1" aria-label="Previous day">${ic('back')}</button><div style="text-align:center;min-width:120px"><h1>${dayName(day)}</h1><span class="small">${dparse(day).toLocaleDateString('en-ZA', {day:'numeric', month:'long'})}</span></div><button class="ic" data-a="day" data-n="1" aria-label="Next day" ${day >= shownToday ? 'disabled style="opacity:.25"' : ''}>${ic('next')}</button></div>${gear()}</div>
    ${week(T)}${plate(sum, T.kcal, es.map(e => e.icon || (e.mealId ? '🍱' : icon(e.name))))}
    <p class="left">${!es.length ? 'Your plate is empty. Tap + to add food.' : left >= 0 ? `${left.toLocaleString('en-ZA')} kcal left` : `${(-left).toLocaleString('en-ZA')} kcal above target`}</p>${macros(sum, T)}</header>
  ${installEvt ? `<div class="card row sp"><span>Put David's counter on your home screen</span><button class="btn" data-a="install">Install</button></div>` : ''}
  ${quoteCard()}${repeatCard(es)}${MEALS.map(m => mealBlock(m, es.filter(e => e.meal === m))).join('')}${es.length > 2 ? '<button class="btn alt wide" data-a="setNormal">Save this as my normal day</button>' : ''}${water(w, T)}
  <section class="card stack"><h2>Vitamins and minerals</h2>${microGrid(sum, T, miss, count)}${day === shownToday ? '<button class="btn wide" data-a="eatWhat">What to eat</button>' : ''}${MICROS.some(k => miss[k]) ? `<p class="small">Some foods you logged don't list every vitamin or mineral, so the real amounts may be higher.</p>` : ''}</section>
  <section class="card stack"><h2>Fibre, sugar and salt</h2>${others(sum, T)}</section>`;
}
const picOf = f => f.pic || f.img;
const tile = (f, xl = '') => `<span class="tile ${xl}">${picOf(f) ? `<img src="${esc(picOf(f))}" alt="" loading="lazy" data-e="${icon(f.name)}">` : icon(f.name)}</span>`;
function mealBlock(m, es) {
  const k = es.reduce((a, e) => a + (e.n.kcal || 0), 0), [e, t] = MEAL_LOOK[m];
  return `<section class="meal" style="--t:var(--${t})"><div class="top"><span class="e" aria-hidden="true">${e}</span><div class="grow"><h3>${m}</h3><span class="small" style="color:inherit">${es.length ? `${Math.round(k)} kcal` : 'Nothing yet'}</span></div><button class="add" data-a="add" data-m="${m}" aria-label="Add to ${m}">${ic('plus')}</button></div>
  ${(p => p && prefs().showPlan && !p.eaten.includes(day) ? `<div class="in"><div class="item"><button class="row grow" style="text-align:left" data-a="openRun" data-id="${p.id}"><span class="tile">${esc(allRecipes()[p.recipe].icon)}</span><span class="grow"><b>${esc(allRecipes()[p.recipe].name)}</b><span class="small">Planned, ${Math.round(planN(p).kcal)} kcal</span></span></button><button class="pill" data-a="eatPlan" data-id="${p.id}" data-d="${day}">Ate it</button></div></div>` : '')(planFor(day, m))}
  ${es.length ? `<div class="in list">${es.map(x => `<button class="item" data-a="editEntry" data-id="${x.id}">${x.mealId ? `<span class="tile">${esc(x.icon || '🍱')}</span>` : tile({name:x.name, pic:picOf(S.foods[x.foodId] || {})})}<span class="grow"><b>${esc(x.name)}</b><span class="small">${esc(x.amount)}</span></span><span class="k">${Math.round(x.n.kcal || 0)}</span></button>`).join('')}${es.length > 1 ? `<button class="txt wide" data-a="saveAsMeal" data-m="${m}">Save as a meal</button>` : ''}</div>` : ''}</section>`;
}

const foodRow = (f, a = 'pickFood') => `<button class="item" data-a="${a}" data-id="${esc(f.id)}">${tile(f)}<span class="grow"><b>${esc(f.name)}</b><span class="small">${f.brand ? esc(f.brand) + ', ' : ''}${Math.round(f.n.kcal)} kcal per 100 ${f.per}${f.src === 'off' && doubtful(f) ? '. Check the numbers' : ''}</span></span></button>`;
const mealRow = (m, a) => `<button class="item" data-a="${a}" data-id="${m.id}"><span class="tile">🍱</span><span class="grow"><b>${esc(m.name)}</b><span class="small">${m.items.length} item${m.items.length === 1 ? '' : 's'}, ${m.portions} portion${m.portions === 1 ? '' : 's'}</span></span><span class="k">${Math.round(mealPortion(m).kcal)}</span></button>`;
const mealPortion = m => { const t = total(m.items.map(i => i.n)); return Object.fromEntries(KEYS.map(k => [k, t.miss[k] === t.count ? null : t.sum[k]/m.portions])); };
const byName = o => Object.values(o).sort((a, b) => a.name.localeCompare(b.name));
const gear = () => `<button class="ic" data-a="tab" data-t="settings" aria-label="Settings">${ic('gear')}</button>`;
const head = (h, sub) => `<header class="hero slim"><div class="row sp"><div><h1>${h}</h1><span class="small">${sub}</span></div>${tab === 'settings' ? '' : gear()}</div></header>`;

function vFoods() {
  const f = byName(S.foods), m = byName(S.meals), g = usedFoods().general;
  return `${head('My foods', 'Products and meals you have saved')}<div class="tools"><button data-a="newPhoto">${ic('cam')}Photo of label</button><button data-a="newFood">${ic('pen')}Type it in</button><button data-a="newMeal">${ic('foods')}New meal</button></div>
  <section class="stack"><h2>Meals and recipes</h2>${m.length ? `<div class="card list" style="padding:4px 14px">${m.map(x => mealRow(x, 'editMeal')).join('')}</div>` : `<p class="mute">Group foods you often eat together, then log them in one go.</p>`}</section>
  <section class="stack"><h2>Products</h2>${f.length ? `<div class="shelf">${f.map(x => `<button data-a="editFood" data-id="${esc(x.id)}"><span class="pic">${picOf(x) ? `<img src="${esc(picOf(x))}" alt="" loading="lazy" data-e="${icon(x.name)}">` : icon(x.name)}</span><span class="cap"><b>${esc(x.name)}</b><span class="small">${x.brand ? esc(x.brand) + ', ' : ''}${Math.round(x.n.kcal)} kcal per 100&nbsp;${x.per}</span></span></button>`).join('')}</div>` : `<p class="mute">Log a product once, from a search, a barcode or a label photo, and it is saved here with all its nutrition values. It then comes up first when you search, even offline.</p>`}</section>
  ${g.length ? `<section class="stack"><h2>General foods you've logged</h2><div class="card list" style="padding:4px 14px">${g.slice(0, 20).map(x => foodRow(x, 'logFood')).join('')}</div></section>` : ''}`;
}

// ---------- History ----------
let span = 7, back = 0, pickDay = null;
function vProgress() {
  const T = targets(), end = dadd(shownToday, -back*span), days = Array.from({length:span}, (_, i) => dadd(end, i-span+1));
  const data = days.map(d => { const es = entries(d); return {d, n:es.length, t:total(es.map(e => e.n)), w:S.days[d]?.water || 0}; });
  const on = data.filter(x => x.n), avg = Object.fromEntries(KEYS.map(k => [k, on.length ? on.reduce((a, x) => a + x.t.sum[k], 0)/on.length : 0]));
  const W = 340, H = 190, L = 36, B = 24, max = Math.max(T.kcal*1.25, ...data.map(x => x.t.sum.kcal))*1.05, y = v => 8 + (H-B-8)*(1-v/max), step = (W-L)/span, bw = step*(span === 7 ? .62 : .7);
  const tick = max > 3000 ? 1000 : 500, ticks = []; for (let v = 0; v < max; v += tick) ticks.push(v);
  const sel = data.find(x => x.d === pickDay), dl = d => dparse(d).toLocaleDateString('en-ZA', {day:'numeric', month:'short'});
  const ws = data.filter(x => x.w);
  return `${head('History', 'What you ate over time')}<div class="seg"><button data-a="span" data-n="7" aria-pressed="${span === 7}">Week</button><button data-a="span" data-n="28" aria-pressed="${span === 28}">4 weeks</button></div>
  <div class="row sp"><button class="ic" data-a="period" data-n="1" aria-label="Earlier">${ic('back')}</button><b>${dl(days[0])} to ${dl(end)}</b><button class="ic" data-a="period" data-n="-1" aria-label="Later" ${back ? '' : 'disabled style="opacity:.25"'}>${ic('next')}</button></div>
  <section class="card stack"><h2>Calories</h2><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Calories per day">
    ${ticks.map(v => `<line class="g" x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}
    ${data.map((x, i) => { const X = L + i*step + (step-bw)/2, h = Math.max(0, y(0)-y(x.t.sum.kcal)), r = Math.min(4, h, bw/2); const ps = MAC.map(([k, c]) => x.t.sum[k]*c), pt = ps[0]+ps[1]+ps[2]; let base = y(0); return `${h ? `<clipPath id="c${i}"><path d="M${X} ${y(0)}v${-(h-r)}q0 ${-r} ${r} ${-r}h${bw-2*r}q${r} 0 ${r} ${r}v${h-r}z"/></clipPath><g clip-path="url(#c${i})" class="${sel && sel !== x ? 'dim' : ''}">${pt ? ps.map((p, j) => { const q = h*p/pt; base -= q; return `<rect x="${X}" y="${base}" width="${bw}" height="${Math.max(0, q-(j < 2 ? 1.5 : 0))}" transform="translate(0 ${0})" fill="var(--${MAC[j][0]})"/>`; }).join('') : `<rect x="${X}" y="${y(0)-h}" width="${bw}" height="${h}" fill="var(--track)"/>`}</g>` : ''}${span === 7 || i % 7 === 6 ? `<text x="${L+(i+.5)*step}" y="${H-6}" text-anchor="${span === 7 ? 'middle' : 'end'}">${span === 7 ? dparse(x.d).toLocaleDateString('en-ZA', {weekday:'short'}) : dl(x.d)}</text>` : ''}<rect data-a="chartDay" data-d="${x.d}" x="${L+i*step}" y="0" width="${step}" height="${H-B}" fill="transparent"/>`; }).join('')}
    <line class="t" x1="${L}" x2="${W}" y1="${y(T.kcal)}" y2="${y(T.kcal)}" pointer-events="none"/></svg><div class="key"><span style="--c:var(--protein)">Protein</span><span style="--c:var(--carb)">Carbs</span><span style="--c:var(--fat)">Fat</span></div>
    ${sel ? `<div class="row sp"><span>${dayName(sel.d)}, ${dl(sel.d)}: <b>${Math.round(sel.t.sum.kcal).toLocaleString('en-ZA')} kcal</b></span><button class="txt" data-a="goDay" data-d="${sel.d}">Open day</button></div>` : `<span class="small">Dashed line: your target of ${T.kcal.toLocaleString('en-ZA')} kcal. Tap a bar for that day.</span>`}</section>
  ${weightCard()}${on.length ? `<section class="card stack"><div><h2>Average day</h2><span class="small">Over the ${on.length} day${on.length === 1 ? '' : 's'} you logged food: ${Math.round(avg.kcal).toLocaleString('en-ZA')} kcal${ws.length ? `, ${(ws.reduce((a, x) => a+x.w, 0)/ws.length/1000).toFixed(1)} litres water` : ''}</span></div>${macros(avg, T)}</section>
  <section class="card stack"><h2>Vitamins and minerals, average day</h2>${microGrid(avg, T, {}, 0)}</section><section class="card">${others(avg, T)}</section>` : `<p class="mute">Nothing logged in this period.</p>`}`;
}

// ---------- Profile and settings ----------
const F = (l, id, v, o = '') => `<label class="f">${l}<input type="text" inputmode="decimal" id="${id}" value="${esc(v ?? '')}" ${o}></label>`;
function profileForm(p = {}) {
  return `<div class="two">${F('Age','p-age',p.age)}<label class="f">Sex<select id="p-sex"><option value="">Choose</option><option value="m" ${p.sex === 'm' ? 'selected' : ''}>Male</option><option value="f" ${p.sex === 'f' ? 'selected' : ''}>Female</option></select></label>${F('Weight (kg)','p-weight',p.weight)}${F('Height (cm)','p-height',p.height)}</div>
  <label class="f">Activity<select id="p-activity">${ACTIVITY.map(([v, l]) => `<option value="${v}" ${(p.activity || '1.375') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
}
const welcome = () => `<header class="hero" style="padding-bottom:30px">${plate({kcal:1500, protein:75, carb:180, fat:53}, 2200, ['🍅','🥑','🍗','🍚','🥕','🍌']).replace(/<text x="150"[^]*?<\/text><text x="150"[^]*?<\/text>/, '<text x="150" y="166" text-anchor="middle" font-size="46">🍽️</text>')}<div style="text-align:center"><h1>Welcome to David's counter</h1><p class="small" style="font-size:16px;margin-top:6px">Fill in your details to work out your daily targets. You can change them later.</p></div></header>${profileForm()}<button class="btn wide" data-a="saveProfile">Start</button><p class="small">Your food log and details stay on this phone. When you search online or scan a new barcode, only that search word or barcode is sent, to Open Food Facts or TheMealDB. When you name a new product, its name is sent to Open Food Facts to find a picture.</p><button class="txt" data-a="restorePick">Restore from a backup</button>`;
function vSettings() {
  const T = targets(), c = calcTargets(profile()), o = S.kv.targets?.v || {}, lb = S.kv.backup?.t;
  return `${head('Settings', 'Your details, targets and backups')}<section class="card stack"><h2>About you</h2>${profileForm(profile())}<button class="btn" data-a="saveProfile">Save details</button></section>
  <section class="card stack"><h2>My preferences</h2><p class="small">Diet, favourites, dislikes, packed lunches, cooking sessions and more.</p><button class="btn alt" data-a="prefsOpen">Open my preferences</button></section><section class="card stack"><h2>Daily targets</h2><p class="small">Calories are set to keep your weight steady, using your age, sex, height, weight and activity. Vitamin and mineral targets depend on age and sex, not weight.</p>
  <table>${['kcal','protein','carb','fat','fibre',...MICROS].map(k => `<tr><td>${NUT[k].name}${o[k] != null ? ' <span class="small">(yours)</span>' : ''}</td><td>${fmt(T[k], k)} ${NUT[k].unit}</td></tr>`).join('')}<tr><td>Water</td><td>${T.water} ml</td></tr></table>
  <button class="btn alt" data-a="editTargets">Change targets</button>
  <details><summary>How these are worked out</summary><p class="small">Calories: Mifflin-St Jeor formula times activity. Macros: 20% protein, 50% carbs, 30% fat. Fibre: 14 g per 1,000 kcal. Vitamins and minerals: US and Canadian recommended intakes (National Academies), with iron raised 1.8 times for vegetarian and vegan diets. Sodium and saturated fat limits: World Health Organization. Water: about 80% of the European (EFSA) total intake, the rest comes from food. These are averages for healthy adults, not medical advice. Pregnancy, breastfeeding and medical conditions change them.</p></details></section>
  <section class="card stack"><h2>Backup</h2><p class="small">Your history, kitchen and plans are only on this phone. Clearing Chrome's site data or uninstalling can delete it, so save a backup now and then.${lb ? ` Last backup: ${new Date(lb).toLocaleDateString('en-ZA', {day:'numeric', month:'long', year:'numeric'})}.` : ''}</p><div class="two"><button class="btn alt" data-a="backup">Save backup</button><button class="btn alt" data-a="restorePick">Restore</button></div><p class="small">Restore also loads a preferences file, which keeps your history.</p></section>
  <section class="card stack"><h2>App</h2>${installEvt ? `<button class="btn" data-a="install">Install on this phone</button>` : ''}<p>Version <span id="ver">…</span></p><p class="small" id="scan">Checking label scanner…</p><button class="btn alt" data-a="checkUpdate">Check for updates</button><p class="small">General food values: USDA National Nutrient Database (SR28). They describe US foods, so local products can differ a little. It has no iodine, so iodine comes from a US National Institutes of Health table and covers only a few foods, like milk, eggs, cheddar and iodised salt. Vitamin E is missing for some foods too. Carbs exclude fibre, as on South African labels.</p><p class="small">Online products: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener" style="color:var(--link)">Open Food Facts</a>, made by volunteers and shared under the Open Database License. Only your search word, barcode or a new product's name is sent.</p><p class="small">Online recipes: <a href="https://www.themealdb.com" target="_blank" rel="noopener" style="color:var(--link)">TheMealDB</a>.</p></section>`;
}
async function fillVersion() {
  const c = navigator.serviceWorker?.controller, v = $('#ver');
  if (c) { const ch = new MessageChannel(); ch.port1.onmessage = e => { if (v) v.textContent = e.data; }; c.postMessage('version', [ch.port2]); } else v.textContent = 'not installed for offline use yet';
  const ok = await scannerReady(), s = $('#scan'); if (s) s.textContent = ok ? 'Label scanner is ready and works offline.' : 'Label scanner still needs to download. Open the app once with internet.';
}

// ---------- Add food ----------
function openAdd(meal, pick) {
  const h = new Date().getHours(); meal = meal || (h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 22 ? 'Supper' : 'Snacks');
  push({kind:'add', title: pick ? 'Add an ingredient' : 'Add to ' + meal.toLowerCase(), meal, pick, q:'', on:null,
    view() { return `<input type="search" id="q" placeholder="Search foods, like tomato" aria-label="Search foods" autocomplete="off" value="${esc(this.q)}"><div class="tools"><button data-a="newPhoto">${ic('cam')}Photo of label</button><button data-a="barcode">${ic('code')}Barcode</button><button data-a="newFood">${ic('pen')}Type it in</button></div><div id="res" class="stack"></div>`; },
    after() { const i = $('#q', this.el); i.oninput = () => { this.q = i.value; this.results(); }; i.onkeydown = e => { if (e.key === 'Enter') { i.blur(); A.online(); } }; this.results(); },
    results() { $('#res', this.el).innerHTML = searchView(this.q, !this.pick) + onlineView(this); }});
}
const stem = w => w.length < 4 ? w : w.replace(/ies$/, 'y').replace(/oes$/, 'o').replace(/([^s])s$/, '$1');
const words = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9%]+/).filter(Boolean);
function match(list, q, limit) {
  const ws = words(q).map(stem), out = [];
  for (const f of list) {
    const nm = words(f.name), hay = nm.concat(words((f.alias || '') + ' ' + (f.brand || '')));
    if (!ws.every(w => hay.some(h => h.startsWith(w) || stem(h).startsWith(w)))) continue;
    out.push([(nm[0] && stem(nm[0]).startsWith(ws[0]) ? 0 : 10) + (hay.some(h => stem(h) === ws[0]) ? 0 : 3) + nm.length*.2, f]);
  }
  return out.sort((a, b) => a[0]-b[0]).slice(0, limit).map(x => x[1]);
}
function onlineView(l) {
  const q = l.q.trim(); if (q.length < 3) return '';
  if (!navigator.onLine) return `<p class="small">You're offline, so this shows saved and built-in foods.</p>`;
  const o = l.on?.q === q ? l.on : null;
  if (!o) return `<button class="web" data-a="online">${ic('globe')}Search online for “${esc(q)}”</button>`;
  const all = groupProducts(o.list), groups = all.filter(g => !g.some(f => S.foods[f.id])), shown = l.all === q ? groups : groups.slice(0, 8);
  const list = sec('Online products', shown.flatMap(g => { const open = l.open?.has(g[0].id), n = g.length-1; return [n ? foodRow(g[0]).replace('<button class="item"', '<div class="item grp"><button class="row grow"') + `<button class="pill" data-a="similar" data-id="${esc(g[0].id)}" aria-expanded="${!!open}" aria-label="${open ? 'Hide' : 'Show'} ${n} similar">${open ? 'Hide' : '+' + n}</button></div>` : foodRow(g[0]), ...(open ? g.slice(1).map(f => foodRow(f).replace('class="item"', 'class="item sub"')) : [])]; }))
    + (shown.length < groups.length ? `<button class="btn alt wide" data-a="allOnline">Show ${groups.length-shown.length} more</button>` : '') + (all.length > groups.length ? '<p class="small">Products you already saved are at the top.</p>' : '');
  if (o.state === 'busy') return list + `<p class="mute" role="status">Searching online…</p>`;
  if (o.state === 'fail') return `<p class="note">The online database didn't answer. Built-in foods still work.</p><button class="web" data-a="online">${ic('globe')}Try again</button>`;
  const again = o.list.partial ? `<p class="small">Part of the online database was busy, so some products may be missing.</p><button class="web" data-a="online">${ic('globe')}Search again</button>` : '';
  if (list || again) return list + again;
  return list || `<p class="note">No online product with nutrition values matches “${esc(q)}”. Try the brand name, scan the barcode, or take a photo of the label.</p>`;
}
const sec = (h, rows) => rows.length ? `<section><h3>${h}</h3><div class="card list" style="padding:4px 14px;margin-top:8px">${rows.join('')}</div></section>` : '';
// Everything you have logged before, so it comes up first next time.
function usedFoods() {
  const count = {}; for (const e of Object.values(S.log)) if (e.foodId) count[e.foodId] = (count[e.foodId] || 0) + 1;
  return {count, general:Object.keys(count).filter(id => id[0] === 'u' && !S.foods[id]).map(foodById).filter(f => f?.builtin).sort((a, b) => count[b.id]-count[a.id])};
}
function searchView(q, withMeals) {
  if (!q.trim()) {
    const seen = new Set(), rec = [];
    for (const e of Object.values(S.log).sort((a, b) => b.t-a.t)) { if (!e.foodId || seen.has(e.foodId)) continue; seen.add(e.foodId); const f = foodById(e.foodId); if (f) rec.push(f); if (rec.length >= 15) break; }
    const mine = byName(S.foods).filter(f => !seen.has(f.id));
    return (withMeals ? sec('Meals', byName(S.meals).map(m => mealRow(m, 'pickMeal'))) : '') + sec('Recent', rec.map(f => foodRow(f))) + sec('My products', mine.map(f => foodRow(f))) || '<p class="mute">Search for general foods like tomato, eggs or pap. For a branded product, take a photo of its label.</p>';
  }
  const used = usedFoods(), meals = withMeals ? match(Object.values(S.meals), q, 5) : [], mine = match([...Object.values(S.foods), ...used.general], q, 12).sort((a, b) => (used.count[b.id] || 0) - (used.count[a.id] || 0)), got = new Set(mine.map(f => f.id)), com = match(USDA, q, 15).filter(f => !got.has(f.id)), rest = q.trim().length > 2 ? match(more(), q, 12).filter(f => !got.has(f.id)) : [];
  return sec('Meals', meals.map(m => mealRow(m, 'pickMeal'))) + sec('Your foods', mine.map(f => foodRow(f))) + sec('General foods', com.map(f => foodRow(f))) + sec('More foods (US names)', rest.map(f => foodRow(f)))
    || `<p class="mute">“${esc(q)}” isn't in your saved or built-in foods.</p>`;
}

// ---------- Amount ----------
const nutTable = n => `<table>${KEYS.map(k => `<tr><td class="${/^of/.test(NUT[k].name) ? 'in' : ''}">${NUT[k].name}</td><td>${n[k] == null ? '<span class="mute">unknown</span>' : `${fmt(n[k], k)} ${NUT[k].unit}`}</td></tr>`).join('')}</table>`;
const cleanQty = q => String(Math.round(q*100)/100);
function amountLayer({food, meal, pick, entry}) {
  const us = unitsFor(food); let u = 0, q = '1';
  if (entry) { u = us.findIndex(x => x.l === entry.unit && Math.abs(x.g*entry.qty - entry.g) < .5); if (u < 0) { u = us.findIndex(x => x.l === food.per); q = cleanQty(entry.g); } else q = cleanQty(entry.qty); }
  else { const last = Object.values(S.log).filter(e => e.foodId === food.id).sort((a, b) => b.t-a.t)[0]; const i = last ? us.findIndex(x => x.l === last.unit) : -1; if (i >= 0) { u = i; q = cleanQty(last.qty); } else if (us[0].g === 1) q = '100'; }
  return {kind:'amount', title: entry ? 'Edit entry' : pick ? 'How much goes in?' : 'How much?', food, meal, pick, entry, us, u, q,
    right: !S.foods[food.id] || food.builtin ? '' : `<button class="ic" data-a="editFood" data-id="${food.id}" aria-label="Edit product">${ic('pen')}</button>`,
    view() { return `<div class="row" style="gap:16px">${tile(food, 'xl')}<div class="grow"><h1 style="font-size:${food.name.length > 40 ? 20 : 25}px">${esc(food.name)}</h1>${food.brand ? `<span class="small">${esc(food.brand)}</span>` : ''}</div></div>${food.src === 'off' && !entry ? `<p class="${doubtful(food) ? 'note' : 'small'}">${doubtful(food) ? "This online entry's numbers are incomplete or don't add up. Compare them with the pack." : 'From Open Food Facts, added by volunteers. Compare with the pack if it matters.'}</p>` : ''}
      <label class="f">Amount<input type="text" inputmode="decimal" id="qty" value="${esc(this.q)}"></label><div class="chips">${this.us.map((x, i) => `<button data-a="unit" data-i="${i}" aria-pressed="${i === this.u}">${esc(x.l)}${x.note ? ` <small>${x.note}</small>` : ''}</button>`).join('')}</div>
      ${pick ? '' : `<label class="f">Meal<select id="ml">${MEALS.map(m => `<option ${m === this.meal ? 'selected' : ''}>${m}</option>`).join('')}</select></label>`}
      <button class="btn wide" data-a="saveAmount">${entry ? 'Save changes' : pick ? 'Add ingredient' : 'Log it'}</button>${entry ? `<button class="txt del" data-a="delEntry" data-id="${entry.id}">Delete this entry</button>` : ''}<div id="pv" class="card"></div>`; },
    after() { const i = $('#qty', this.el), m = $('#ml', this.el); i.oninput = () => { this.q = i.value; this.pv(); }; i.onfocus = () => i.select(); if (m) m.onchange = () => this.meal = m.value; this.pv(); },
    grams() { const v = num(this.q); return v ? v*this.us[this.u].g : 0; },
    pv() { const g = this.grams(); $('#pv', this.el).innerHTML = `<div class="row sp"><h3>${g ? `${Math.round(g*10)/10} ${food.per}` : 'Enter an amount'}</h3></div>` + nutTable(scale(food.n, g/100)); }};
}
const amountText = l => { const x = l.us[l.u], v = cleanQty(num(l.q)); return x.g === 1 && !x.note ? `${v} ${x.l}` : `${v} × ${x.l} (${Math.round(l.grams())} ${l.food.per})`; };
function portionLayer(m, meal, entry) {
  return {kind:'portion', title: entry ? 'Edit entry' : 'How many portions?', m, meal, entry, q: entry ? cleanQty(entry.qty) : '1',
    view() { return `<div class="row" style="gap:16px"><span class="tile xl">${esc(m.icon || '🍱')}</span><h1 class="grow">${esc(m.name)}</h1></div><label class="f">Portions<input type="text" inputmode="decimal" id="qty" value="${esc(this.q)}"></label><label class="f">Meal<select id="ml">${MEALS.map(x => `<option ${x === this.meal ? 'selected' : ''}>${x}</option>`).join('')}</select></label><button class="btn wide" data-a="savePortion">${entry ? 'Save changes' : 'Log it'}</button>${entry ? `<button class="txt del" data-a="delEntry" data-id="${entry.id}">Delete this entry</button>` : ''}<div id="pv" class="card"></div>`; },
    after() { const i = $('#qty', this.el), s = $('#ml', this.el); i.oninput = () => { this.q = i.value; this.pv(); }; s.onchange = () => this.meal = s.value; this.pv(); },
    one() { return entry ? scale(entry.n, 1/entry.qty) : mealPortion(m); },
    pv() { $('#pv', this.el).innerHTML = nutTable(scale(this.one(), num(this.q) || 0)); }};
}

// ---------- Product editor ----------
const blank = () => ({name:'', brand:'', barcode:'', per:'g', serving:null, basis:'100', eu:'kJ', measures:[], v:Object.fromEntries(KEYS.map(k => [k, '']))});
function editor(food, opts = {}) {
  const d = blank();
  if (food) { Object.assign(d, {id:food.id, name:food.name, brand:food.brand, barcode:food.barcode, per:food.per, serving:food.serving, photo:food.photo, pic:food.pic, img:food.img, src:food.src, measures:(food.measures || []).map(x => [...x])}); for (const k of KEYS) d.v[k] = food.n[k] == null ? '' : val(k === 'kcal' ? food.n[k]*KJ : food.n[k]); }
  if (opts.barcode) d.barcode = opts.barcode;
  return {kind:'editor', close() { clearTimeout(this.pt); if (S.kv.draft) del('kv', 'draft'); }, title: food ? 'Edit product' : 'New product', d, opts, note:'',
    view() {
      const row = k => `<label for="n-${k}" class="${/^of/.test(NUT[k].name) ? 'in' : ''}">${NUT[k].name}</label><div class="uin"><input type="text" inputmode="decimal" id="n-${k}" data-n="${k}" ${this.scan?.unsure?.includes(k) ? 'class="ck"' : ''} value="${esc(d.v[k])}"><span>${k === 'kcal' ? d.eu : NUT[k].unit}</span></div>`;
      return `<label class="f">Name<input type="text" id="e-name" value="${esc(d.name)}" placeholder="Brand, flavour and type, like Fair Cape guava yoghurt"></label><div class="row" style="gap:16px"><span id="e-tile">${tile(d, 'xl')}</span><div class="grow stack" style="gap:8px"><b>Product picture (optional)</b><div class="two"><button class="btn alt" data-a="pic">Camera</button><button class="btn alt" data-a="picGal">Gallery</button></div></div></div><div id="pics"></div><button class="btn ${d.photo ? 'alt' : ''} wide" data-a="photo">${ic('cam')}${d.photo ? 'Take another photo' : 'Take a photo of the label'}</button><button class="txt" data-a="photoGal">Choose a label photo from the gallery</button>${this.note}
      ${d.photo ? `<details ${this.scan ? 'open' : ''}><summary>Label photo</summary><img src="${d.photo}" alt="Label photo" style="width:100%;border-radius:14px"></details>` : ''}
      <div class="two"><label class="f">Brand (optional)<input type="text" id="e-brand" value="${esc(d.brand)}"></label><label class="f">Barcode (optional)<input type="text" inputmode="numeric" id="e-barcode" value="${esc(d.barcode)}"></label></div>
      <div class="two">${F('Serving size','e-serving',val(d.serving))}<label class="f">Measured in<select id="e-per"><option value="g" ${d.per === 'g' ? 'selected' : ''}>grams (g)</option><option value="ml" ${d.per === 'ml' ? 'selected' : ''}>millilitres (ml)</option></select></label></div>
      <section class="stack"><h2>Values from the label</h2><div class="seg"><button data-a="basis" data-v="100" aria-pressed="${d.basis === '100'}">Per 100 ${d.per}</button><button data-a="basis" data-v="serving" aria-pressed="${d.basis === 'serving'}">Per serving</button></div>
      ${this.scan && Object.values(this.scan.rows).some(r => r.length > 1) ? `<button class="btn alt" data-a="column">Wrong column? Use the other one</button>` : ''}
      <div class="seg"><button data-a="eu" data-v="kJ" aria-pressed="${d.eu === 'kJ'}">Energy in kJ</button><button data-a="eu" data-v="kcal" aria-pressed="${d.eu === 'kcal'}">Energy in kcal</button></div>
      <div class="nt">${KEYS.slice(0, 8).map(row).join('')}</div><p class="small">For carbs, use “glycaemic” or “available” carbohydrate if the label shows it.</p><h3>Vitamins and minerals</h3><p class="small">Leave blank if the label doesn't show them.</p><div class="nt">${MICROS.map(row).join('')}</div><div id="chk"></div></section>
      <section class="stack"><h2>Household measures</h2><p class="small">Optional. For example, 1 tbsp weighs 15 ${d.per}.</p>${d.measures.map(([l, g], i) => `<div class="row"><input type="text" data-ml="${i}" value="${esc(l)}" placeholder="tbsp, slice, cup" aria-label="Measure name"><input type="text" inputmode="decimal" data-mg="${i}" value="${esc(g ?? '')}" placeholder="${d.per}" aria-label="Weight" style="max-width:90px"><button class="ic" data-a="delMeasure" data-i="${i}" aria-label="Remove measure">${ic('x')}</button></div>`).join('')}<button class="btn alt" data-a="addMeasure">Add a measure</button></section>
      <button class="btn wide" data-a="saveFood">Save product</button>${food ? `<button class="txt del" data-a="delFood" data-id="${food.id}">Delete product</button>` : ''}`; },
    after() {
      const q = s => $(s, this.el); for (const k of ['name','brand']) q('#e-'+k).onchange = () => this.pics(); this.pics(); for (const k of ['name','brand','barcode']) q('#e-'+k).oninput = e => { d[k] = e.target.value; if (k !== 'barcode') { clearTimeout(this.pt); this.pt = setTimeout(() => this.pics(), 1200); } };
      q('#e-serving').oninput = e => d.serving = num(e.target.value); q('#e-per').onchange = e => { d.per = e.target.value; redraw(); };
      this.el.querySelectorAll('[data-n]').forEach(i => i.oninput = () => { d.v[i.dataset.n] = i.value; i.classList.remove('ck'); if (this.scan?.unsure) this.scan.unsure = this.scan.unsure.filter(k => k !== i.dataset.n); this.check(); });
      this.el.querySelectorAll('[data-ml]').forEach(i => i.oninput = () => d.measures[i.dataset.ml][0] = i.value); this.el.querySelectorAll('[data-mg]').forEach(i => i.oninput = () => d.measures[i.dataset.mg][1] = i.value); this.check(); },
    // Look up pictures for the typed name. Never replaces a picture you took or chose.
    async pics() {
      clearTimeout(this.pt); if (!this.el.isConnected) return;
      const name = fullName(d), box = () => $('#pics', this.el); if (!name) return;
      if (this.pq !== name) { this.pq = name; this.pl = null; if (d.auto) { d.img = ''; d.auto = false; this.showPic(); } if (!picOf(d) && navigator.onLine) box().innerHTML = '<p class="small" role="status">Looking for a picture…</p>'; else if (picOf(d)) { this.pl = []; return this.showPic(); }
        const l = await findPics(name).catch(() => []); if (this.pq !== name) return; this.pl = l; if (!picOf(d) && l[0]?.sure && !d.noPic) { d.img = l[0].img; d.auto = true; } }
      else if (box()?.innerHTML) return; // already shown: redrawing now would swallow the tap that left the name box
      if (box() && this.pl) this.showPic(); },
    showPic() { $('#e-tile', this.el).innerHTML = tile(d, 'xl'); const l = this.pl || [], name = fullName(d), more = `<div class="two" style="margin-top:8px"><button class="btn alt" data-a="gImages">Find on Google</button><button class="btn alt" data-a="pastePic">Paste picture</button></div><p class="small" style="margin-top:6px">On Google, tap the picture you like, hold your finger on it and choose Copy image. When you come back it is added for you. If it isn't, tap Paste picture.</p>`; if (!name) return $('#pics', this.el).innerHTML = ''; if (picOf(d) && !d.auto && !l.length || d.pic) return $('#pics', this.el).innerHTML = '<p class="small">Want a better picture?</p>' + more;
      $('#pics', this.el).innerHTML = (l.length ? `<p class="small">${d.auto ? 'Found this product online. For a better picture, use Google.' : l[0].sure ? 'Tap a picture to use it.' : 'Your exact product isn\'t in the free database. Google will have it, or tap one of these.'}</p><div class="pics">${l.map((p, i) => `<button data-a="usePic" data-i="${i}" aria-pressed="${d.img === p.img}" aria-label="${esc(p.name)}"><img src="${esc(p.img)}" alt="" data-e="${icon(d.name)}"></button>`).join('')}</div>` : '<p class="small">The free database has no picture for this. Google will have one.</p>') + more; },
    raw() { const n = {}; for (const k of KEYS) n[k] = num(d.v[k]); if (n.kcal != null && d.eu === 'kJ') n.kcal /= KJ; return n; },
    problem() {
      const n = this.raw(), c = energyCheck(n), u = d.eu === 'kJ' ? KJ : 1;
      if (d.basis === '100' && KEYS.some(k => NUT[k].unit === 'g' && n[k] > 100)) return `One of the values is over 100 g per 100 ${d.per}. A decimal comma may have been missed.`;
      if (n.sugar != null && n.carb != null && n.sugar > n.carb + .5) return 'Sugar is higher than total carbs. Check both numbers.';
      if (n.sat != null && n.fat != null && n.sat > n.fat + .2) return 'Saturated fat is higher than total fat. Check both numbers.';
      if (c && !c.ok) return `These numbers don't quite add up: the protein, carbs and fat come to about ${Math.round(c.est*u)} ${d.eu}, but energy says ${Math.round(n.kcal*u)}. Check for a missed comma.`; },
    check() { const p = this.problem(), c = energyCheck(this.raw()); $('#chk', this.el).innerHTML = p ? `<p class="note">${p}</p>` : c ? '<p class="note ok">Energy matches the protein, carbs and fat.</p>' : ''; }};
}
const fullName = d => { const b = (d.brand || '').trim(), n = (d.name || '').trim(); return n && (n.toLowerCase().includes(b.toLowerCase()) ? n : `${b} ${n}`); };
function applyScan(l, col) {
  const p = l.scan, n = pickColumn(p, col), d = l.d; l.col = col;
  for (const k of KEYS) if (p.rows[k]) d.v[k] = n[k] == null ? '' : val(k === 'kcal' ? Math.round(n[k]*(d.eu === 'kJ' ? KJ : 1)) : n[k]);
}

// ---------- Photo: crop, then read ----------
// The camera runs inside the app. Opening the phone's own camera app can make Android close this app and lose the photo.
let camFor, camPic;
function pickFile(l, pic, capture) { camFor = l; camPic = pic; const c = $('#cam'); capture ? c.setAttribute('capture', 'environment') : c.removeAttribute('capture'); c.value = ''; c.click(); }
function askPhoto(l, pic, gallery) { if (gallery || !navigator.mediaDevices?.getUserMedia) return pickFile(l, pic, !gallery); push(cameraLayer(l, pic)); }
async function toCanvas(src) {
  const bmp = src instanceof Blob ? await createImageBitmap(src, {imageOrientation:'from-image'}) : src, w = bmp.videoWidth || bmp.width, h = bmp.videoHeight || bmp.height, k = Math.min(1, 3000/Math.max(w, h)), c = document.createElement('canvas');
  if (!w) throw new Error('empty'); c.width = w*k; c.height = h*k; c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.(); return c;
}
function setPic(l, c, whole) { const N = 520, m = (whole ? Math.max : Math.min)(c.width, c.height), k = N/m, o = document.createElement('canvas'), x = o.getContext('2d'); o.width = o.height = N; x.imageSmoothingQuality = 'high'; x.fillStyle = '#fff'; x.fillRect(0, 0, N, N); x.drawImage(c, (N-c.width*k)/2, (N-c.height*k)/2, c.width*k, c.height*k); l.d.pic = o.toDataURL('image/jpeg', .86); l.want = false; l.d.auto = false; }
$('#cam').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const c = await toCanvas(f); if (camPic) { setPic(camFor, c, true); return redraw(); } push(cropLayer(c, camFor)); }
  catch { toast('That file could not be opened as a photo.'); }
};
// How sharp a picture is: fine edges compared with its overall contrast. Print that can be read scores well above BLURRY.
const BLURRY = .0035;
function sharpness(c) {
  const k = Math.min(1, 1400/Math.max(c.width, c.height)), o = resized(c, c.width*k, c.height*k), w = o.width, h = o.height, d = o.getContext('2d').getImageData(0, 0, w, h).data, g = new Float32Array(w*h); let m = 0;
  for (let i = 0; i < g.length; i++) { g[i] = .3*d[i*4] + .59*d[i*4+1] + .11*d[i*4+2]; m += g[i]; } m /= g.length;
  let e = 0, v = 0; for (let y = 1; y < h-1; y++) for (let x = 1; x < w-1; x++) { const i = y*w+x, l = 4*g[i]-g[i-1]-g[i+1]-g[i-w]-g[i+w]; e += l*l; v += (g[i]-m)**2; }
  return v ? e/v : 0;
}
function cameraLayer(target, pic) {
  return {kind:'camera', title: pic ? 'Product picture' : 'Photo of the label', target, pic, zoom: pic ? 1 : 2,
    view: () => `<div class="cam shot ${pic ? 'sq' : ''}"><video playsinline muted></video><i class="foc" hidden></i></div><p class="small" id="cs" style="text-align:center">${pic ? 'Fit the product in the square. Tap the picture to focus.' : 'Hold the phone about 20 cm away. If it looks blurry, move back and zoom in. Tap the table to focus.'}</p><div class="chips" id="cz" style="justify-content:center"></div><button class="shutter" data-a="snap" aria-label="Take the photo"></button><div class="two"><button class="btn alt" data-a="camPhone">Phone camera</button><button class="btn alt" data-a="camGallery">Gallery</button></div><p class="small">Photos taken here are not saved to your gallery. The phone camera is the sharpest, but Android sometimes restarts the app after it. What you typed comes back.</p>`,
    async open(id) {
      this.stream?.getTracks().forEach(t => t.stop());
      return this.stream = await navigator.mediaDevices.getUserMedia({video:{...(id ? {deviceId:{exact:id}} : {facingMode:'environment'}), width:{ideal:3840}, height:{ideal:2160}}}); },
    async after() {
      const v = $('video', this.el);
      try {
        await this.open(this.lens || prefs().lens).catch(() => this.open());
        // Phones have several back cameras. The first one is the main one, the only one that is sharp enough for small print.
        this.backs = (await navigator.mediaDevices.enumerateDevices()).filter(x => x.kind === 'videoinput' && /back|rear|environment/i.test(x.label)).sort((a, b) => a.label.localeCompare(b.label, 'en', {numeric:true}));
        const now = () => this.stream.getVideoTracks()[0].getSettings().deviceId;
        if (!this.lens && !prefs().lens && this.backs.length > 1 && now() !== this.backs[0].deviceId) await this.open(this.backs[0].deviceId).catch(() => this.open());
        this.lens = now();
      } catch { const s = $('#cs', this.el); if (s) s.innerHTML = '<span class="note" style="display:block">The camera is blocked. In Chrome, open the site settings for this app and allow the camera, or use one of the buttons below.</span>'; return; }
      if (this.done) return this.close(); v.srcObject = this.stream; await v.play().catch(() => {});
      const t = this.stream.getVideoTracks()[0], c = this.caps = t.getCapabilities?.() || {};
      if (c.focusMode?.includes('continuous')) await t.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(() => {});
      if (c.zoom) await this.setZoom(this.zoom); this.tools();
      v.onclick = async e => { const b = v.getBoundingClientRect(), x = (e.clientX-b.left)/b.width, y = (e.clientY-b.top)/b.height, f = $('.foc', this.el); f.style = `left:${x*100}%;top:${y*100}%`; f.hidden = false; clearTimeout(this.ft); this.ft = setTimeout(() => f.hidden = true, 900); await t.applyConstraints({advanced:[{pointsOfInterest:[{x, y}], ...(c.focusMode?.includes('single-shot') ? {focusMode:'single-shot'} : {})}]}).catch(() => {}); }; },
    async setZoom(z) { const c = this.caps.zoom, t = this.stream.getVideoTracks()[0]; this.zoom = Math.min(c.max, Math.max(c.min, z)); await t.applyConstraints({advanced:[{zoom:this.zoom}]}).catch(() => {}); },
    tools() { const c = this.caps, b = (a, v, on, l) => `<button data-a="${a}" data-v="${v}" aria-pressed="${on}">${l}</button>`; $('#cz', this.el).innerHTML = (c.zoom?.max >= 1.5 ? [1, 2, 3].filter(z => z <= c.zoom.max && z >= c.zoom.min).map(z => b('camZoom', z, this.zoom === z, z + '×')).join('') : '') + (c.torch ? b('camTorch', 1, !!this.torch, 'Light') : '') + (this.backs?.length > 1 ? b('camLens', 1, false, 'Switch lens') : ''); },
    async shoot() {
      const v = $('video', this.el), t = this.stream?.getVideoTracks()[0]; if (!t || !v.videoWidth) return null;
      let best = null, bs = -1; const add = c => { const s = sharpness(c); if (s > bs) { bs = s; best = c; } };
      // First choice: a real full-size photo. The camera only gives one if asked for its size. Second: the sharpest of a few moments.
      try { const ic = new ImageCapture(t), p = await ic.getPhotoCapabilities().catch(() => ({})), o = p.imageWidth?.max ? {imageWidth:Math.min(p.imageWidth.max, 4096), imageHeight:Math.min(p.imageHeight.max, 3072)} : {}, c = await toCanvas(await Promise.race([ic.takePhoto(o), new Promise((_, no) => setTimeout(no, 6000))])); if (c.width*c.height >= v.videoWidth*v.videoHeight*.6) { bs = sharpness(c)*1.4; best = c; } } catch {}
      for (let i = 0; i < 3; i++) { add(await toCanvas(v)); await new Promise(r => setTimeout(r, 140)); }
      return best; },
    close() { this.done = true; this.stream?.getTracks().forEach(t => t.stop()); }};
}
// If Android still closes the app while you are adding a product, what you had filled in comes back.
document.addEventListener('visibilitychange', () => {
  const l = document.hidden && db && stack.find(x => x.kind === 'editor'); if (!l || l.opts.pick) return;
  put('kv', {id:'draft', t:Date.now(), d:l.d, want:!!l.want, opts:{meal:l.opts.meal, log:l.opts.log}}).catch(() => {});
});
function restoreDraft() {
  const r = S.kv.draft; if (!r) return; del('kv', 'draft'); if (Date.now()-r.t > 18e5) return;
  const d = r.d; if (!d.name && !d.pic && !d.photo && !Object.values(d.v).some(Boolean)) return;
  const l = editor(d.id ? S.foods[d.id] : null, r.opts); Object.assign(l.d, d); l.want = r.want; push(l); toast('Picked up where you left off'); if (l.want) autoPaste();
}
// Coming back from Google with a copied picture: use it straight away.
async function readClipPic() { for (const it of await navigator.clipboard.read()) { const t = it.types.find(x => x.startsWith('image/')); if (t) return toCanvas(await it.getType(t)); } return null; }
async function autoPaste() { await new Promise(r => setTimeout(r, 400)); const l = cur(); if (l?.kind !== 'editor' || !l.want || document.hidden) return; try { const c = await readClipPic(); if (c && cur() === l && l.want) { setPic(l, c, true); redraw(); toast('Picture added'); } } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoPaste(); });
function cropLayer(src, target) {
  return {kind:'crop', title:'Fit the box around the table', src, soft:sharpness(src) < BLURRY, r:[.06,.06,.94,.94],
    view() { return `${this.soft ? '<p class="note">This photo looks blurry, so numbers may be read wrong. Take it again from a little further away.</p>' : ''}<div class="crop"><div class="shade"><i></i></div><div class="box"></div>${[0,1,2,3].map(i => `<div class="h" data-h="${i}"></div>`).join('')}</div><p class="small" style="text-align:center">Drag the corners so only the nutrition table is inside, with the text upright.</p><div class="two"><button class="btn alt" data-a="rotate">Rotate</button><button class="btn" data-a="read">Read label</button></div><button class="txt" data-a="retake">Take the photo again</button>`; },
    after() { const w = $('.crop', this.el); w.prepend(this.src); this.place(); let h = null;
      w.onpointerdown = e => { const t = e.target.closest('[data-h]'); if (t) { h = +t.dataset.h; w.setPointerCapture(e.pointerId); } };
      w.onpointermove = e => { if (h == null) return; const b = this.src.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX-b.left)/b.width)), y = Math.min(1, Math.max(0, (e.clientY-b.top)/b.height)), r = this.r, g = .08; if (h % 2) r[2] = Math.max(x, r[0]+g); else r[0] = Math.min(x, r[2]-g); if (h > 1) r[3] = Math.max(y, r[1]+g); else r[1] = Math.min(y, r[3]-g); this.place(); };
      w.onpointerup = w.onpointercancel = () => h = null; },
    place() { const [a, b, c, d] = this.r.map(v => v*100), s = `left:${a}%;top:${b}%;width:${c-a}%;height:${d-b}%`; $('.box', this.el).style = s; $('.shade i', this.el).style = s; this.el.querySelectorAll('.h').forEach((h, i) => h.style = `left:${i % 2 ? c : a}%;top:${i > 1 ? d : b}%`); },
    rotate() { const s = this.src, c = document.createElement('canvas'); c.width = s.height; c.height = s.width; const x = c.getContext('2d'); x.translate(c.width, 0); x.rotate(Math.PI/2); x.drawImage(s, 0, 0); this.src = c; draw(this); },
    cut() { const [a, b, c, d] = this.r, s = this.src, o = document.createElement('canvas'); o.width = (c-a)*s.width; o.height = (d-b)*s.height; o.getContext('2d').drawImage(s, a*s.width, b*s.height, o.width, o.height, 0, 0, o.width, o.height); return o; },
    target};
}
const resized = (c, w, h) => { const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(w)); o.height = Math.max(1, Math.round(h)); const x = o.getContext('2d', {willReadFrequently:true}); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, o.width, o.height); return o; };
const turned = (c, deg) => { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'), e = c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data; x.fillStyle = `rgb(${e[0]},${e[1]},${e[2]})`; x.fillRect(0, 0, o.width, o.height); x.translate(o.width/2, o.height/2); x.rotate(deg*Math.PI/180); x.drawImage(c, -c.width/2, -c.height/2); return o; };
// How far the text slopes, in degrees: at the right angle, rows of text line up into sharp stripes.
function tilt(c) {
  const o = resized(c, 700, 700*c.height/c.width), w = o.width, h = o.height, d = o.getContext('2d').getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y++) for (let x = 4; x < w; x++) { const a = (y*w+x)*4, v = d[a]+d[a+1]+d[a+2], u = d[a-16]+d[a-15]+d[a-14]; if (Math.abs(v-u) > 110) pts.push(x, y); }
  let best = 0, bs = -1;
  for (let a = -8; a <= 8; a += .25) { const s = Math.tan(a*Math.PI/180), H = new Float64Array(h+220); for (let i = 0; i < pts.length; i += 2) H[Math.max(0, Math.min(h+219, Math.round(pts[i+1] - pts[i]*s + 110)))]++; let q = 0; for (const n of H) q += n*n; if (q > bs) { bs = q; best = a; } }
  return best;
}
// Compare each pixel with its neighbourhood, so shadows, curved packs and dark labels all become black on white.
function prep(c, width) {
  const t = tilt(c); if (Math.abs(t) > .3) c = turned(c, -t);

  const k = Math.min(4, width/c.width), o = resized(c, c.width*k, c.height*k), w = o.width, h = o.height, x = o.getContext('2d'), im = x.getImageData(0, 0, w, h), p = im.data;
  const v = new Float32Array(w*h), sum = new Float64Array((w+1)*(h+1)), R = Math.round(w/45);
  for (let y = 0, i = 0; y < h; y++) for (let q = 0, r = 0; q < w; q++, i++) { v[i] = .3*p[i*4] + .59*p[i*4+1] + .11*p[i*4+2]; r += v[i]; sum[(y+1)*(w+1)+q+1] = sum[y*(w+1)+q+1] + r; }
  const mean = new Float32Array(w*h); let skew = 0;
  for (let y = 0, i = 0; y < h; y++) { const y0 = Math.max(0, y-R), y1 = Math.min(h, y+R+1); for (let q = 0; q < w; q++, i++) { const a = Math.max(0, q-R), b = Math.min(w, q+R+1); mean[i] = (sum[y1*(w+1)+b] - sum[y0*(w+1)+b] - sum[y1*(w+1)+a] + sum[y0*(w+1)+a]) / ((y1-y0)*(b-a)); const d = v[i]-mean[i]; skew += d*d*d; } }
  const light = skew > 0; // light text on a dark label
  const g = new Uint8ClampedArray(w*h);
  for (let i = 0; i < g.length; i++) { const r = light ? (270-v[i])/(270-mean[i]) : (v[i]+15)/(mean[i]+15); g[i] = 255*(r-.5)/.42; }
  dropLines(g, w, h);
  for (let i = 0; i < g.length; i++) { p[i*4] = p[i*4+1] = p[i*4+2] = g[i]; p[i*4+3] = 255; }
  x.putImageData(im, 0, 0); return o;
}
// Table borders confuse the reader. Wipe long dark runs that are also thin, which letters never are.
function dropLines(g, w, h) {
  const run = Math.round(w/32), T = Math.max(5, Math.round(w/220)), kill = new Uint8Array(w*h), ink = i => g[i] < 228;
  const sweep = (n, m, at) => { for (let a = 0; a < n; a++) for (let b = 0, s = -1; b <= m; b++) {
    const on = b < m && ink(at(a, b)); if (on && s < 0) s = b;
    if (!on && s >= 0) { if (b-s >= run) { let clear = 0; for (let c = s; c < b; c++) { let up = a < T, dn = a+T >= n; for (let d = 1; d <= T && !(up && dn); d++) { if (!up && !ink(at(a-d, c))) up = true; if (!dn && !ink(at(a+d, c))) dn = true; } if (up && dn) clear++; } if (clear > (b-s)*.7) for (let c = s; c < b; c++) for (let d = -2; d <= 2; d++) if (a+d >= 0 && a+d < n) kill[at(a+d, c)] = 1; } s = -1; } } };
  sweep(h, w, (y, x) => y*w+x); sweep(w, h, (x, y) => y*w+x);
  for (let i = 0; i < kill.length; i++) if (kill[i]) g[i] = 255;
}
const VENDOR = ['tesseract.min.js','worker.min.js','tesseract-core-simd-lstm.wasm.js','eng.traineddata.gz','zxing.min.js'];
const script = u => new Promise((ok, no) => { if ($(`script[src="${u}"]`)) return ok(); const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); }; document.head.append(s); });
async function scannerReady() { try { const c = await caches.open('kosboek-vendor-1'); for (const v of VENDOR) if (!await c.match(new URL('vendor/'+v, location).href)) return false; return true; } catch { return false; } }
async function warmScanner() { if (navigator.serviceWorker?.controller && !await scannerReady()) for (const v of VENDOR) try { await (await fetch('vendor/'+v)).arrayBuffer(); } catch { return; } }
async function readLabel(canvas, onp) {
  await script('vendor/tesseract.min.js');
  const at = f => new URL('vendor/'+f, location).href; let pass = 0;
  const w = await Tesseract.createWorker('eng', 1, {workerPath:at('worker.min.js'), corePath:at('tesseract-core-simd-lstm.wasm.js'), langPath:at('').replace(/\/$/, ''), workerBlobURL:false, gzip:true, logger:m => m.status === 'recognizing text' && onp(m.progress, pass)});
  let best = null; const reads = [];
  try {
    // Most labels are fine first time. If anything is missing or doubtful, look again in a different way and combine the readings.
    for (const [width, mode] of [[2000,'6'],[1500,'6'],[1200,'6'],[2600,'4']]) {
      await w.setParameters({tessedit_pageseg_mode:mode, preserve_interword_spaces:'1'}); pass++;
      reads.push(parseLabel((await w.recognize(prep(canvas, width))).data.text));
      for (const raw of reads.length > 1 ? [reads.at(-1), mergeReads(reads)] : reads) { const p = repairLabel(raw), c = energyCheck(pickColumn(p, p.col)); p.score = p.found*3 + (c ? c.ok ? 6 : 1 : 0) - p.cost*.7 - p.unsure.length*.5; p.good = c?.ok && !p.unsure.length && p.cost <= 2.5; if (!best || p.score >= best.score) best = p; }
      if (best.good) break;
    }
  } finally { w.terminate(); }
  return best;
}

// ---------- Barcode ----------
function barcodeLayer(ctx) {
  return {kind:'barcode', title:'Scan a barcode', ctx, view: () => `<div class="cam"><video playsinline muted></video></div><p id="bs" class="small" style="text-align:center">Hold the barcode inside the frame.</p><label class="f">Or type the number<input type="text" inputmode="numeric" id="bc"></label><button class="btn alt" data-a="typedCode">Find product</button>`,
    async after() {
      const v = $('video', this.el), say = t => { const s = $('#bs', this.el); if (s) s.textContent = t; };
      try { this.stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:1280}}}); } catch { return say('The camera is not available. Allow camera access for this app, or type the number below.'); }
      if (this.done) return this.close(); v.srcObject = this.stream; await v.play().catch(() => {});
      let read, F = ['ean_13','ean_8','upc_a','upc_e'];
      if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats().catch(() => [])).includes('ean_13')) { const bd = new BarcodeDetector({formats:F}); read = async () => (await bd.detect(v))[0]?.rawValue; }
      else { try { await script('vendor/zxing.min.js'); } catch { return say('The scanner is not downloaded yet. Type the number below.'); } const R = new ZXing.BrowserMultiFormatReader(), c = document.createElement('canvas'); read = async () => { c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); try { return R.decodeFromCanvas ? R.decodeFromCanvas(c).getText() : R.decodeBitmap(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(c)))).getText(); } catch { return null; } }; }
      const loop = async () => { if (this.done) return; if (v.videoWidth) { const code = await read().catch(() => null); if (code && !this.done && /^\d{8,14}$/.test(code)) return foundCode(code, this); } setTimeout(loop, 180); }; loop(); },
    close() { this.done = true; this.stream?.getTracks().forEach(t => t.stop()); }};
}
async function foundCode(code, l) {
  if (l.done) return; const f = Object.values(S.foods).find(x => x.barcode && x.barcode.replace(/^0+/, '') === code.replace(/^0+/, ''));
  navigator.vibrate?.(60);
  if (f) return replace(amountLayer({food:f, ...l.ctx}));
  const wait = {kind:'wait', title:'Looking it up', view: () => `<div style="text-align:center;padding-top:60px" class="stack" role="status"><span style="font-size:72px">🔎</span><h2>Checking the online database</h2><p class="mute">${esc(code)}</p></div>`}; let g = null, why = "You're offline, so the barcode could not be looked up. Add the product once and it will be found next time.";
  if (navigator.onLine) { replace(wait); why = 'This barcode is not in the online database yet. Add the product once and it will be found next time.'; try { g = await offBarcode(code); } catch { why = "The online database didn't answer. You can still add the product yourself."; } if (cur() !== wait) return; }
  if (g && usable(g)) return replace(amountLayer({food:g, ...l.ctx}));
  const e = editor(null, {...l.ctx, barcode:code, log:true}); if (g?.name) { e.d.name = g.name; e.d.brand = g.brand; e.d.img = g.img; why = 'The online database knows this product but not its nutrition values. Take a photo of the label to fill them in.'; }
  e.note = `<p class="note ok">${why}</p>`; replace(e);
}

// ---------- Meals and recipes ----------
function mealEditor(m, title) {
  const d = m ? structuredClone(m) : {name:'', portions:1, items:[]};
  return {kind:'meal', title: title || (m?.id ? 'Edit meal' : 'New meal'), d,
    view() { const t = total(d.items.map(i => i.n)); return `<label class="f">Name<input type="text" id="m-name" value="${esc(d.name)}" placeholder="For example, uni lunchbox"></label><label class="f">How many portions does it make?<input type="text" inputmode="decimal" id="m-por" value="${esc(d.portions)}"></label>
      <section><h2>What's in it</h2><div class="list">${d.items.map((i, x) => `<div class="item"><span class="grow"><b>${esc(i.name)}</b><span class="small">${esc(i.amount)}</span></span><span class="k">${Math.round(i.n.kcal || 0)}</span><button class="ic" data-a="delItem" data-i="${x}" aria-label="Remove ${esc(i.name)}">${ic('x')}</button></div>`).join('')}</div><button class="btn alt wide" data-a="addItem">Add food</button></section>
      <p id="m-tot"><b>${Math.round(t.sum.kcal)} kcal</b> in total</p><button class="btn wide" data-a="saveMeal">Save meal</button>${d.id ? `<button class="txt del" data-a="delMeal" data-id="${d.id}">Delete meal</button>` : ''}`; },
    after() { $('#m-name', this.el).oninput = e => d.name = e.target.value; $('#m-por', this.el).oninput = e => d.portions = e.target.value; }};
}

// Online products you use are saved on the phone, picture included, so they work offline from then on.
async function keep(f) {
  if (f.src !== 'off' || S.foods[f.id] || f.builtin) return;
  await put('foods', {...f, t:Date.now()}); storePic(f);
}
// Keep the picture itself on the phone, so it also shows offline.
function storePic(f) {
  if (f.img) fetch(bigPic(f.img)).then(r => r.ok ? r : fetch(f.img)).then(r => r.blob()).then(createImageBitmap).then(async b => { const cur = S.foods[f.id]; if (cur) { await put('foods', {...cur, pic:resized(b, b.width, b.height).toDataURL('image/jpeg', .8)}); if (!stack.length) render(); } }).catch(() => {});
}
document.addEventListener('error', e => { const t = e.target; if (t.tagName === 'IMG' && t.dataset.e) t.replaceWith(t.dataset.e); }, true);

// ---------- Actions ----------
const ctxOf = () => { const l = cur(); return l && l.kind === 'add' ? {meal:l.meal, pick:l.pick} : {}; };
const A = {
  back: () => history.back(),
  tab: d => { tab = d.t; if (tab === 'today' || tab === 'cook') day = shownToday; ringWas = null; render(); scrollTo(0, 0); },
  day: d => { const n = dadd(day, +d.n); if (n <= shownToday) { day = n; render(); } },
  goDay: d => { day = d.d; tab = 'today'; render(); scrollTo(0, 0); },
  add: d => openAdd(d.m),
  glass: async d => { const now = Math.round((S.days[day]?.water || 0)/250), n = +d.n; await put('days', {...(S.days[day] || {}), id:day, water:(n === now ? n-1 : n)*250}); render(); },
  similar: d => { const l = cur(), s = l.open ||= new Set(); s.has(d.id) ? s.delete(d.id) : s.add(d.id); l.results(); }, allOnline: () => { const l = cur(); l.all = l.q.trim(); l.results(); },
  logFood: d => { const h = new Date().getHours(); push(amountLayer({food:foodById(d.id), meal:h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 22 ? 'Supper' : 'Snacks'})); },
  online: async () => { const l = cur(), q = l.q.trim(); if (l.kind !== 'add' || q.length < 3 || !navigator.onLine) return; const o = l.on = {q, state:'busy', list:[]}, show = () => { if (l.on === o && l.q.trim() === q && cur() === l) l.results(); }; show();
    try { o.list = await offSearch(q, part => { o.list = part; show(); }); o.state = 'ok'; } catch { o.state = 'fail'; } show(); },
  water: async d => { const w = Math.max(0, (S.days[day]?.water || 0) + +d.n); await put('days', {...(S.days[day] || {}), id:day, water:w}); render(); },
  span: d => { span = +d.n; back = 0; pickDay = null; render(); }, period: d => { back = Math.max(0, back + +d.n); pickDay = null; render(); }, chartDay: d => { pickDay = pickDay === d.d ? null : d.d; render(); },
  pickFood: d => { const c = ctxOf(); push(amountLayer({food:foodById(d.id), ...c})); },
  pickMeal: d => push(portionLayer(S.meals[d.id], ctxOf().meal)),
  unit: d => { const l = cur(), old = l.us[l.u], nu = l.us[+d.i]; if (old.g === 1 !== (nu.g === 1)) { const g = l.grams(); l.q = nu.g === 1 ? cleanQty(g || 100) : '1'; } l.u = +d.i; redraw(); },
  saveAmount: async () => {
    const l = cur(), g = l.grams(); if (!g) return toast('Enter an amount first.');
    const e = {name:l.food.brand ? `${l.food.name} (${l.food.brand})` : l.food.name, foodId:l.food.id, qty:num(l.q), unit:l.us[l.u].l, g, amount:amountText(l), n:scale(l.food.n, g/100)};
    await keep(l.food); if (l.pick) { l.pick(e); const i = stack.findIndex(x => x.kind === 'add'); return closeTo(stack[i-1]?.kind === 'fix' ? i-1 : i); }
    await put('log', {...(l.entry || {id:uid(), date:day, t:Date.now()}), ...e, meal:l.meal}); closeTo(0); toast(l.entry ? 'Saved' : `Added to ${l.meal.toLowerCase()}`);
  },
  savePortion: async () => { const l = cur(), q = num(l.q); if (!q) return toast('Enter the number of portions.'); await put('log', {...(l.entry || {id:uid(), date:day, t:Date.now(), name:l.m.name, mealId:l.m.id, icon:l.m.icon}), qty:q, meal:l.meal, amount:`${cleanQty(q)} portion${q === 1 ? '' : 's'}`, n:scale(l.one(), q)}); closeTo(0); toast(l.entry ? 'Saved' : `Added to ${l.meal.toLowerCase()}`); },
  editEntry: d => { const e = S.log[d.id]; if (e.mealId) return push(portionLayer({name:e.name, icon:e.icon}, e.meal, e));
    // Use the values as they were logged, so later product edits never change old entries.
    const f = foodById(e.foodId); push(amountLayer({food:{per:'g', measures:[], ...(f || {}), builtin:true, name:e.name, brand:'', id:e.foodId, n:scale(e.n, 100/e.g)}, meal:e.meal, entry:e})); },
  delEntry: async d => { const e = S.log[d.id], p = e.plan && S.plan[e.plan]; await del('log', d.id); if (p) await put('plan', {...p, eaten:p.eaten.filter(x => x !== e.date)}); closeTo(0); toast('Entry deleted', 'Undo', async () => { await put('log', e); if (p) await put('plan', p); render(); }); },
  newFood: () => push(editor(null, {...ctxOf(), log:!!cur()})), editFood: d => push(editor(S.foods[d.id])),
  newPhoto: () => { const l = editor(null, {...ctxOf(), log:!!cur()}); push(l); askPhoto(l); }, photo: () => askPhoto(cur()), photoGal: () => askPhoto(cur(), false, true), pic: () => askPhoto(cur(), true), picGal: () => askPhoto(cur(), true, true),
  barcode: () => push(barcodeLayer(ctxOf())), typedCode: () => { const c = $('#bc').value.replace(/\D/g, ''); c.length > 5 ? foundCode(c, cur()) : toast('Type the full number under the barcode.'); },
  snap: async (d, b) => { const l = cur(); if (l.busy) return; l.busy = true; b.disabled = true; const c = await l.shoot().catch(() => null); if (cur() !== l) return; if (!c) { l.busy = false; b.disabled = false; return toast('The camera is still starting. Try again.'); }
    if (l.pic) { setPic(l.target, c); history.back(); } else replace(cropLayer(c, l.target)); },
  camPhone: () => { const l = cur(); l.close(); history.back(); setTimeout(() => pickFile(l.target, l.pic, true), 60); },
  camZoom: async d => { const l = cur(); await l.setZoom(+d.v); l.tools(); }, camTorch: async () => { const l = cur(); l.torch = !l.torch; await l.stream.getVideoTracks()[0].applyConstraints({advanced:[{torch:l.torch}]}).catch(() => {}); l.tools(); },
  camLens: async () => { const l = cur(), i = l.backs.findIndex(b => b.deviceId === l.lens); l.lens = l.backs[(i+1) % l.backs.length].deviceId; await savePrefs({lens:l.lens}); l.torch = false; await l.after(); },
  retake: () => { const l = cur(); replace(cameraLayer(l.target)); },
  camGallery: () => { const l = cur(); history.back(); pickFile(l.target, l.pic); },
  gImages: () => { cur().want = true; window.open('https://www.google.com/search?udm=2&q=' + encodeURIComponent(fullName(cur().d)), '_blank', 'noopener'); },
  pastePic: async () => { const l = cur(); try { const c = await readClipPic(); if (!c) return toast('Copy a picture first, then tap Paste picture.'); setPic(l, c, true); redraw(); } catch { toast('No picture could be pasted. Save it to your gallery and choose it there.'); } },
  rotate: () => cur().rotate(),
  read: async (d, b) => {
    const l = cur(), t = l.target, c = l.cut(); b.disabled = true; b.textContent = 'Reading…';
    const s = Math.min(1, 1100/Math.max(c.width, c.height)); t.d.photo = resized(c, c.width*s, c.height*s).toDataURL('image/jpeg', .72);
    try {
      const p = await readLabel(c, (x, n) => { b.textContent = `${n > 1 ? 'Checking again' : 'Reading'} ${Math.round(x*100)}%`; }); if (cur() !== l) return;
      if (p.found < 2) { t.scan = null; t.note = '<p class="note">The numbers could not be read. Try again closer up, flat and in good light, or type them in from the photo.</p>'; }
      else { t.scan = p; t.d.per = p.per; if (p.serving) t.d.serving = p.serving; t.d.basis = p.has100 || !p.serving ? '100' : 'serving'; applyScan(t, p.col); const miss = ['kcal','protein','carb','fat'].filter(k => t.d.v[k] === ''); t.note = `<p class="note">Read ${p.found} values. ${p.unsure.length ? `Check the ones with an orange border first: ${p.unsure.map(k => NUT[k].name.replace('of which ', '').toLowerCase()).join(', ')}.` : 'Compare them with the photo before you save.'}${p.fixed.length ? ` Decimal commas were hard to see, so these were worked out: ${p.fixed.map(k => NUT[k].name.replace('of which ', '').toLowerCase()).join(', ')}.` : ''}${miss.length ? ` Still missing: ${miss.map(k => NUT[k].name.toLowerCase()).join(', ')}.` : ''}</p>`; }
    } catch (e) { console.error(e); t.scan = null; t.note = '<p class="note">The label reader could not start. If this is your first scan, connect to the internet once. You can still type the values from the photo.</p>'; }
    if (cur() === l) history.back();
  },
  usePic: d => { const l = cur(), p = l.pl[+d.i], off = l.d.img === p.img; l.d.img = off ? '' : p.img; l.d.noPic = off; l.d.auto = false; l.showPic(); },
  column: () => { const l = cur(); applyScan(l, l.col ? 0 : 1); redraw(); },
  basis: d => { cur().d.basis = d.v; redraw(); },
  eu: d => { const x = cur().d; if (x.eu === d.v) return; const v = num(x.v.kcal); if (v != null) x.v.kcal = val(Math.round((d.v === 'kJ' ? v*KJ : v/KJ)*10)/10); x.eu = d.v; redraw(); },
  addMeasure: () => { cur().d.measures.push(['', '']); redraw(); }, delMeasure: d => { cur().d.measures.splice(+d.i, 1); redraw(); },
  saveFood: async () => {
    const l = cur(), d = l.d, n = l.raw(); if (!d.name.trim()) return toast('Give the product a name.'); if (n.kcal == null) return toast('Fill in the energy value.');
    if (d.basis === 'serving' && !d.serving) return toast('Fill in the serving size.');
    if (l.problem() && !confirm('Some values look wrong. Save anyway?')) return;
    const f = {id:d.id || uid(), name:d.name.trim(), brand:(d.brand || '').trim(), barcode:(d.barcode || '').replace(/\D/g, ''), per:d.per, serving:d.serving, photo:d.photo, pic:d.pic, img:d.img, src:d.src, measures:d.measures.map(([a, g]) => [String(a).trim(), num(g)]).filter(x => x[0] && x[1]), n:d.basis === 'serving' ? scale(n, 100/d.serving) : n, t:Date.now()};
    await put('foods', f);
    if (!f.pic && f.img) storePic(f); // saved before the search finished: add the picture when it arrives
    else if (!f.pic && !d.noPic) findPics(fullName(f)).then(async p => { const now = S.foods[f.id]; if (p[0]?.sure && now && !picOf(now)) { const g = {...now, img:p[0].img}; await put('foods', g); storePic(g); if (!stack.length) render(); } }).catch(() => {});
    if (l.opts.log) return replace(amountLayer({food:f, meal:l.opts.meal || 'Snacks', pick:l.opts.pick}));
    const u = stack[stack.length-2]; if (u?.kind === 'amount') { const i = stack.indexOf(u), nu = amountLayer({food:f, meal:u.meal, pick:u.pick}); nu.el = u.el; stack[i] = nu; } history.back(); toast('Product saved');
  },
  delFood: async d => { if (!confirm('Delete this product? Days you already logged keep their values.')) return; await del('foods', d.id); closeTo(0); toast('Product deleted'); },
  newMeal: () => push(mealEditor()), editMeal: d => push(mealEditor(S.meals[d.id])),
  saveAsMeal: d => push(mealEditor({name:'', portions:1, items:entries(day).filter(e => e.meal === d.m).map(e => ({name:e.name, foodId:e.foodId, amount:e.amount, n:e.n}))}, 'Save as a meal')),
  addItem: () => { const l = cur(); openAdd('Snacks', e => l.d.items.push({name:e.name, foodId:e.foodId, amount:e.amount, n:e.n})); }, delItem: d => { cur().d.items.splice(+d.i, 1); redraw(); },
  saveMeal: async () => { const d = cur().d, p = num(d.portions); if (!d.name.trim()) return toast('Give the meal a name.'); if (!d.items.length) return toast('Add at least one food.'); if (!p) return toast('Enter the number of portions.'); await put('meals', {...d, id:d.id || uid(), name:d.name.trim(), portions:p}); history.back(); toast('Meal saved'); },
  delMeal: async d => { if (!confirm('Delete this meal? Days you already logged keep their values.')) return; await del('meals', d.id); history.back(); },
  saveProfile: async () => {
    const g = i => num($('#p-'+i).value), p = {id:'profile', age:Math.floor(g('age')), sex:$('#p-sex').value, weight:g('weight'), height:g('height'), activity:$('#p-activity').value};
    if (!p.age || !p.sex || !p.weight || !p.height) return toast('Fill in all your details.'); if (p.age < 18 || p.age > 110) return toast('The calorie formula only suits adults, 18 and older.');
    if (p.height < 120 || p.height > 230) return toast('Height should be in centimetres, like 178.'); if (p.weight < 30 || p.weight > 300) return toast('Weight should be in kilograms, like 72.');
    const first = !profile(), moved = first || profile().weight !== p.weight, t = dkey(new Date()); ringWas = null; await put('kv', p); if (moved) await put('days', {...(S.days[t] || {}), id:t, weight:p.weight}); navigator.storage?.persist?.(); render(); if (!first) toast('Targets updated'); else scrollTo(0, 0);
  },
  editTargets: () => { const c = baseTargets(), o = S.kv.targets?.v || {}, ks = ['kcal','protein','carb','fat','fibre',...MICROS,'water']; push({kind:'targets', title:'Change targets', view: () => `<p class="small">Leave a box empty to use the calculated value.</p><div class="nt">${ks.map(k => `<label for="t-${k}">${k === 'water' ? 'Water' : NUT[k].name}</label><div class="uin"><input type="text" inputmode="decimal" id="t-${k}" data-k="${k}" value="${val(o[k])}" placeholder="${c[k]}"><span>${k === 'water' ? 'ml' : NUT[k].unit}</span></div>`).join('')}</div><button class="btn wide" data-a="saveTargets">Save targets</button>`}); },
  saveTargets: async () => { const v = {}; cur().el.querySelectorAll('[data-k]').forEach(i => { const x = num(i.value); if (x) v[i.dataset.k] = x; }); if (v.kcal && (v.kcal < 1200 || v.kcal > 6000)) return toast('Calories should be between 1,200 and 6,000.'); await put('kv', {id:'targets', v}); history.back(); toast('Targets saved'); },
  backup: async () => { await put('kv', {id:'backup', t:Date.now()}); const o = {app:'kosboek', format:1, saved:new Date().toISOString()}; for (const s of STORES) o[s] = Object.values(S[s]); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(o)], {type:'application/json'})); a.download = `davids-counter-backup-${shownToday}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); render(); toast('Backup saved to Downloads'); },
  restorePick: () => { $('#restore').value = ''; $('#restore').click(); },
  install: async () => { const e = installEvt; installEvt = null; await e?.prompt(); render(); },
  applyUpdate: () => { reg?.waiting?.postMessage('skipWaiting'); },
  checkUpdate: async () => { if (!reg) return toast('Updates work once the app is online on its own web address.'); try { await reg.update(); } catch { return toast('No internet connection.'); } setTimeout(() => { if (!reg.waiting && !reg.installing) toast('You have the latest version.'); }, 600); }
};
Object.assign(A, PLAN_ACTIONS);
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset, b); });
$('#restore').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; let o; try { o = JSON.parse(await f.text()); } catch {}
  if (o?.app === 'kosboek' && o.settings && typeof o.settings === 'object') { if (!profile()) return toast('Fill in your details first, then load the file in Settings.'); return loadSettings(o); }
  if (o?.app !== 'kosboek' || !STORES.every(s => (Array.isArray(o[s]) || (o[s] === undefined && ['pantry','plan','recipes'].includes(s))) && (o[s] || []).every(x => x && typeof x.id === 'string'))) return toast("That is not a backup from David's counter.");
  if (Object.keys(S.log).length && !confirm('Restore replaces everything now in the app with the backup. Continue?')) return;
  await tx(STORES, t => { for (const s of STORES) { const st = t.objectStore(s); st.clear(); (o[s] || []).forEach(x => st.put(x)); } }); await loadAll(); tab = 'today'; ringWas = null; render(); scrollTo(0, 0); toast('Backup restored');
};

// ---------- Install and updates ----------
let installEvt = null, reg = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!stack.length) render(); });
addEventListener('appinstalled', () => { installEvt = null; if (!stack.length) render(); });
async function startSW() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  const had = !!navigator.serviceWorker.controller; let once;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once) { once = true; location.reload(); } else warmScanner(); });
  try { reg = await navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}); } catch { return; }
  const show = () => { if (reg.waiting && navigator.serviceWorker.controller) $('#update').hidden = false; }; show();
  reg.addEventListener('updatefound', () => reg.installing?.addEventListener('statechange', show)); warmScanner();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) return; reg?.update().catch(() => {}); if (!stack.length && dkey(new Date()) !== shownToday) render(); });

(async () => {
  history.replaceState({d:0}, '');
  try { db = await openDB(); await loadAll(); } catch { $('#page').innerHTML = '<p class="note">The app could not open its storage. If this is a private tab, open it in a normal one.</p>'; return; }
  render(); startSW(); if (profile()) { fixPlan(); restoreDraft(); }
})();

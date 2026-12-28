// Cook tab, recipe page, "What to eat" suggestions, recipe import and the daily quote.
'use strict';

// ---------- Daily quote: a new one every day at 06:00 ----------
const QUOTES = `Small choices, made often, beat perfect choices made once.
You don't need a perfect day. You need a good next meal.
Eat like someone you're looking after, because you are.
Today's breakfast is this afternoon's energy.
Colour on your plate now, spring in your step later.
You can't pour from an empty plate. Eat well, then take on the day.
Start with one good thing: a glass of water counts.
Strong days are built in ordinary kitchens.
One handful of vegetables is already a win. Go and get it.
Your future self is eating what you choose today.
Cook once, thank yourself twice.
A hard day is easier on a full tank.
Progress looks a lot like a packed lunch.
Healthy isn't a finish line. It's how you treat yourself on a Tuesday.
Feed your focus first, then open the books.
You've done harder things than chopping a carrot.
Yesterday's meals are done. Today's are all yours.
Good food is quiet help: you notice it when the day gets tough.
Add something good before you worry about taking anything away.
Eat the fruit. Take the stairs. Send the message. Start small.
The best recipe is the one you'll actually make tonight.
A calm meal is a break you've earned.
Discipline is just remembering what you want by lunchtime.
Fill up on the things that fill you up for longer.
Big goals run on breakfast.
You are one good meal away from feeling more like yourself.
Make the easy choice the good one: put the fruit where you can see it.
Your body shows up for you every day. Return the favour.
Don't wait for motivation. Put the pot on, and it'll join you.
Every plate is a fresh page.
Treats belong in a good week. So do greens.
Slow down for ten minutes. The day will still be there, and you'll meet it better.
What you do most days matters more than what you do some days.
Fuel first, then fly.
A little planning tonight is a lot of freedom tomorrow.
Try one new thing today, even if it's only a new vegetable.
Nobody ever regretted drinking a glass of water.
Tough day ahead? Good. You've got good food behind you.
Good habits are quiet. Then one day you notice how far they carried you.
You don't have to do it all. Do the next kind thing for yourself.
Brains run on food too. Give yours something worth thinking with.
Eat with purpose, rest without guilt, start again tomorrow.
Something green, something bright, something that keeps you going.
Meet the day with a full plate and an open mind.
The kitchen is the cheapest gym you'll ever love.
Make today's lunch something you look forward to.
Consistency tastes better than perfection.
If today gets messy, let supper be the thing that goes right.
Good fuel won't write the test for you, but it will sit beside you while you do.
Be patient. Seeds, bread and people all take time.
Look after the basics and the basics will look after you.
Choose food that loves you back.
One step, one bite, one page at a time.
You already know how to begin: begin with breakfast.
Eat enough to be brave today.
Share a meal with someone. It's good for both of you.
Energy isn't luck. Some of it is lunch.
Every good week has a first good morning. Why not this one?
Leave a little room for joy on every plate.
You've got today. Take it one good meal at a time.`.split('\n');
const quoteDay = () => dkey(new Date(Date.now() - 6*36e5));
const quoteOf = d => QUOTES[Math.round(dparse(d)/864e5) % QUOTES.length];
const quoteCard = () => day === shownToday ? `<section class="quote"><span class="small">${new Date().getHours() < 6 ? 'Last night\'s thought' : 'Thought for today'}</span><p>${quoteOf(quoteDay())}</p></section>` : '';
let quoteShown = quoteDay();
setInterval(() => { if (quoteDay() !== quoteShown && db && !stack.length && tab === 'today' && !document.hidden) { quoteShown = quoteDay(); render(); } }, 30000);

// ---------- Foods that fill vitamin and mineral gaps ----------
// USDA number | name | icon | most to suggest (g) | one unit (g) | unit | grams to add to one portion of a recipe | goes with: s sweet, v savoury, a on its own | how to add it | kitchen key
const FILL = `u11124|carrots|🥕|150|61|carrot|60|va|Grate in|car
u11508|baked sweet potato|🍠|230|114|medium sweet potato|0|a||swe
u11486|baked butternut|🎃|205|205|cup|100|va|Serve with|but
u11458|cooked spinach|🥬|180|180|cup|90|va|Stir in|spin
u11457|baby spinach|🥬|60|30|cup|30|v|Stir in or top with|spin
u11821|red pepper|🫑|119|119|pepper|60|va|Add sliced|pep
u11091|cooked broccoli|🥦|156|156|cup|80|va|Serve with|broc
u09148|kiwi fruit|🥝|138|69|kiwi|69|sa|Top with sliced|
u09316|strawberries|🍓|150|12|strawberry|75|sa|Top with|
u09139|guava|🍐|110|55|guava|55|sa|Top with chopped|
u09200|orange|🍊|131|131|orange|0|a||
u09218|naartjies|🍊|176|88|naartjie|88|sa|Top with segments of|
u09176|mango|🥭|165|165|cup|80|sa|Top with chopped|
u09226|pawpaw|🥭|145|145|cup|75|sa|Top with chopped|
u09050|blueberries|🫐|148|148|cup|75|sa|Top with|berry
u09040|banana|🍌|118|118|banana|60|sa|Slice in|ban
u09037|avocado|🥑|100|200|avocado|50|va|Top with sliced|avo
u12061|almonds|🌰|30|1.2|almond|15|sa|Sprinkle over chopped|
u12036|sunflower seeds|🌻|27|9|tbsp|9|sva|Sprinkle over|
u12014|pumpkin seeds|🌰|27|9|tbsp|9|sva|Sprinkle over|
u12006|chia seeds|🌱|12|12|tbsp|12|s|Stir in|
u12087|cashews|🥜|28|28|handful|15|va|Sprinkle over|
u16098|peanut butter|🥜|32|16|tbsp|16|sa|Swirl in|pbut
u01117|plain yoghurt|🥣|245|245|cup|100|sa|Top with|yog
u01079|low-fat milk|🥛|250|250|glass|125|sa|Serve with|milk
u01009|cheddar|🧀|40|28|slice|20|va|Top with grated|ched
u01129|boiled eggs|🥚|100|50|egg|50|va|Top with sliced|egg
u16070|cooked lentils|🫘|198|198|cup|80|v|Stir in|lent
u16358|tinned chickpeas|🫘|152|152|cup|75|va|Stir in|cpea
u16029|tinned kidney beans|🫘|128|256|cup|80|v|Stir in|kid
u11313|cooked peas|🫛|160|160|cup|80|va|Stir in|peas
u15089|tinned pilchards|🐟|114|38|pilchard|0|a||
u15121|tinned tuna|🐟|120|120|tin|60|va|Top with drained|tuna
u15237|cooked salmon|🐟|120|178|fillet|0|a||
u23563|cooked lean beef mince|🥩|120|120|portion|0|a||mince
u05064|cooked chicken breast|🍗|130|130|breast|0|a||chick
u16087|peanuts|🥜|28|28|handful|15|va|Sprinkle over|
u11263|fried mushrooms|🍄|108|108|cup|54|va|Top with|mush
u11674|baked potato with skin|🥔|173|173|medium potato|0|a||pot
uzaflife|FutureLife|🥣|50|50|bowl|0|a||flife
uzapronu|ProNutro|🥣|50|50|bowl|0|a||pronu
u19904|dark chocolate|🍫|20|7|block|7|sa|Grate over|`.split('\n').map(l => { const [id, name, icon, max, ug, unit, add, ctx, how, k] = l.split('|'); return {id, name, icon, max:+max, ug:+ug, unit, add:+add, ctx, how, k}; });
const WHY = {vitA:'Vision and immunity', b1:'Turning food into energy', b2:'Energy and skin', b3:'Energy and skin', b5:'Energy', b6:'Brain and energy', folate:'Making new cells', b12:'Nerves and red blood cells', vitC:'Immunity and healing', vitD:'Strong bones', vitE:'Protecting your cells', calcium:'Bones and teeth', iodine:'Your thyroid', iron:'Healthy red blood cells', magnesium:'Muscles and nerves', phos:'Bones and energy', potassium:'Heart and blood pressure', zinc:'Immunity and healing'};
const fillN = f => foodById(f.id)?.n;
const fillOK = f => fillN(f) && !(f.k && prefs().avoid.includes(f.k)) && !(prefs().dislikes || []).some(d => hitWord(f.name, d)) && !(diet().length && dietCheck([f.name]).no.length);
const roundUp = g => g < 30 ? Math.max(5, Math.ceil(g/5 - .01)*5) : Math.ceil(g/10 - .01)*10;
function unitText(f, g) { const n = g/f.ug; if (f.ug < 3) return `about ${Math.round(n)} ${plural(f.unit, Math.round(n))}`; const r = Math.round(n*2)/2 || .5; return `about ${qty(r)} ${r > 1 ? (f.unit === 'strawberry' ? 'strawberries' : f.unit === 'tbsp' ? 'tbsp' : plural(f.unit, r)) : f.unit}`; }
// Spinach has calcium and iron, but the body takes up little of that calcium, so it isn't suggested for it.
const helps = (f, k) => !(k === 'calcium' && /spinach/.test(f.name)) && (fillN(f)[k] || 0) > 0;

function gapsFor(d, extra) { // what is still missing, biggest gap first
  const T = targets(), t = total(entries(d).map(e => e.n));
  return MICROS.map(k => { const have = t.sum[k] + (extra?.[k] || 0); return {k, T:T[k], have, need:T[k]-have, p:have/T[k], miss:t.miss[k]}; }).filter(g => g.T > 0 && g.p < .95).sort((a, b) => a.p-b.p);
}
function waysFor(g) {
  return FILL.filter(f => fillOK(f) && f.ctx.includes('a') && helps(f, g.k)).map(f => { const n = fillN(f), exact = g.need/(n[g.k]/100), full = exact <= f.max*1.02, a = full ? Math.min(f.max, roundUp(exact)) : f.max, home = !!(f.k && S.pantry[f.k]); return {f, g:a, full, to:(g.have + n[g.k]*a/100)/g.T, kcal:n.kcal*a/100, home}; })
    .filter(w => w.to - g.p >= .08).sort((a, b) => score(b)-score(a)).slice(0, 3);
  function score(w) { return Math.min(1, (w.to - g.p)/(1 - g.p)) + (w.full ? .3 : 0) + (w.home ? .25 : 0) - w.kcal/500 - w.g/900; }
}
// A few foods that together close as many gaps as possible.
function bestFew(gaps, max = 4) {
  const left = Object.fromEntries(gaps.map(g => [g.k, g.need/g.T])), T = targets(), out = [], pool = FILL.filter(f => fillOK(f) && f.ctx.includes('a'));
  while (out.length < max) {
    let best = null; for (const f of pool) { if (out.some(o => o.f === f || (o.f.k && o.f.k === f.k))) continue; const n = fillN(f), g = f.max; let v = 0; for (const k in left) if (helps(f, k)) v += Math.min(left[k], n[k]*g/100/T[k]); v += f.k && S.pantry[f.k] ? .12 : 0; v -= n.kcal*g/100/500; if (!best || v > best.v) best = {f, g, v, kcal:n.kcal*g/100}; }
    if (!best || best.v < .25) break; out.push(best); for (const k in left) if (helps(best.f, k)) left[k] = Math.max(0, left[k] - fillN(best.f)[k]*best.g/100/T[k]);
  }
  return {list:out, done:Object.keys(left).filter(k => left[k] < .05), kcal:out.reduce((a, x) => a + x.kcal, 0)};
}
const fillRow = (f, g, sub) => `<div class="item"><span class="tile">${f.icon}</span><span class="grow"><b>${g} ${foodById(f.id).per || 'g'} ${f.name}</b><span class="small">${sub}</span></span><button class="pill" data-a="fillLog" data-id="${f.id}" data-g="${g}" aria-label="Log ${f.name}">Log it</button></div>`;
function whatLayer() {
  return {kind:'what', title:'What to eat', view() {
    const gaps = gapsFor(day), T = targets(), left = Math.round(T.kcal - total(entries(day).map(e => e.n)).sum.kcal), few = bestFew(gaps), nm = k => NUT[k].name;
    if (!gaps.length) return `<div class="quiz"><span class="huge">🎉</span><h1>You've reached every vitamin and mineral goal today</h1><p class="mute">Eat what you feel like for the rest of the day.</p></div>`;
    return `${few.list.length ? `<section class="card stack"><h2>The quickest way there</h2><p class="small">${few.done.length === gaps.length ? 'Together, these cover everything you still need today' : few.done.length ? `Together, these reach ${few.done.length} of the ${gaps.length} goals still open` : 'Together, these get you a lot closer'}, for about ${Math.round(few.kcal/10)*10} kcal${left > 0 ? `. You have ${left.toLocaleString('en-ZA')} kcal left` : ''}.</p><div class="list">${few.list.map(x => fillRow(x.f, x.g, cap(unitText(x.f, x.g)) + (x.f.k && S.pantry[x.f.k] ? '. In your kitchen' : ''))).join('')}</div></section>` : ''}
    <section class="stack"><h2>One goal at a time</h2><p class="small">Biggest gaps first. Pick one food for each.</p>${(this.all ? gaps : gaps.slice(0, 6)).map(g => { const w = waysFor(g), n = Math.round(g.p*100); return `<div class="card gap"><div class="row sp"><h3>${nm(g.k)}</h3><span class="small">${n}%, ${fmt(g.need, g.k)} ${NUT[g.k].unit} to go</span></div><span class="small">${WHY[g.k]}</span>${bar(g.have, g.T, 'carb', nm(g.k))}<div class="list">${w.length ? w.map(x => fillRow(x.f, x.g, `${cap(unitText(x.f, x.g))}. ${x.full ? 'Gets you there' : `Takes you to ${Math.round(x.to*100)}%`}${x.home ? '. In your kitchen' : ''}`)).join('') : '<p class="small">No single food on the list adds much here.</p>'}</div>${g.k === 'vitD' ? '<p class="small">Few foods have much vitamin D. Your skin also makes it in sunlight.</p>' : ''}${g.miss ? `<p class="small">${g.miss} food${g.miss === 1 ? '' : 's'} you logged ${g.miss === 1 ? 'doesn\'t' : 'don\'t'} list this, so you may have had more.</p>` : ''}</div>`; }).join('')}${!this.all && gaps.length > 6 ? `<button class="btn alt wide" data-a="allGaps">Show ${gaps.length-6} more goals</button>` : ''}</section>
    <button class="btn alt wide" data-a="goalCook">Find a recipe for these goals</button><p class="small">Missing a goal on one day is normal. What you eat over a week or so matters more. This is general information, not medical advice.</p>`; }};
}

// ---------- Extras that make a recipe fit today's goals ----------
const SAVOURY = ['onion','garlic','chick','thigh','mince','hake','tuna','tom','ttom','ched','feta','cab','broc','spin','mush','pep','egg','cumin','curry','stock','pasta','rice','lent','kid','cpea'];
const isSweet = r => r.cat === 'Dessert' || r.ing.some(([k]) => ['flife','pronu','weet'].includes(k)) || (!r.ing.some(([k]) => SAVOURY.includes(k)) && (r.meals.includes('Breakfast') || r.meals.includes('Snacks')));
function boostsFor(r, n) {
  const names = [r.name, ...namesOf(r)].join(' ').toLowerCase(), c = isSweet(r) ? 's' : 'v', T = targets(), gaps = gapsFor(shownToday, n), left = Object.fromEntries(gaps.map(g => [g.k, g.need/g.T])), out = [];
  const meatKosher = has('kosher') && r.ing.some(([k]) => tagsOf(ING[k]?.name || '').has('meat')), core = f => f.name.replace(/^(cooked|baby|tinned|boiled|plain|low-fat|red) /, '').replace(/s$/, '');
  const pool = FILL.filter(f => f.add && f.ctx.includes(c) && fillOK(f) && !r.ing.some(([k]) => k === f.k) && !names.includes(core(f)) && !(meatKosher && tagsOf(f.name).has('dairy')));
  while (out.length < 3) {
    let best = null; for (const f of pool) { if (out.some(o => o.f === f || (o.f.k && o.f.k === f.k))) continue; const m = fillN(f); let v = 0; const by = []; for (const k in left) if (helps(f, k)) { const x = m[k]*f.add/100/T[k]; v += Math.min(left[k], x); if (x >= .05 && left[k] > .02) by.push([k, x]); } if (f.k && S.pantry[f.k]) v += .05; if (by.length && (!best || v > best.v)) best = {f, v, by:by.sort((a, b) => b[1]-a[1]).slice(0, 2)}; }
    if (!best || best.v < .08) break; out.push(best); for (const k in left) if (helps(best.f, k)) left[k] = Math.max(0, left[k] - fillN(best.f)[k]*best.f.add/100/T[k]);
  }
  return out;
}
const addN = (a, b) => Object.fromEntries(KEYS.map(k => [k, a[k] == null && b[k] == null ? null : (a[k] || 0) + (b[k] || 0)]));
const extraFoods = l => [...(l.ex || [])].map(id => FILL.find(f => f.id === id)).filter(Boolean);
const withExtras = l => extraFoods(l).reduce((n, f) => addN(n, scale(fillN(f), f.add/100)), recipeN(l.r));
const extraSteps = l => extraFoods(l).map(f => `${f.how} ${f.name}, ${f.add} ${foodById(f.id).per || 'g'} per portion (${unitText(f, f.add)}).`);

// ---------- Recipe page ----------
const sourceText = r => !r.online ? '' : r.src === 'web' ? `Added from ${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">${esc(hostOf(r.link))}</a>` : 'a website'}` : `From TheMealDB${r.link ? `, <a href="${esc(r.link)}" target="_blank" rel="noopener">original recipe</a>` : ''}`;
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return 'a website'; } };
const TINTS = ['guava','butter','leaf','sky'], tint = r => TINTS[[...r.name].reduce((a, c) => a + c.charCodeAt(0), 0) % 4];
function recipeLayer(r, run) {
  return {kind:'recipe', title:'Recipe', r, run, por: run ? cookPortions(run) : r.portions, ex:new Set(), tk:new Set(), right: S.recipes[r.id] && !S.recipes[r.id].online ? `<button class="ic" data-a="editRec" data-id="${esc(r.id)}" aria-label="Edit recipe">${ic('pen')}</button>` : '',
    view() {
      const saved = !!allRecipes()[r.id], x = this.r = allRecipes()[r.id] || r; if (!run && !this.touched) this.por = x.portions;
      const base = recipeN(x), f = this.por/x.portions, rt = rate(x.id), boosts = this.boosts ||= boostsFor(x, base), n = withExtras(this), ex = extraFoods(this), pic = x.pic || x.img, bad = (x.raw || []).filter(w => !w.k).length, per = v => Math.round(v*100);
      const av = x.ing.filter(([k]) => prefs().avoid.includes(k)).map(([k]) => ING[k].name), miss = x.tools.filter(t => prefs().tools[t] === false).map(t => TOOLS[t][1]);
      return `<div class="rhero" style="--t:var(--${tint(x)})">${pic ? `<img src="${esc(pic)}" alt="" data-e="${esc(x.icon)}">` : `<span class="e" aria-hidden="true">${esc(x.icon)}</span>`}</div>
      <div class="rtitle"><h1>${esc(x.name)}</h1><p class="small">${[x.meals.join(', '), sourceText(x)].filter(Boolean).join('. ')}</p></div>
      <div class="facts"><div><b>${mins(x) || 0}</b>minutes</div><div><b>${Math.round(n.kcal || 0)}</b>kcal each</div><div><b>${Math.round(n.protein || 0)} g</b>protein each</div></div>
      ${dietNote(x)}${disliked(x) ? `<p class="note">Has something you dislike: ${esc(disliked(x))}.</p>` : ''}${x.online && x.raw && heatOf(x) ? '<p class="note">This one may be hot. Start with half the chilli.</p>' : ''}${av.length ? `<p class="note">Contains food you avoid: ${av.map(esc).join(', ')}.</p>` : ''}${miss.length ? `<p class="note">Needs ${miss.join(' and ')}, which you said you don't have.</p>` : ''}
      ${boosts.length ? `<section class="boost stack"><div><h2>Make it fit today's goals</h2><p class="small">The recipe below stays as it is. Tick an extra to add it.</p></div>${boosts.map(b => `<button class="tick" role="checkbox" aria-checked="${this.ex.has(b.f.id)}" data-a="exTick" data-id="${b.f.id}"><span class="box"></span><span style="font-size:28px" aria-hidden="true">${b.f.icon}</span><span class="grow"><b>${cap(b.f.name)}, ${b.f.add} ${foodById(b.f.id).per || 'g'}</b><span class="small">${b.by.map(([k, v]) => `+${per(v)}% ${NUT[k].name[0].toLowerCase() + NUT[k].name.slice(1)}`).join(', ')}${b.f.k && S.pantry[b.f.k] ? '. In your kitchen' : ''}</span></span></button>`).join('')}</section>` : ''}
      <section class="card"><div class="row sp"><h2>Ingredients</h2><div class="row" style="gap:2px"><button class="ic" data-a="por" data-n="-1" aria-label="Fewer portions" ${this.por <= 1 ? 'disabled' : ''}><b style="font-size:26px">−</b></button><span>${qty(this.por)} portion${this.por > 1 ? 's' : ''}</span><button class="ic" data-a="por" data-n="1" aria-label="More portions"><b style="font-size:24px">+</b></button></div></div>
        ${x.online && x.raw && !x.said ? '<p class="small">The number of portions is a guess. Change it under Check the details.</p>' : ''}<div class="list ings">${x.ing.map(([k, g]) => { const ok = stockOf(k) >= g*f*.95, m = x.raw ? x.raw.filter(w => w.k === k).map(w => w.m).filter(Boolean).join(' + ') : ''; return `<button class="item tick" role="checkbox" aria-checked="${this.tk.has(k)}" data-a="ingTick" data-id="${esc(k)}"><span class="box"></span><span class="grow"><b>${ING[k].icon} ${cap(esc(ING[k].name))}</b>${m || ok || stockOf(k) ? `<span class="small">${[m && f === 1 ? esc(m) : '', ok ? 'You have this' : stockOf(k) ? `You have ${amt(k, stockOf(k))}` : ''].filter(Boolean).join('. ')}</span>` : ''}</span><span class="k">${amt(k, g*f)}</span></button>`; }).join('')}${ex.map(e => `<div class="item"><span class="flag">Extra</span><b class="grow">${e.icon} ${cap(e.name)}</b><span class="k">${Math.round(e.add*this.por)} ${foodById(e.id).per || 'g'}</span></div>`).join('')}</div>${x.raw?.some(w => !w.k || w.k === '-' || !w.g) ? `<p class="small">Also: ${x.raw.filter(w => !w.k || w.k === '-' || !w.g).map(w => esc((w.k ? `${w.m} ${w.n}` : w.line || `${w.m} ${w.n}`).trim())).join(', ')}.${bad ? ' Not counted in the nutrition.' : ''}</p>` : ''}</section>
      <section class="stack"><h2>Method</h2><ol class="steps cards">${x.steps.map(s => `<li>${stepText(s)}</li>`).join('')}${extraSteps(this).map(s => `<li class="x">${esc(s)}</li>`).join('')}</ol>${f > 1.6 ? '<p class="small">Cooking times are for the original batch. Larger amounts can need longer and a bigger pot.</p>' : ''}${x.keep ? `<p class="small">Cool leftovers and put them in the fridge within an hour or so. Eat within ${x.keep} day${x.keep > 1 ? 's' : ''}${x.freeze ? ', or freeze them' : ''}, and reheat until steaming hot.</p>` : ''}${x.cold && (prefs().packDays || []).length ? '<p class="note ok">Good cold. With no fridge on campus, pack it in a cool bag with an ice brick. Food like chicken, eggs, cheese and cooked pasta shouldn\'t be warm for more than 2 hours.</p>' : ''}</section>
      <button class="btn tall wide" data-a="cookMode">Start cooking</button><div class="two"><button class="btn alt" data-a="logRec">Log a portion</button>${run ? '' : '<button class="btn alt" data-a="toPlan">Add to plan</button>'}${run?.cooked || !saved ? '' : '<button class="btn alt" data-a="madeIt">I made this</button>'}${saved ? '' : '<button class="btn alt" data-a="oSave">Save recipe</button>'}${x.online ? '<button class="btn alt" data-a="oCheck">Check the details</button>' : ''}</div>
      <section class="card stack"><div class="row sp"><h2>One portion${ex.length ? ' with extras' : ''}</h2><b>${Math.round(n.kcal || 0)} kcal</b></div>${macros(n, targets())}<details><summary>All nutrients</summary>${nutTable(n)}</details>${x.online ? '<p class="small">Nutrition and times are estimates.</p>' : ''}</section>
      <section class="card stack"><h2>What you need</h2><div class="chips static">${['🔪 Knife and board', '🥄 Spoon and bowl', ...x.tools.map(t => `${TOOLS[t][0]} ${cap(TOOLS[t][1].replace(/^an? /, ''))}`)].map(t => `<span>${t}</span>`).join('')}</div></section>
      ${saved ? `<section class="card stack"><h2>${rt.made ? `Made ${rt.made} time${rt.made === 1 ? '' : 's'}` : 'What do you think?'}</h2><div class="two"><button class="btn ${rt.like > 0 ? '' : 'alt'}" data-a="like" data-n="1" aria-pressed="${rt.like > 0}">👍 I like it</button><button class="btn ${rt.like < 0 ? '' : 'alt'}" data-a="like" data-n="-1" aria-pressed="${rt.like < 0}">👎 Hide it</button></div>${x.online ? `<button class="txt del" data-a="rKill" data-id="${esc(x.id)}">Delete recipe</button>` : ''}</section>` : ''}`; }};
}

// ---------- Cook tab ----------
const SITES = [['EatingWell','https://www.eatingwell.com/search?q='],['Skinnytaste','https://www.skinnytaste.com/?s='],['Pinch of Yum','https://pinchofyum.com/?s='],['Healthy Food Guide','https://www.healthyfood.com/?s=']];
const IDEAS = ['Chicken','Vegetarian','Beef','Pasta','Breakfast','Side','Lamb'];
let cq = '', cweb = {q:null, list:[], state:''}, cideas = {day:'', list:[]}, cshow = 8, ct;
const goalScore = (r, gaps) => { const n = recipeN(r); return gaps.reduce((a, g) => a + Math.min(g.need/g.T, (n[g.k] || 0)/g.T), 0); };
const goalTags = (r, gaps) => { const n = recipeN(r); return gaps.map(g => [g.k, (n[g.k] || 0)/g.T]).filter(x => x[1] >= .2).sort((a, b) => b[1]-a[1]).slice(0, 2).map(x => NUT[x[0]].name).join(', '); };
const rcard = (r, sub) => `<button data-a="openRec" data-id="${esc(r.id)}"><span class="pic" style="background:var(--${tint(r)})">${r.pic ? `<img src="${esc(r.pic)}" alt="" loading="lazy" data-e="${esc(r.icon)}">` : esc(r.icon)}</span><span class="cap"><b>${esc(r.name)}</b><span class="small">${timeText(r)}, ${Math.round(recipeN(r).kcal)} kcal</span>${sub ? `<span class="small has">${sub}</span>` : ''}</span></button>`;
const wcard = m => `<button data-a="webOpen" data-id="${esc(m.idMeal)}"><span class="pic"><img src="${esc(m.strMealThumb)}/small" alt="" loading="lazy" data-e="${icon(m.strMeal)}"></span><span class="cap"><b>${esc(m.strMeal)}</b><span class="small">${[m.strCategory, m.strCountry || m.strArea].filter(Boolean).map(esc).join(', ') || 'TheMealDB'}</span></span></button>`;
const webFits = m => !/^(pork|seafood)$/i.test(diet().length ? m.strCategory || '' : '') && !(diet().length && dietCheck([m.strMeal, ...mdNames(m)]).no.length) && !(prefs().dislikes || []).some(d => hitWord(m.strMeal, d));
function vCook() {
  return `<header class="hero slim"><div class="row sp"><div><h1>Cook a meal</h1><span class="small">Find something good to make</span></div>${gear()}</div><input type="search" id="cq" aria-label="Search recipes" autocomplete="off" placeholder="Search a dish or ingredient" value="${esc(cq)}"></header><div id="cres" class="stack" style="gap:20px">${cookRes()}</div>`;
}
function sites(q) {
  return `<section class="card stack"><h2>More recipe sites</h2><p class="small">${q ? `Opens a search for “${esc(q)}” on their website.` : 'These open in your browser.'}</p><div class="list">${SITES.map(([n, u]) => `<a class="item" href="${esc(q ? u + encodeURIComponent(q) : new URL(u).origin)}" target="_blank" rel="noopener"><b class="grow">${n}</b>${ic('next')}</a>`).join('')}</div><button class="btn alt wide" data-a="impOpen">Add a recipe you found</button></section>`;
}
function cookRes() {
  const q = cq.trim(), gaps = gapsFor(shownToday);
  if (q.length > 1) {
    const ws = words(q).map(stem), mine = Object.values(allRecipes()).filter(r => fitsDiet(r) && okFood(r) && ws.every(w => words([r.name, ...namesOf(r)].join(' ')).some(x => x.startsWith(w) || stem(x).startsWith(w)))).map(r => [(words(r.name).some(x => ws.some(w => stem(x).startsWith(w))) ? 100 : 0) + scoreOf(r, null, stockOf), r]).sort((a, b) => b[0]-a[0]).map(x => x[1]);
    const web = cweb.q === q ? cweb : {list:[], state:navigator.onLine ? 'busy' : 'off'}, wl = web.list.filter(m => webFits(m) && !S.recipes['tm' + m.idMeal]);
    return `${mine.length ? `<section class="stack"><h2>In the app</h2><div class="shelf">${mine.slice(0, 12).map(r => rcard(r, goalTags(r, gaps))).join('')}</div></section>` : ''}
    <section class="stack"><h2>From the web</h2>${wl.length ? `<div class="shelf">${wl.slice(0, 20).map(wcard).join('')}</div>` : web.state === 'busy' ? '<p class="mute" role="status">Searching…</p>' : web.state === 'off' ? '<p class="note">You\'re offline. Recipes in the app still work.</p>' : web.state === 'fail' ? '<p class="note">The recipe site didn\'t answer. Try again in a moment.</p>' : '<p class="mute">Nothing on TheMealDB for this. Try one simple word, or a site below.</p>'}</section>${sites(q)}`;
  }
  const l = candidates(rfilter === 'All' ? null : rfilter, rquick ? 20 : 999).filter(r => !rhave || !haveOf(r).miss.length), rank = l.map(r => [scoreOf(r, rfilter === 'All' ? null : rfilter, stockOf), r]).sort((a, b) => b[0]-a[0]).map(x => x[1]);
  const goal = gaps.length ? candidates().map(r => [goalScore(r, gaps), r]).sort((a, b) => b[0]-a[0]).slice(0, 6).map(x => x[1]) : [], no = Object.values(allRecipes()).filter(r => rate(r.id).like < 0), have = Object.keys(S.pantry).filter(k => MD_ASK[k] && ingOK(k)).slice(0, 8);
  return `${goal.length ? `<section class="stack" id="goals"><div><h2>Good for today's goals</h2><span class="small">These cover the most of what you still need</span></div><div class="hs">${goal.map(r => rcard(r, goalTags(r, gaps))).join('')}</div></section>` : ''}
  ${have.length ? `<section class="stack"><h2>Use what you have</h2><div class="chips">${have.map(k => `<button data-a="cookQ" data-v="${esc(MD_ASK[k].replace(/_/g, ' ').replace(/^minced beef$/, 'mince').replace(/^courgettes$/, 'marrow').replace(/ (breast|thighs)$/, ''))}">${ING[k].icon} ${cap(ING[k].name)}</button>`).join('')}</div></section>` : ''}
  <section class="stack"><h2>All recipes</h2><div class="chips">${['All', ...MEALS].map(m => `<button data-a="rf" data-v="${m}" aria-pressed="${rfilter === m}">${m}</button>`).join('')}<button data-a="rq" aria-pressed="${rquick}">20 min or less</button><button data-a="rh" aria-pressed="${rhave}">I have everything</button></div>
  ${rank.length ? `<div class="shelf">${rank.slice(0, cshow).map(r => rcard(r, why(r))).join('')}</div>${rank.length > cshow ? `<button class="btn alt wide" data-a="cookMore">Show more recipes</button>` : ''}` : `<p class="mute">Nothing matches. ${rhave ? 'Turn off “I have everything” to see what you could make with a few extras.' : 'Try another filter.'}</p>`}</section>
  ${cideas.list.length ? `<section class="stack"><h2>New ideas from the web</h2><div class="hs">${cideas.list.filter(m => webFits(m) && !S.recipes['tm' + m.idMeal]).slice(0, 10).map(wcard).join('')}</div></section>` : ''}
  ${sites('')}<button class="btn alt wide" data-a="newRec">Write my own recipe</button>${no.length ? `<details><summary>Hidden recipes (${no.length})</summary><div class="shelf">${no.map(r => rcard(r)).join('')}</div></details>` : ''}<p class="small">Web recipes and photos: <a href="https://www.themealdb.com" target="_blank" rel="noopener" style="color:var(--link)">TheMealDB</a>. Only your search word is sent.</p>`;
}
const cookShow = () => { const e = $('#cres'); if (e && tab === 'cook') e.innerHTML = cookRes(); };
async function cookWeb() {
  const q = cq.trim(); if (q.length < 3 || cweb.q === q) return; if (!navigator.onLine) { cweb = {q, list:[], state:'off'}; return cookShow(); }
  cweb = {q, list:[], state:'busy'}; const one = q.toLowerCase().replace(/\s+/g, '_'), last = words(q).at(-1), ask = [mdGet('search.php?s=' + encodeURIComponent(q)), mdGet('filter.php?i=' + encodeURIComponent(one))]; if (/\s/.test(q) && last) ask.push(mdGet('search.php?s=' + encodeURIComponent(last)));
  const r = await Promise.allSettled(ask); if (cweb.q !== q) return; const seen = new Set(), list = r.flatMap(x => x.status === 'fulfilled' ? x.value : []).filter(m => m.idMeal && !seen.has(m.idMeal) && seen.add(m.idMeal));
  cweb = {q:!list.length && r.every(x => x.status === 'rejected') ? q + ' ' : q, list, state:r.every(x => x.status === 'rejected') ? 'fail' : ''}; if (cweb.state) cweb.q = q; cookShow(); if (cweb.state === 'fail') setTimeout(() => { if (cweb.state === 'fail') cweb.q = null; }, 4000);
}
async function cookIdeas() {
  if (cideas.day === shownToday || !navigator.onLine) return; cideas.day = shownToday; const n = Math.round(dparse(shownToday)/864e5), c = has('vegan') ? 'Vegan' : has('veg') || has('pesc') ? 'Vegetarian' : IDEAS[n % IDEAS.length];
  try { const l = await mdGet('filter.php?c=' + c), s = l.length ? n*7 % l.length : 0; cideas.list = [...l.slice(s), ...l.slice(0, s)]; if (!cq.trim() && !stack.length) { const y = scrollY; cookShow(); scrollTo(0, y); } } catch { cideas.day = ''; }
}
function cookAfter() { const i = $('#cq'); i.oninput = () => { cq = i.value; cookShow(); clearTimeout(ct); ct = setTimeout(cookWeb, 700); }; i.onkeydown = e => { if (e.key === 'Enter') { i.blur(); clearTimeout(ct); cookWeb(); } }; cookIdeas(); }

// ---------- Bring in a recipe from a website ----------
const H_ING = /^(the\s+)?ingredients?\b[^a-z]*$|^what you('ll)? need\b.{0,12}$/i, H_STEP = /^(instructions?|directions?|method|steps|preparation|how to make.{0,60}|cooking instructions)[^a-z]*$/i, H_END = /^(notes?|nutrition.*|equipment|video|tips?.{0,30}|did you make.*|rate .*|reviews?.*|comments?.*|storage.*|more .*recipes.*|you may also.*|keywords?.*|tags?.*|course.*|cuisine.*|originally appeared.*)$/i;
const timeOf = (t, w) => { const m = t.match(new RegExp(w + '\\s*(?:time)?\\s*:?\\s*(?:(\\d+)\\s*(?:hours?|hrs?|h)\\b)?\\s*(?:(\\d+)\\s*(?:min))?', 'i')); return m && (m[1] || m[2]) ? (+m[1] || 0)*60 + (+m[2] || 0) : 0; };
function readIngredient(line) {
  const main = line.replace(/,(?!\d).*$/, ''), low = main.toLowerCase(); let hit = null;
  for (const k of MD_NAMES) { if (k.length < 3 || (hit && k.length < hit.k.length)) continue; const re = new RegExp('(^|[^a-z])(' + k.replace(/[()]/g, '\\$&') + ')(?=e?s?([^a-z]|$))', 'g'); let m; while ((m = re.exec(low))) { const at = m.index + m[1].length; if (!hit || k.length > hit.k.length || at > hit.at) hit = {k, at}; re.lastIndex = m.index + 1; } }
  const meas = hit ? main.slice(0, hit.at).trim() : '', info = hit ? MD[hit.k] : null; if (!info) return {n:line, m:'', line, k:null, g:0, sure:true};
  const r = {n:hit.k, m:meas, line, k:info.key, g:0, sure:true}; if (info.key !== '-') { const a = mdGrams(meas || (/taste|garnish|serv/i.test(line) ? 'to taste' : ''), info); r.g = Math.round(a.g*10)/10; r.sure = a.sure; }
  return r;
}
function readRecipe(text, name, link) {
  let L = text.replace(/\r/g, '').split('\n').map(l => l.replace(/^[\s▢☐□•*·–\-]+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  L = L.reduce((a, l) => { const p = a.at(-1); if (p && /^[\d\s½¼¾⅓⅔⅛./]+(cups?|tbsp|tsp|g|kg|ml|oz|lb|tablespoons?|teaspoons?|cloves?|ounces?|pounds?)?$/i.test(p) && /^\D/.test(l) && !H_STEP.test(l)) a[a.length-1] = `${p} ${l}`; else a.push(l); return a; }, []);
  let s = -1, i = -1; L.forEach((l, n) => { if (H_STEP.test(l)) { const h = L.slice(0, n).findLastIndex(x => H_ING.test(x)); if (h >= 0 && n - h > 2 && (s < 0 || h > i)) { s = n; i = h; } } });
  let ings, steps; const amount = /^(\d|[½¼¾⅓⅔⅛]|an? |a pinch|pinch|salt|handful|juice)/i;
  if (s >= 0) { ings = L.slice(i+1, s); steps = L.slice(s+1); const e = steps.findIndex((l, n) => n > 0 && H_END.test(l)); if (e > 0) steps = steps.slice(0, e); }
  else { const h = L.findIndex(l => H_ING.test(l)), body = h >= 0 ? L.slice(h+1) : L; ings = body.filter(l => amount.test(l) && l.length < 110 && !/^\d+[.)]\s/.test(l)); steps = body.filter(l => !ings.includes(l) && (l.length > 45 || /^\d+[.)]\s/.test(l))); }
  ings = ings.filter(l => l.length < 160 && !/:$/.test(l) && !/^(\d+x)+$|^(us|metric|scale|cook mode|print|save|original recipe).{0,40}$/i.test(l) && /[a-z]{3}/i.test(l)); steps = steps.filter(l => l.length > 12 && !/^step \d+$/i.test(l));
  ings = ings.flatMap(l => /^(kosher |sea )?salt (and|&) .{0,24}pepper/i.test(l) ? ['Salt to taste', 'Black pepper to taste'] : [l]);
  if (!ings.length || !steps.length) return null;
  const raw = ings.map(readIngredient), st = mdSteps(steps.join('\n')), txt = st.join(' '), sv = text.match(/(?:serves|servings?|yields?|makes)\s*:?\s*(?:about\s*)?(\d{1,2})\b/i) || text.match(/\b(\d{1,2})\s*servings?\b/i), mt = [...txt.matchAll(/\{(\d+)\}/g)].reduce((a, x) => a + +x[1], 0);
  const r = {id:'web' + uid(), name:name.trim() || 'My recipe', icon:icon(name), meals:/breakfast|oat|pancake|granola|muesli|smoothie/i.test(name) ? ['Breakfast'] : ['Supper','Lunch'], cat:'', from:'', img:'', link:/^https?:\/\//.test(link) ? link : '', portions:sv ? Math.max(1, +sv[1]) : 4, said:!!sv, prep:timeOf(text, 'prep') || Math.min(30, 5 + raw.length), cook:timeOf(text, 'cook') || Math.min(240, mt), keep:2, freeze:false, tools:MD_TOOL.filter(x => x[1].test(txt)).map(x => x[0]), steps:st, raw, online:true, src:'web'};
  return mdApply(r);
}
const importLayer = () => ({kind:'imp', title:'Add a recipe you found', v:{name:'', link:'', text:''},
  view() { return `<ol class="steps"><li>On the recipe page, hold your finger on the ingredients and drag the handles to select down to the end of the method. Tap <b>Copy</b>.</li><li>Come back here and tap <b>Paste</b>.</li></ol><label class="f">Recipe name<input type="text" id="im-name" value="${esc(this.v.name)}"></label><label class="f">Recipe text<textarea id="im-text" rows="9" placeholder="Ingredients&#10;500 g chicken&#10;1 onion&#10;&#10;Method&#10;Fry the onion until soft.">${esc(this.v.text)}</textarea></label><button class="btn alt" data-a="impPaste">Paste</button><label class="f">Link to the page (optional)<input type="text" inputmode="url" id="im-link" value="${esc(this.v.link)}"></label><button class="btn wide" data-a="impGo">Make the recipe</button><p class="small">The recipe stays on this phone, for your own use. It isn't uploaded anywhere.</p>`; },
  after() { for (const k of ['name','link','text']) $('#im-' + k, this.el).oninput = e => this.v[k] = e.target.value; }});

Object.assign(PLAN_ACTIONS, {
  allGaps: () => { cur().all = true; redraw(); }, eatWhat: () => push(whatLayer()), goalCook: () => { cq = ''; tab = 'cook'; closeTo(0); },
  fillLog: d => { const h = new Date().getHours(), f = foodById(d.id), l = amountLayer({food:f, meal:h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 18 ? 'Snacks' : 'Supper'}); l.u = l.us.findIndex(x => x.g === 1); l.q = String(d.g); push(l); },
  exTick: d => { const l = cur(); l.ex.has(d.id) ? l.ex.delete(d.id) : l.ex.add(d.id); redraw(); }, ingTick: d => { const l = cur(); l.tk.has(d.id) ? l.tk.delete(d.id) : l.tk.add(d.id); redraw(); },
  por: d => { const l = cur(); l.touched = true; l.por = Math.max(1, Math.round(l.por + +d.n)); redraw(); },
  cookMode: () => { const l = cur(); push(cookLayer({...l.r, steps:[...l.r.steps, ...extraSteps(l)]}, l)); },
  logRec: () => { const l = cur(), h = new Date().getHours(), m = l.run?.meal || (l.r.meals.length === 1 ? l.r.meals[0] : l.r.meals.find(x => x === (h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : 'Supper')) || l.r.meals[0]), ex = extraFoods(l); push(portionLayer({id:'r:' + l.r.id, name:l.r.name + (ex.length ? ` + ${ex.map(f => f.name).join(', ')}` : ''), icon:l.r.icon, portions:1, items:[{n:withExtras(l)}]}, m)); },
  rf: d => { rfilter = d.v; cshow = 8; cookShow(); }, rq: () => { rquick = !rquick; cookShow(); }, rh: () => { rhave = !rhave; cookShow(); }, cookMore: () => { cshow += 12; cookShow(); },
  cookQ: d => { cq = d.v; $('#cq').value = cq; cookShow(); scrollTo(0, 0); cookWeb(); },
  webOpen: async (d, b) => { if (S.recipes['tm' + d.id]) return push(recipeLayer(S.recipes['tm' + d.id])); let m = [...cweb.list, ...cideas.list].find(x => x.idMeal === d.id); if (!m?.strInstructions) { b.style.opacity = .5; try { m = (await mdGet('lookup.php?i=' + d.id))[0]; } catch {} b.style.opacity = ''; } if (stack.length) return; m?.strInstructions ? push(recipeLayer(fromMeal(m))) : toast('That recipe could not be loaded.'); },
  oCheck: () => push(mdRecipe(cur().r)),
  impOpen: () => push(importLayer()), impPaste: async () => { try { const t = await navigator.clipboard.readText(); if (!t.trim()) return toast('Copy the recipe text first.'); const l = cur(); if (/^https?:\/\/\S+$/.test(t.trim())) l.v.link = t.trim(); else l.v.text = t; redraw(); } catch { toast('Hold your finger in the box and choose Paste.'); } },
  impGo: () => { const v = cur().v; if (!v.name.trim()) return toast('Give the recipe a name.'); if (!v.text.trim()) return toast('Paste the ingredients and method first.'); const r = readRecipe(v.text, v.name, v.link.trim()); if (!r) return toast('Couldn\'t find ingredients and steps. Put “Ingredients” and “Method” above each part.'); replace(recipeLayer(r)); toast('Check the ingredients, then tap Save recipe'); }
});
const planIt = PLAN_ACTIONS.toPlan; // a web recipe has to be saved before it can be planned
PLAN_ACTIONS.toPlan = async () => { const l = cur(), r = l.r; if (!allRecipes()[r.id]) { if (!r.ing.length) return toast('No ingredients could be matched, so this can\'t be planned yet.'); await saveWeb(r); } planIt(); };

// Entries logged before a vitamin or mineral was tracked get it from the same food table. Nothing else about them changes.
const NEWER = ['vitE','b1','b2','b3','b5','b6','phos','iodine'];
function fillNewer() {
  for (const e of Object.values(S.log)) { if (!e.n || !NEWER.some(k => e.n[k] === undefined)) continue; let src = null, f = 0;
    if (/^u/.test(e.foodId || '') && e.g) { src = foodById(e.foodId)?.n; f = e.g/100; } else if (e.mealId?.startsWith('r:') && e.qty) { const r = allRecipes()[e.mealId.slice(2)]; src = r && recipeN(r); f = e.qty; }
    if (src) for (const k of NEWER) if (e.n[k] === undefined && src[k] != null) e.n[k] = src[k]*f; }
}

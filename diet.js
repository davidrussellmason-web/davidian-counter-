// Diets. Works on ingredient names, so it covers the built-in, saved and online recipes in the same way.
// It checks ingredients only. It can't see certification, slaughter, processing or how a kitchen is run.
'use strict';
const DIETS = {pesc:['🐟','Pescatarian','No meat or poultry'], veg:['🥗','Vegetarian','No meat, poultry or fish'], vegan:['🌱','Vegan','Nothing from animals'], sda:['🕊️','Adventist','No pork, no seafood without fins and scales, and no other unclean meats'], halal:['🌙','Halal','No pork or alcohol'], kosher:['✡️','Kosher','No pork or shellfish, and no meat with dairy']};
const PLANTS = ['pesc','veg','vegan']; // choose at most one of these; halal and kosher can be added to any
const diet = () => S.kv.kitchen?.diet || [];
const has = d => diet().includes(d);
const TAG = [
  ['pork', /\b(pork|bacon|hams?|chorizo|lard|prosciutto|pancetta|salami|morcilla|kielbasa|kabanos|sausages?|jam[oó]n|pigs?|trotters?|black pudding|mortadella|pepperoni|frankfurters?)\b/, /turkey ham|beef sausage|chicken sausage|vegetarian|vegan/],
  ['meat', /\b(beef|lamb|chicken|turkey|duck|goat|veal|venison|mince|minced (beef|lamb|pork)|steak|oxtail|livers?|kidneys?|suet|goose|meat|brisket|biltong|doner|mutton|rabbit|gravy|shank|turkey ham)\b/, /turkish|goats? cheese|kidney beans?|beef tomato|stock|bouillon|vegetarian|vegan/],
  ['stock', /\b(beef|chicken|lamb|hot beef|meat)\b.*\b(stock|bouillon|broth)|bouillon|^stock/, /vegetable/],
  ['shell', /\b(prawns?|shrimps?|crabs?|lobsters?|mussels?|clams?|squid|oysters?|conchs?|octopus|scallops?|seafood|crayfish|calamari|snails?)\b/, /oyster mushroom/],
  ['fish', /\b(fish|salmon|cod|codfish|haddock|hake|tuna|anchov\w*|sardines?|pilchards?|mackerel|trout|snapper|barramundi|bass|monkfish|herring|worcestershire|prahok|swordfish|catfish)\b/, /vegan|vegetarian/],
  ['odd', /\b(monkfish|catfish|swordfish|eels?|shark|frogs?|snails?|rabbit|hare|horse|ostrich|crocodile|camel|donkey)\b/],
  ['dairy', /\b(milk|cream|butter|cheese|yogh?urt|ghee|feta|parmesan|parmigiano|mozzarella|cheddar|gruy[eè]re|ricotta|mascarpone|brie|stilton|pecorino|manchego|paneer|custard|dulce de leche|buttermilk|malai|quark|fromage|cr[eè]me|caramel|curds?|queso|milkshake|toffee|whey|emmentaler)\b/, /coconut|almond milk|soya|soy |oat milk|vegetable mil|peanut|nut butter|cream of tartar|butter beans?|vegan|plant-based|cashew butter|cream crackers|custard powder/],
  ['egg', /\b(eggs?|egg yolks?|mayonnaise|meringues?|custard|a[iï]oli)\b/, /egg ?plants?|flax|vegan|custard powder/],
  ['honey', /\bhoney\b/],
  ['alcohol', /\b(wine|brandy|rum|beer|stout|sherry|sake|mirin|cider|marnier|whisk(e)?y|vodka|liqueur|gin|port|vermouth|ale)\b/, /vinegar/],
  ['gelatin', /\b(gelatin\w*|marshmallows?|jelly|turkish delight)\b/, /peanut|agar/],
  ['rennet', /\b(parmesan|parmigiano|pecorino|gruy[eè]re|manchego|emmentaler)\b/],
  ['paste', /curry paste|kimchi|shrimp paste/], ['vanilla', /vanilla (extract|bean paste)|almond extract/],
  ['maybe', /pastry|naan|brioche|croissant|biscuits?|cookies?|oreo|chocolate|chocolate chips|bread rolls?|buns?|pancake|puff|egg noodles|christmas pudding|mincemeat|marzipan|pesto/], ['suetmaybe', /mincemeat|christmas pudding/]];
const tagCache = new Map();
function tagsOf(name) { const n = String(name).toLowerCase(); if (!tagCache.has(n)) tagCache.set(n, new Set(TAG.filter(([, re, not]) => re.test(n) && !(not && not.test(n))).map(t => t[0]))); return tagCache.get(n); }

// -> {no:[reasons], check:[reasons]} for a list of ingredient names
function dietCheck(names) {
  const no = new Set(), ck = new Set(), t = names.map(n => [String(n).toLowerCase(), tagsOf(n)]), any = k => t.filter(x => x[1].has(k)).map(x => x[0]), add = (s, k, f) => any(k).forEach(n => s.add(f(n)));
  const plain = n => n, meatless = has('veg') || has('vegan'), noMeat = meatless || has('pesc');
  if (noMeat) { add(no, 'meat', plain); add(no, 'pork', plain); add(ck, 'stock', n => `${n}: use vegetable stock`); add(ck, 'gelatin', n => `${n}: usually from animals`); add(ck, 'suetmaybe', n => `${n}: may contain beef fat`); }
  if (meatless) { add(no, 'fish', plain); add(no, 'shell', plain); add(ck, 'paste', n => `${n}: often contains shrimp`); }
  if (noMeat && !has('vegan')) add(ck, 'rennet', n => `${n}: often made with animal rennet`);
  if (has('vegan')) { ['dairy','egg','honey'].forEach(k => add(no, k, plain)); add(ck, 'maybe', n => `${n}: may contain milk or egg`); }
  if (has('sda')) ['pork','shell','odd'].forEach(k => add(no, k, plain)); // Leviticus 11
  if (has('halal')) { add(no, 'pork', plain); add(no, 'alcohol', plain); add(ck, 'gelatin', n => `${n}: only if halal`); add(ck, 'shell', n => `${n}: scholars differ`); add(ck, 'vanilla', n => `${n}: usually contains alcohol`); add(ck, 'suetmaybe', n => `${n}: may contain animal fat`); }
  if (has('kosher')) {
    ['pork','shell','odd'].forEach(k => add(no, k, plain)); add(ck, 'gelatin', n => `${n}: only if kosher`); add(ck, 'alcohol', n => `${n}: wine must be kosher certified`); add(ck, 'paste', n => `${n}: often contains shrimp`);
    const meat = [...any('meat'), ...any('stock').filter(n => /beef|chicken|lamb|meat/.test(n))], dairy = any('dairy'); if (meat.length && dairy.length) no.add(`meat with dairy (${meat[0]} and ${dairy[0]})`);
    const fish = any('fish').filter(n => !/worcestershire/.test(n)); if (meat.length && fish.length) ck.add('meat with fish: many people keep these apart');
  }
  return {no:[...no], check:[...ck].filter(c => ![...no].some(n => c.startsWith(n + ':')))};
}
const namesOf = r => r.raw ? r.raw.filter(x => !/^\s*$/.test(x.n)).map(x => x.k?.startsWith('f') && x.def ? x.def.name : x.n) : r.ing.map(([k]) => ING[k]?.name || k);
const dietOf = r => diet().length ? dietCheck(namesOf(r)) : {no:[], check:[]};
const fitsDiet = r => dietOf(r).no.length === 0;
const ingOK = k => !diet().length || (dietCheck([ING[k].name]).no.length === 0);

// Plant-based swaps, in the built-in recipes only: for vegans, and for kosher recipes that have meat in them.
const SWAP = {milk:['soym', 1/1], yog:['soyy', 1], butter:['marg', 1], honey:['syrup', 1]};
const RE = {milk:[/(?<!coconut |soya )\bmilk\b/gi, 'soya milk'], yog:[/(?<!soya )\byoghurt\b/gi, 'soya yoghurt'], butter:[/(?<!peanut )\bbutter\b/gi, 'margarine'], honey:[/\bhoney\b/gi, 'syrup']};
function dietRecipe(r) {
  if (r.t || r.raw) return r; const meat = r.ing.some(([k]) => tagsOf(ING[k].name).has('meat'));
  const ks = r.ing.map(x => x[0]).filter(k => SWAP[k] && (has('vegan') || (has('kosher') && meat && k !== 'honey'))); if (!ks.length) return r;
  const txt = s => ks.reduce((a, k) => a.replace(RE[k][0], m => m[0] === m[0].toUpperCase() ? RE[k][1][0].toUpperCase() + RE[k][1].slice(1) : RE[k][1]), s);
  const x = {...r, name:txt(r.name), ing:r.ing.map(([k, g]) => ks.includes(k) ? [SWAP[k][0], g] : [k, g]), steps:r.steps.map(txt), swapped:ks.map(k => `${ING[SWAP[k][0]].name} instead of ${ING[k].name}`)};
  return dietCheck(namesOf(x)).no.length ? r : x;
}
const CERT = () => [has('halal') && 'Use halal-certified meat and check packets for a halal mark, such as SANHA or MJC.', has('kosher') && 'Use kosher-certified meat, wine and cheese, and packets with a kosher mark. The app can\'t check how food is prepared, or whether your meals keep meat and dairy apart through the day.'].filter(Boolean);
function dietNote(r) {
  const d = dietOf(r), t = tagsOf, meat = r.ing.some(([k]) => t(ING[k]?.name || '').has('meat')); if (!diet().length) return '';
  return (d.no.length ? `<p class="note">Doesn't fit your diet: ${d.no.map(esc).join(', ')}.</p>` : '') + (r.swapped ? `<p class="note ok">Changed for your diet: ${r.swapped.join(', ')}.</p>` : '') + (d.check.length ? `<p class="note">Check: ${d.check.map(esc).join('; ')}.</p>` : '') + (!d.no.length && meat && (has('halal') || has('kosher')) ? `<p class="small">${CERT().join(' ')}</p>` : '');
}
const dietChips = () => `<div class="chips">${Object.entries(DIETS).map(([k, [e, n]]) => `<button data-a="diet" data-v="${k}" aria-pressed="${has(k)}">${e} ${n}</button>`).join('')}</div>`;
function dietCard() {
  const on = diet(), n = Object.values(allRecipes()).filter(fitsDiet).length;
  return `<section class="card stack"><h2>My diet</h2>${dietChips()}<p class="small">${on.length ? `${on.map(d => DIETS[d][2]).join('. ')}. ${n} of your ${Object.keys(allRecipes()).length} recipes fit.` : 'Nothing chosen, so all recipes are used. You can combine Adventist, halal or kosher with another choice.'}</p>${CERT().map(t => `<p class="small">${t}</p>`).join('')}${has('vegan') ? '<p class="small">Plant foods have no vitamin B12 unless it is added, so vegans need fortified foods or a supplement (US National Institutes of Health).</p>' : ''}${has('veg') || has('vegan') ? '<p class="small">Your iron target is 1.8 times higher, because iron from plants is absorbed less well.</p>' : ''}</section>`;
}
Object.assign(PLAN_ACTIONS, {
  diet: async d => { let l = diet(); l = l.includes(d.v) ? l.filter(x => x !== d.v) : [...l.filter(x => !(PLANTS.includes(d.v) && PLANTS.includes(x))), d.v]; await savePrefs({diet:l}); nutCache.clear(); const y = scrollY; if (!stack.length) await fixPlan(); redraw(); if (!stack.length) scrollTo(0, y); }
});

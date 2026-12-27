// Personal preferences, calendar reminders, weight, and repeating a day.
'use strict';
const WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const chip = (a, v, on, l) => `<button data-a="${a}" data-v="${v}" aria-pressed="${on}">${l}</button>`;
const listText = a => (a || []).join(', ');
function prefsLayer() {
  return {kind:'prefs', title:'My preferences', view() { const P = prefs(), sec2 = (h, b, n = '') => `<section class="card stack"><h2>${h}</h2>${b}${n ? `<p class="small">${n}</p>` : ''}</section>`;
    return dietCard() + sec2('Food I love', `<input type="text" id="pf-loves" value="${esc(listText(P.loves))}" placeholder="tacos, pasta, curry" aria-label="Food I love">`, 'Separate with commas. These are suggested more often.')
    + sec2('Food I dislike', `<input type="text" id="pf-dislikes" value="${esc(listText(P.dislikes))}" placeholder="brussels sprouts" aria-label="Food I dislike">`, 'Never suggested, as an ingredient or a dish.')
    + sec2('Packed lunch days', `<div class="chips">${[1,2,3,4,5].map(d => chip('pfPack', d, (P.packDays || []).includes(d), WD[d])).join('')}</div>`, 'On these days, lunch is always something you can eat cold. Leave them all off during holidays.')
    + sec2('Same lunch in a row', `<div class="chips">${[1,2,3].map(n => chip('pfRep', n, (P.lunchRep || 3) === n, `${n} day${n > 1 ? 's' : ''}`)).join('')}</div>`)
    + sec2('Cooking sessions a week', `<div class="chips">${[[0,'Any day'],[2,'2'],[3,'3'],[4,'4']].map(([n, l]) => chip('pfSes', n, (P.sessions || 0) === n, l)).join('')}</div><label class="f">Longest session (minutes)<input type="text" inputmode="numeric" id="pf-max" value="${P.sessMax || 75}"></label>`, 'Several meals are cooked together. In between, you only get meals that take 15 minutes or less.')
    + sec2('Quick breakfasts', `<div class="chips">${chip('pfFast', 1, !!P.fastB, '5 minutes or less')}</div>`)
    + sec2('Treat meals a week', `<div class="chips">${[0,1,2].map(n => chip('pfTreat', n, P.treats === n, n)).join('')}${chip('pfTreat', '', P.treats == null, 'No limit')}</div>`, 'Richer meals like burgers, kept for Friday to Sunday in longer plans.')
    + sec2('Spice', `<div class="chips">${['mild','medium','hot'].map(v => chip('pfSpice', v, P.spice === v, cap(v))).join('')}</div>`, 'Warns you about online recipes that may be too hot.')
    + sec2('Sabbath', `<div class="chips">${chip('pfSab', 1, !!P.sabbath, 'No shopping on Saturday')}</div>`, 'Shopping is moved to Friday before sunset.'); },
    after() { const save = (id, k, f) => { const i = $(id, this.el); i.onchange = () => savePrefs({[k]:f(i.value)}); }, split = v => v.split(/[,\n]/).map(x => x.trim()).filter(Boolean); save('#pf-loves', 'loves', split); save('#pf-dislikes', 'dislikes', split); save('#pf-max', 'sessMax', v => Math.min(240, Math.max(20, num(v) || 75))); }};
}

// ----- Calendar -----
const CAL_TIMES = {prep:'17:00', shop:'14:00', log:'19:30'};
const calTimes = () => ({...CAL_TIMES, ...(prefs().cal || {})});
function calEvents() {
  const t = calTimes(), today = dkey(new Date()), out = [], byDay = {};
  for (const p of runs()) if (!p.cooked && allRecipes()[p.recipe].keep + (mins(allRecipes()[p.recipe]) > 15 ? 1 : 0) > 0 && mins(allRecipes()[p.recipe]) > 0 && p.cook >= today) (byDay[p.cook] ||= []).push(p);
  for (const d of Object.keys(byDay).sort()) { const l = byDay[d], m = l.reduce((a, p) => a + mins(allRecipes()[p.recipe]), 0); out.push({icon:'🍳', d, time:t.prep, len:Math.max(15, m), title:`Cook: ${l.map(p => allRecipes()[p.recipe].name).join(' + ')}`, note:l.map(p => `${allRecipes()[p.recipe].name}: ${qty(cookPortions(p))} portion${cookPortions(p) > 1 ? 's' : ''} for ${p.meal.toLowerCase()}`).join('\n')}); }
  const {items, days} = shopping(), first = runs().filter(p => !p.cooked && p.dates.at(-1) >= today).map(p => p.cook).sort()[0], sat = prefs().sabbath && dparse(today).getDay() === 6;
  for (const s of [0, 1]) { const l = items.filter(x => x.slot === s); if (!l.length) continue; const d = s ? days[1] : sat ? dadd(today, 1) : first && first > today ? noSat(first) : today; out.push({icon:'🛒', d, time:t.shop, len:45, title:`Buy groceries (${l.length} items)`, note:l.map(x => `${cap(ING[x.k].name)}: ${buyText(x)}`).join('\n')}); }
  out.sort((a, b) => a.d + a.time < b.d + b.time ? -1 : 1); out.push({icon:'📝', d:today, time:t.log, len:5, title:"Log today's food", note:"Open David's counter", daily:true}); return out;
}
const stamp = (d, time, add = 0) => { const [h, m] = time.split(':').map(Number), x = dparse(d); x.setHours(h, m + add, 0, 0); return `${x.getFullYear()}${pad(x.getMonth()+1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`; };
const gcal = e => `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title)}&dates=${stamp(e.d, e.time)}/${stamp(e.d, e.time, e.len)}&ctz=${encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Johannesburg')}&details=${encodeURIComponent(e.note.slice(0, 900))}${e.daily ? '&recur=RRULE:FREQ%3DDAILY' : ''}`;
function icsText(ev) {
  const q = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n'), fold = l => { const b = []; let c = ''; for (const ch of l) { if (new TextEncoder().encode(c + ch).length > 73) { b.push(c); c = ' '; } c += ch; } return [...b, c].join('\r\n'); }, now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Davids counter//EN','CALSCALE:GREGORIAN', ...ev.flatMap((e, i) => ['BEGIN:VEVENT', `UID:${e.d}-${i}-${now}@davids-counter`, `DTSTAMP:${now}`, `DTSTART:${stamp(e.d, e.time)}`, `DTEND:${stamp(e.d, e.time, e.len)}`, `SUMMARY:${q(e.title)}`, `DESCRIPTION:${q(e.note)}`, ...(e.daily ? ['RRULE:FREQ=DAILY'] : []), 'BEGIN:VALARM','ACTION:DISPLAY', `DESCRIPTION:${q(e.title)}`, `TRIGGER:-PT${e.daily ? 0 : 30}M`, 'END:VALARM','END:VEVENT']), 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
function calLayer() {
  return {kind:'cal', title:'Calendar reminders', view() { const ev = calEvents(), t = calTimes(), tm = (k, l) => `<label class="f">${l}<input type="time" data-t="${k}" value="${t[k]}"></label>`;
    return `<p>Tap <b>Add</b> to open Google Calendar with the reminder filled in, then tap Save there.</p><section class="card stack"><div class="three">${tm('prep', 'Cooking')}${tm('shop', 'Shopping')}${tm('log', 'Logging')}</div></section><div class="card list" style="padding:4px 14px">${ev.map(e => `<div class="item"><span class="tile">${e.icon}</span><span class="grow"><b>${esc(e.title)}</b><span class="small">${e.daily ? 'Every day' : near(e.d)}, ${e.time}</span></span><a class="pill" href="${esc(gcal(e))}" target="_blank" rel="noopener">Add</a></div>`).join('')}</div>${ev.length === 1 ? '<p class="mute">Make a meal plan to get cooking and shopping reminders too.</p>' : ''}<button class="btn alt wide" data-a="calFile">Save all as a calendar file</button><p class="small">The file works with calendar apps that can import .ics files, or on a computer at calendar.google.com. If you remake your plan, delete the old reminders yourself.</p>`; },
    after() { this.el.querySelectorAll('[data-t]').forEach(i => i.onchange = async () => { if (!i.value) return; await savePrefs({cal:{...calTimes(), [i.dataset.t]:i.value}}); redraw(); }); }};
}

// ----- Weight -----
const weights = () => Object.values(S.days).filter(d => d.weight).sort((a, b) => a.id < b.id ? -1 : 1);
function weightCard() {
  const all = weights(), w = all.slice(-30), last = all.at(-1); let g = '';
  if (w.length > 1) {
    const W = 340, H = 130, L = 34, v = w.map(x => x.weight), mid = (Math.max(...v) + Math.min(...v))/2, half = Math.max(2.5, (Math.max(...v) - Math.min(...v))/2 + 1), lo = mid-half, hi = mid+half, t0 = +dparse(w[0].id), t1 = +dparse(w.at(-1).id), X = d => L + 6 + (W-L-14)*(+dparse(d)-t0)/Math.max(1, t1-t0), Y = k => 8 + (H-30)*(1-(k-lo)/(hi-lo)), tick = [Math.ceil(lo), Math.round(mid), Math.floor(hi)].filter((x, i, a) => a.indexOf(x) === i), f = d => dparse(d).toLocaleDateString('en-ZA', {day:'numeric', month:'short'});
    g = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Weight from ${v[0]} to ${v.at(-1)} kg">${tick.map(k => `<line class="g" x1="${L}" x2="${W}" y1="${Y(k)}" y2="${Y(k)}"/><text x="${L-6}" y="${Y(k)+4}" text-anchor="end">${k}</text>`).join('')}<polyline points="${w.map(x => `${X(x.id)},${Y(x.weight)}`).join(' ')}" fill="none" stroke="var(--water)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${w.map(x => `<circle cx="${X(x.id)}" cy="${Y(x.weight)}" r="3.5" fill="var(--water)" stroke="var(--card)" stroke-width="1.5"/>`).join('')}<text x="${L+6}" y="${H-4}">${f(w[0].id)}</text><text x="${W-4}" y="${H-4}" text-anchor="end">${f(w.at(-1).id)}</text></svg>`;
  }
  return `<section class="card stack"><div class="row sp"><h2>Weight</h2>${last ? `<span><b>${last.weight.toLocaleString('en-ZA').replace(',', '.')} kg</b> <span class="small">${last.id === dkey(new Date()) ? 'today' : dparse(last.id).toLocaleDateString('en-ZA', {day:'numeric', month:'short'})}</span></span>` : ''}</div>${g}<div class="row"><div class="uin grow"><input type="text" inputmode="decimal" id="w-new" placeholder="Today's weight" aria-label="Today's weight"><span>kg</span></div><button class="btn" data-a="saveWeight">Save</button></div><p class="small">Weight moves up and down from day to day, so once a week is enough. Your calorie target follows the latest number.</p></section>`;
}

// ----- Repeat a day -----
const copyEntry = (e, date, i) => { const {plan, ...x} = e; return {...x, id:uid() + i, date, t:Date.now() + i}; };
function repeatCard(es) {
  if (es.length) return ''; const y = entries(dadd(day, -1)), n = S.kv.normal?.v || [], k = l => Math.round(l.reduce((a, e) => a + (e.n.kcal || 0), 0)).toLocaleString('en-ZA'); if (!y.length && !n.length) return '';
  return `<section class="card stack"><h2>Same as usual?</h2>${n.length ? `<button class="btn wide" data-a="repeatDay" data-v="normal">Log my normal day, ${k(n)} kcal</button>` : ''}${y.length ? `<button class="btn alt wide" data-a="repeatDay" data-v="yesterday">Copy the day before, ${k(y)} kcal</button>` : ''}</section>`;
}
Object.assign(PLAN_ACTIONS, {
  prefsOpen: () => push(prefsLayer()), calOpen: () => push(calLayer()),
  pfPack: async d => { const l = prefs().packDays || [], v = +d.v; await savePrefs({packDays:l.includes(v) ? l.filter(x => x !== v) : [...l, v].sort()}); redraw(); },
  pfRep: async d => { await savePrefs({lunchRep:+d.v}); redraw(); }, pfSes: async d => { await savePrefs({sessions:+d.v}); redraw(); }, pfFast: async () => { await savePrefs({fastB:!prefs().fastB}); redraw(); },
  pfTreat: async d => { await savePrefs({treats:d.v === '' ? null : +d.v}); redraw(); }, pfSpice: async d => { await savePrefs({spice:prefs().spice === d.v ? null : d.v}); redraw(); }, pfSab: async () => { await savePrefs({sabbath:!prefs().sabbath}); redraw(); },
  calFile: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icsText(calEvents())], {type:'text/calendar'})); a.download = 'davids-counter-reminders.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Calendar file saved to Downloads'); },
  saveWeight: async () => { const v = num($('#w-new').value); if (!v || v < 30 || v > 300) return toast('Enter your weight in kilograms, like 72.5.'); const t = dkey(new Date()); await put('days', {...(S.days[t] || {}), id:t, weight:v}); await put('kv', {...profile(), weight:v}); render(); toast('Weight saved'); },
  repeatDay: async d => { const l = (d.v === 'normal' ? S.kv.normal.v : entries(dadd(day, -1))).map((e, i) => copyEntry(e, day, i)); await tx(['log'], t => l.forEach(e => t.objectStore('log').put(e))); l.forEach(e => S.log[e.id] = e); render(); scrollTo(0, 0); toast(`Added ${l.length} item${l.length === 1 ? '' : 's'}`, 'Undo', async () => { for (const e of l) await del('log', e.id); render(); }); },
  setNormal: async () => { await put('kv', {id:'normal', v:entries(day).map(({plan, ...e}) => e)}); render(); toast('Saved as your normal day'); }
});
async function loadSettings(o) { const s = o.settings; if (s.kitchen) await savePrefs(s.kitchen); if (s.plan) await put('kv', {id:'planopt', v:{...popt(), ...s.plan}, second:null}); nutCache.clear(); render(); toast('Your preferences are loaded'); }

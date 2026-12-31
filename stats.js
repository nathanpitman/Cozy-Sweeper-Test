// Counting the work: one shift at a time (S.shift, kept in the street's save), and a running total over every street, kept on its own like the kit in kit.js.
// Kilos aren't here: the running total of leaves is the one weighed at the van, in kit.js
import { places, STATS } from './places.js';
import { kit, kilos, PER_KG } from './kit.js';
import { STICKERS } from './stickers.js';
import { away, swipe } from './swipe.js';
const SUMS = ['secs', 'metres', 'loads', 'litter', 'waves', 'finds', 'shifts', 'clean'], none = () => Object.fromEntries(SUMS.map(k => [k, 0]));
const num = v => typeof v === 'number' && isFinite(v) && v > 0 ? v : 0, tidy = o => ({ ...Object.fromEntries([...SUMS, 'best', 'since'].map(k => [k, num(o[k])])), early: !!o.early, st: Array.isArray(o.st) ? o.st : [] });
const read = () => { try { const o = JSON.parse(localStorage.getItem(STATS)); return o && typeof o === 'object' ? tidy(o) : null; } catch { return null; } };
// what the saved streets remember from before anyone was counting. Time, distance and shifts were never written down, so `early` says so on the page
const before = () => { const t = tidy({ since: Date.now() }); for (const p of Object.values(places)) try { const o = JSON.parse(localStorage.getItem(p.key)); if (!o || !o.sw) continue; t.early = true; t.loads += num(o.loads); t.waves += num(o.waves); t.litter += (o.lit || []).length; t.finds += (o.finds || []).length; if (o.fin || o.pct >= 90) t.clean++; t.st = [...new Set([...t.st, ...(o.st || [])])]; } catch {} return t; };
const write = () => { try { localStorage.setItem(STATS, JSON.stringify(now)); } catch {} };
let now = read(), extra = none(), news = false; if (!now) { now = before(); write(); }
export const newShift = (from = 0, clean = 0) => ({ ...none(), leaves: 0, stickers: 0, from, clean, over: 0, counted: 0 });   // from: how much of the street was swept already
export const stats = {
  get all() { const a = { ...now }; for (const k of SUMS) a[k] += extra[k]; return a; },
  add: (k, n = 1) => { extra[k] += n; news = true; },
  best: n => { if (n > now.best) { now.best = n; news = true; } }, sticker: id => { if (!now.st.includes(id)) { now.st.push(id); news = true; } },
  // written along with the street and the kilos. Read again first, in case another tab has added some
  keep: () => { if (!news) return; const o = read() || now; for (const k of SUMS) o[k] += extra[k]; o.best = Math.max(o.best, now.best); o.st = [...new Set([...o.st, ...now.st])]; now = o; extra = none(); news = false; write(); },
};

const many = n => Math.round(n).toLocaleString('en-GB'), s = (n, one, more) => n === 1 ? one : more;
export const kg = n => n > 0 && n < PER_KG ? 'Under 1 kg' : `${kilos(n)} kg`;
export const time = t => { const m = t ? Math.max(1, Math.round(t / 60)) : 0; return m < 60 ? `${m} min` : `${many(Math.floor(m / 60))} hr${m % 60 ? ` ${m % 60} min` : ''}`; };
export const far = m => { const y = m * 1.09361, mi = m / 1609.344; return mi < .1 ? `${many(y)} ${s(Math.round(y), 'yard', 'yards')}` : mi < 100 ? `${mi.toFixed(1)} miles` : `${many(mi)} miles`; };
const grid = rows => rows.map(([a, b]) => { const d = document.createElement('div'), x = document.createElement('dd'), y = document.createElement('dt'); x.textContent = a; y.textContent = b; d.append(y, x); return d; });

// the end of a shift, once the camera has pulled out
export function shiftReport({ name, shift, now: p, together }) {
  const $ = id => document.getElementById(id), was = Math.min(p, Math.round(shift.from * 100)), found = [shift.finds && `${shift.finds} lost ${s(shift.finds, 'thing', 'things')} found`, shift.stickers && `${shift.stickers} new ${s(shift.stickers, 'sticker', 'stickers')}`].filter(Boolean);
  $('endPct').textContent = `${name}: ${p}% swept${was && was < p ? `, up from ${was}%` : ''}`; $('endWas').style.width = was + '%'; $('endNow').style.width = p - was + '%';
  $('endStats').replaceChildren(...grid([[kg(shift.leaves), together ? 'of leaves, together' : 'of leaves'], [time(shift.secs), 'out sweeping'], [far(shift.metres), 'driven'], [many(shift.loads), s(shift.loads, 'load tipped', 'loads tipped')], [many(shift.litter), s(shift.litter, 'bit of litter', 'bits of litter')], [many(shift.waves), s(shift.waves, 'friendly wave', 'friendly waves')]]));
  $('endFound').textContent = found.length ? found.join(' and ') + '.' : ''; $('endFound').hidden = !found.length;
}

// the running totals, on a clipboard from the title screen
export function statsBoard(tap) {
  const $ = id => document.getElementById(id), sheet = $('totals'), button = $('stats');
  const draw = () => {
    const a = stats.all; $('totalKg').textContent = kg(kit.leaves);
    $('totalList').replaceChildren(...grid([[time(a.secs), 'out sweeping'], [far(a.metres), 'driven'], [many(a.shifts), s(a.shifts, 'shift finished', 'shifts finished')], [many(a.clean), s(a.clean, 'street swept clean', 'streets swept clean')], [many(a.loads), s(a.loads, 'load tipped', 'loads tipped')], [kg(a.best), 'in your best shift'], [many(a.litter), s(a.litter, 'bit of litter', 'bits of litter')], [many(a.waves), s(a.waves, 'friendly wave', 'friendly waves')], [many(a.finds), s(a.finds, 'lost thing found', 'lost things found')], [`${STICKERS.filter(q => a.st.includes(q.id)).length} of ${STICKERS.length}`, 'stickers earned']]));
    $('totalNote').hidden = !a.early; $('totalNote').textContent = `Time, distance, shifts and your best shift have been counted since ${new Date(a.since).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}. The rest includes sweeping you’d already done.`;
  };
  const shut = () => away(sheet, () => button.focus({ preventScroll: true }));
  button.onclick = () => { tap(); draw(); sheet.hidden = false; $('totalNote').parentElement.scrollTop = 0; $('totalShut').focus({ preventScroll: true }); };
  $('totalShut').onclick = () => { tap(); shut(); }; sheet.onclick = e => { if (e.target === sheet) shut(); }; sheet.onkeydown = e => { if (e.key === 'Escape') shut(); }; swipe(sheet, shut, $('totalGrip'));
}

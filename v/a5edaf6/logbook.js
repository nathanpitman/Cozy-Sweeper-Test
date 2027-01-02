// The logbook behind the map button: a clipboard with a tab each for the street, what you've done there, the sweeper and the settings. "Keep sweeping" is under all four, and does the same as the X
import { STICKERS, picture } from './stickers.js';
import { badge } from './pictures.js';
import { away, swipe } from './swipe.js';
const $ = id => document.getElementById(id), el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const bar = (at, of) => { const i = el('i'); i.style.width = Math.min(100, at / of * 100) + '%'; return el('div', 'bar', i); };

// sides(): each round's name and how much of it is swept, 0 to 1. have[id]() and goal(sticker): how far along a sticker is. litter: how many bits there are
export function logbook({ S, finds, people, litter, sides, goal, have, drawMap, kit, tap }) {
  const sheet = $('menu'), tabs = [...sheet.querySelectorAll('[role=tab]')], page = t => $(t.getAttribute('aria-controls')); let picked = null;
  const street = () => { $('sides').replaceChildren(...sides().map(([n, f]) => el('div', 'side', el('span', '', n), bar(f, 1), el('span', '', Math.min(100, Math.floor(f * 100 + .001)) + '%')))); drawMap(); };
  const tally = () => $('tally').replaceChildren(...[[S.loads, S.loads === 1 ? 'load tipped' : 'loads tipped'], [`${S.lit.length} of ${litter}`, 'bits of litter'], [S.waves, S.waves === 1 ? 'friendly wave' : 'friendly waves']].map(([n, t]) => el('div', '', el('b', '', String(n)), el('span', '', t))));
  const got = s => S.st.includes(s.id), far = s => Math.min(goal(s), have[s.id]());
  const stickers = () => {
    $('stCount').textContent = `${S.st.length} of ${STICKERS.length}`;
    $('stickers').replaceChildren(...STICKERS.map(s => { const b = el('button', got(s) ? 'got' : '', picture(s)); b.setAttribute('aria-label', s.n + (got(s) ? ', earned' : '')); b.setAttribute('aria-pressed', s === picked); b.onclick = () => { tap(); picked = s; [...$('stickers').children].forEach(e => e.setAttribute('aria-pressed', e === b)); about(); say(b, s.n); }; return b; }));
  };
  const about = () => { const s = picked, n = goal(s); $('stSay').replaceChildren(el('b', '', s.n), `${s.how}.`, ...got(s) ? [el('span', '', 'Got it! It’s on the side of your sweeper too.')] : n > 1 ? [` ${far(s)} so far.`, bar(far(s), n)] : []); };
  // a little white bubble over whatever was tapped, with its name in. Tapping the same one again, or anywhere else, puts it away
  const pop = $('pop'); let over = null; const hush = () => { over = null; pop.hidden = true; };
  const say = (b, words) => {
    if (over === b) return hush(); over = b; pop.textContent = words; pop.hidden = false; const pg = pop.parentElement, p = pg.getBoundingClientRect(), r = b.getBoundingClientRect(), mid = r.left + r.width / 2 - p.left, w = pop.offsetWidth, x = Math.max(8, Math.min(pg.clientWidth - w - 8, mid - w / 2));
    pop.style.left = x + 'px'; pop.style.setProperty('--at', mid - x + 'px');
    const y = r.top - p.top + pg.scrollTop - pop.offsetHeight - 9; pop.style.top = y + 'px'; if (y < pg.scrollTop + 4) pg.scrollTop = y - 4;   // never cut off at the top of a scrolled page
  };
  sheet.addEventListener('click', e => { if (!e.target.closest('#stickers button, #finds button')) hush(); });
  // a found thing that belongs to a neighbour has their face beside it, ringed in green once they have it back. Nobody is named until their things turn up
  const lost = () => {
    const have = i => S.finds.includes(i), n = finds.filter((_, i) => have(i)).length, back = people.all.filter(people.done).length; $('lostCount').textContent = `${n} of ${finds.length} found${back ? `, ${back} given back` : ''}`;
    $('finds').replaceChildren(...finds.map((f, i) => {
      const o = people.all.find(o => o.find === i && (people.done(o) || people.waits(o))), d = o && people.done(o), b = el('button', d ? 'back' : '', have(i) || d ? badge(f.n) : el('i', 'pic no', '?'), ...o ? [o.pic.cloneNode()] : []);
      const words = d ? `${o.n}: ${o.did}` : o ? `${o.has}. Look for the face on the map.` : have(i) ? f.n : 'Still under the leaves'; b.setAttribute('aria-label', words); b.onclick = () => { tap(); say(b, words); }; return b;
    }));
  };
  const pick = (t, focus) => { for (const o of tabs) { o.setAttribute('aria-selected', o === t); o.tabIndex = o === t ? 0 : -1; page(o).hidden = o !== t; } page(t).scrollTop = 0; hush(); if (focus) t.focus({ preventScroll: true }); if (t === tabs[0]) street(); };
  tabs.forEach((t, i) => { t.onclick = () => { tap(); pick(t); }; t.onkeydown = e => { const d = { ArrowLeft: 3, ArrowRight: 1 }[e.code]; if (d) { e.preventDefault(); pick(tabs[(i + d) % 4], true); } }; });
  const shut = () => away(sheet);
  $('close').onclick = $('sweepOn').onclick = () => { tap(); shut(); }; sheet.onclick = e => { if (e.target === sheet) shut(); }; swipe(sheet, shut, $('menuGrip'));
  addEventListener('resize', () => { if (!sheet.hidden && !page(tabs[0]).hidden) drawMap(); });
  // it opens on the map, with the sticker you're nearest to earning picked out
  const open = () => { tap(); sheet.hidden = false; picked = STICKERS.filter(s => !got(s)).sort((a, b) => far(b) / goal(b) - far(a) / goal(a))[0] || STICKERS[0]; tally(); stickers(); about(); lost(); kit(); pick(tabs[0]); $('close').focus({ preventScroll: true }); };
  return { open, shut };
}

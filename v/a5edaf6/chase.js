// Something to work towards: the next upgrade for the sweeper (see kit.js), on the title screen, on the shift report and in the logbook, and all three on a clipboard
import { kit, kilos, UPGRADES, PER_KG } from './kit.js';
import { badge } from './pictures.js';
import { away, swipe } from './swipe.js';
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }, $ = id => document.getElementById(id);
// how much sweeping that is. A street comes to about 200 kg
const STREET = 200, WORDS = ['', 'one more street', 'two more streets', 'three more streets', 'four more streets', 'five more streets', 'six more streets', 'seven more streets', 'eight more streets'];
export const about = left => left < STREET * .4 ? 'Nearly there.' : `About ${WORDS[Math.min(8, Math.max(1, Math.round(left / STREET)))]}.`;
const toGo = u => Math.max(1, u.at / PER_KG - Math.round(kit.leaves / PER_KG)), bar = u => { const i = el('i'); i.style.width = Math.min(100, kit.leaves / u.at * 100) + '%'; return el('div', 'bar', i); };

const row = (u, i, all) => {
  const got = kit.has(u.id), next = u === kit.next, due = u === kit.due, t = el('div', '', el('b', '', u.n), el('span', '', u.gives));
  if (next) t.append(bar(u), due ? el('span', '', el('strong', '', 'Earned!'), ' It goes on at the van.') : el('span', '', el('strong', '', `${kilos(kit.leaves)} of ${kilos(u.at)} kg.`), ' ' + about(toGo(u))));
  else if (!got) t.append(el('span', '', el('strong', '', `At ${kilos(u.at)} kg`)));
  const r = el('div', 'up' + (got || next ? '' : ' later'), badge(u.id), t); if (got) r.append(el('em', '', 'Fitted')); return r;
};
export const allKit = () => [el('p', '', kit.next ? 'Every kilo you tip at the van counts, on every street.' : `All fitted, after ${kilos(kit.leaves)} kg of leaves.`), ...UPGRADES.map(row)];

// on the shift report: what's next and how far off it is. Nothing once everything is fitted
export function nextKit() {
  const u = kit.next, e = $('endKit'); e.hidden = !u; if (!u) return; const due = kit.due;
  e.replaceChildren(badge(u.id), el('div', '', el('small', '', due ? 'Earned for your sweeper' : 'Next for your sweeper'), el('b', '', u.n), el('span', 'what', u.gives), bar(u), due ? el('span', '', 'It goes on when you’re next at the van.') : el('span', '', el('strong', '', `${kilos(toGo(u) * PER_KG)} kg to go.`), el('i', 'about', ' ' + about(toGo(u))))));
}

// the slim bar on the title screen, and the clipboard it opens
// first(): a new player's first run, which has no bar until practice is done or skipped (Nathan's rule)
export function chase(tap, first) {
  const button = $('chase'), sheet = $('kitBoard'), list = $('kitList'), shut = () => away(sheet, () => button.focus({ preventScroll: true }));
  button.onclick = () => { tap(); list.replaceChildren(...allKit()); sheet.hidden = false; list.parentElement.scrollTop = 0; $('kitShut').focus({ preventScroll: true }); };
  $('kitShut').onclick = () => { tap(); shut(); }; sheet.onclick = e => { if (e.target === sheet) shut(); }; swipe(sheet, shut, $('kitGrip'));
  const draw = () => { const u = kit.next; button.hidden = !u || first(); if (button.hidden) return; const what = kit.due ? ' is ready to fit' : `, ${kilos(toGo(u) * PER_KG)} kg to go`; button.replaceChildren(badge(u.id), el('div', '', el('b', '', `${kit.due ? '' : 'Next: '}${kit.due ? u.n : u.n.toLowerCase()}`), what, bar(u))); };
  draw(); return draw;
}

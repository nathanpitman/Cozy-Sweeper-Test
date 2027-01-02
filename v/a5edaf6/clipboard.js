// Picking a street: a card on the title screen shows the one you're on, and tapping it slides a clipboard up with all of them, grouped by town
import { taught } from './lessons.js';
import { places, place, depot, winter } from './places.js';
import { shapes } from './map.js';
import { away, swipe } from './swipe.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

// the street's own road shape, turned the way the menu map turns it
const pictures = {}, picture = p => {
  if (!pictures[p.id]) {
    const { x: [x0, x1], z: [z0, z1], turn = 0 } = p.map, size = Math.max(x1 - x0, z1 - z0), NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), w = document.createElementNS(NS, 'path');
    let d = ''; for (const rings of shapes[p.id].road) for (const r of rings) { for (let i = 0; i < r.length; i += 2) d += (i ? 'L' : 'M') + r[i].toFixed(1) + ' ' + r[i + 1].toFixed(1); d += 'z'; }
    s.setAttribute('viewBox', [-size / 2, -size / 2, size, size].join(' ')); s.setAttribute('aria-hidden', 'true'); w.setAttribute('d', d); w.setAttribute('fill-rule', 'evenodd'); w.setAttribute('stroke-width', size / 50); w.setAttribute('transform', `rotate(${turn * 90}) translate(${-(x0 + x1) / 2} ${-(z0 + z1) / 2})`); s.append(w); pictures[p.id] = s;
  }
  return pictures[p.id].cloneNode(true);
};
const says = (at, p) => !at ? 'Not started yet' : p.season ? at.words.replace('swept', 'cleared') : at.words;   // see drift.js. Once a street is finished it keeps its stamp, even as the leaves drift back

// first(): a new player's first run, when the depot is all there is to start (Nathan's rule), so the card on the title is only a label
export function clipboard({ swept, go, tap, first }) {
  const $ = id => document.getElementById(id), here = $('here'), sheet = $('board'), list = $('streets');
  const words = p => { const t = el('span', 'tx'); t.append(el('b', '', p.label || p.name), el('span', '', says(swept(p), p))); return t; };
  const row = p => {
    const b = el('button'), at = swept(p), t = words(p), bar = el('span', 'bar'), i = el('i'); i.style.width = (at ? at.pct : 0) + '%'; bar.append(i); t.append(bar); b.append(picture(p), t); if (p.season) b.className = p.season; if (at?.done) b.append(el('span', 'stamp', 'Done'));
    b.setAttribute('aria-pressed', p === place); b.onclick = () => { if (p === place) { tap(); shut(); } else { t.children[1].textContent = 'On the way…'; go(p.pick || p.id); } }; return b;
  };
  // drawn again whenever the title comes back, so the percentages are up to date
  const ROPES = 'Learn the ropes in a couple of minutes', ropes = () => { const t = el('span', 'tx'); t.append(el('b', '', depot.name), el('span', '', ROPES)); return t; };
  const all = Object.values(places).flatMap(p => p === places.quintilis ? [p, winter] : [p]);   // the snowy level comes straight after the street it is on
  const draw = () => {
    const only = first(); here.disabled = only; here.setAttribute(...only ? ['role', 'group'] : ['aria-haspopup', 'dialog']); here.removeAttribute(only ? 'aria-haspopup' : 'role');
    if (only) { here.replaceChildren(picture(depot), ropes()); here.setAttribute('aria-label', `${depot.name}, ${ROPES}`); return; }
    here.replaceChildren(picture(place), words(place), el('span', 'chg', 'Change')); here.setAttribute('aria-label', `${place.label || place.name}, ${says(swept(place), place)}. Change street`); here.classList.toggle('snow', !!place.season);
    list.replaceChildren(...[...new Set(all.map(p => p.town))].flatMap(town => [el('h3', '', town), ...all.filter(p => p.town === town).map(row)]));
  };
  // the depot always comes first (Nathan's rule), in a row of its own: practice until it's done, and then just the yard to drive about in. It doesn't say what is there to be found
  const practice = () => { const b = el('button'), t = ropes(), over = taught(); b.append(picture(depot), t); if (over) { t.children[1].textContent = 'Pop in for a drive round'; b.append(el('span', 'stamp', 'Done')); } b.onclick = () => { t.children[1].textContent = 'On the way…'; go(depot.id); }; $('yard').replaceChildren(el('h3', '', over ? 'The yard' : 'Practice'), b); };
  const open = () => { draw(); practice(); sheet.hidden = false; list.parentElement.scrollTop = 0; $('boardShut').focus({ preventScroll: true }); };
  const shut = () => away(sheet, () => here.focus({ preventScroll: true }));
  here.onclick = () => { tap(); open(); }; $('boardShut').onclick = () => { tap(); shut(); }; sheet.onclick = e => { if (e.target === sheet) shut(); };
  swipe(sheet, shut, $('grip'));
  return { draw, open, shut };
}

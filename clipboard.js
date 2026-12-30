// Picking a street: a card on the title screen shows the one you're on, and tapping it slides a clipboard up with all of them, grouped by town
import { places, place } from './places.js';
import { shapes } from './map.js';
import { swipe } from './swipe.js';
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
const DONE = 90, says = at => at === undefined ? 'Not started yet' : `${at}% swept`;   // the game calls a street finished once nine tenths of each side is clear

export function clipboard({ swept, go, tap, calm }) {
  const $ = id => document.getElementById(id), here = $('here'), sheet = $('board'), board = sheet.firstElementChild, list = $('streets'); let leaving = 0;
  const words = p => { const t = el('span', 'tx'); t.append(el('b', '', p.name), el('span', '', says(swept(p)))); return t; };
  const row = p => {
    const b = el('button'), at = swept(p), t = words(p), bar = el('span', 'bar'), i = el('i'); i.style.width = (at || 0) + '%'; bar.append(i); t.append(bar); b.append(picture(p), t); if (at >= DONE) b.append(el('span', 'stamp', 'Done'));
    b.setAttribute('aria-pressed', p === place); b.onclick = () => { if (p === place) { tap(); shut(); } else { t.children[1].textContent = 'On the way…'; go(p.id); } }; return b;
  };
  // drawn again whenever the title comes back, so the percentages are up to date
  const draw = () => {
    here.replaceChildren(picture(place), words(place), el('span', 'chg', 'Change')); here.setAttribute('aria-label', `${place.name}, ${says(swept(place))}. Change street`);
    list.replaceChildren(...[...new Set(Object.values(places).map(p => p.town))].flatMap(town => [el('h3', '', town), ...Object.values(places).filter(p => p.town === town).map(row)]));
  };
  const open = () => { draw(); clearTimeout(leaving); leaving = 0; board.style.transform = ''; sheet.classList.remove('going'); sheet.hidden = false; list.parentElement.scrollTop = 0; $('boardShut').focus({ preventScroll: true }); };
  const shut = () => { if (sheet.hidden || leaving) return; sheet.classList.add('going'); board.style.transform = 'translateY(105%)'; leaving = setTimeout(() => { leaving = 0; sheet.hidden = true; sheet.classList.remove('going'); board.style.transform = ''; here.focus({ preventScroll: true }); }, calm ? 0 : 260); };
  here.onclick = () => { tap(); open(); }; $('boardShut').onclick = () => { tap(); shut(); }; sheet.onclick = e => { if (e.target === sheet) shut(); }; sheet.onkeydown = e => { if (e.key === 'Escape') shut(); };
  swipe(sheet, shut, $('grip'));
  return { draw, open, shut };
}

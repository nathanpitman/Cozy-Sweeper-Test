// for screens the size of an iPad: a round map that turns with the sweeper, and the stickers still to earn. Phones keep their clear view.
// The street is painted once on a canvas of its own and only patched where leaves have gone, so each turn of the map is one picture drawn at an angle
import * as M from './map.js';
import { streams } from './water.js';
import { STICKERS, picture } from './stickers.js';
import { TEAM } from './machines.js';
const PX = 4, REACH = 40, LOW = .62, TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));   // dots to the metre, metres from the sweeper to the top of the map, how far down the map the sweeper sits
export const roomy = matchMedia('(min-width:700px) and (min-height:600px)');

export function minimap({ L, N, S, P, swept, team, vanP, calm }) {
  const face = document.getElementById('mini').firstElementChild, g = face.getContext('2d', { alpha: false });
  let bare = null, street = null, s = null, was = null, wx = null, wz = null, a = null, t = 0, scanT = 0, last = '';
  const shape = (o, c = s) => { o.forEach(([x, z], i) => i ? c.lineTo(x, z) : c.moveTo(x, z)); c.closePath(); };
  const way = (w, col, wide, dash = []) => { s.strokeStyle = col; s.lineWidth = wide; s.setLineDash(dash); s.beginPath(); w.pts.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); s.stroke(); };
  const ground = () => {
    s.fillStyle = '#e9dfc3'; s.fillRect(M.X0, M.Z0, M.SX, M.SZ); s.lineCap = s.lineJoin = 'round';
    s.fillStyle = '#c3b27a'; for (const p of M.woods) { s.beginPath(); shape(p); s.fill(); }
    streams.forEach(w => way(w, '#8fbccb', 1.4)); s.fillStyle = '#8fbccb'; for (const p of M.ponds) { s.beginPath(); shape(p); s.fill(); } M.outer.forEach(w => way(w, '#d2c8b0', w.hw * 2)); M.tracks.forEach(w => way(w, '#8d7448', .8, [1.6, 1.9])); M.paths.forEach(w => way(w, '#fffdf6', w.hw * 2));
    s.fillStyle = '#fffdf6'; s.beginPath(); M.road.l.forEach(o => shape(o)); s.fill('evenodd'); s.fillStyle = '#5b8f4c'; s.beginPath(); shape(M.playArea); s.fill();
  };
  const sheet = () => { const c = document.createElement('canvas'); c.width = M.SX * PX; c.height = M.SZ * PX; const q = c.getContext('2d'); q.setTransform(PX, 0, 0, PX, -M.X0 * PX, -M.Z0 * PX); return [c, q]; };
  const paint = (x0, z0, x1, z1) => {   // whole metres, so the patch lines up with the dots underneath
    x0 = Math.max(x0, M.X0); z0 = Math.max(z0, M.Z0); x1 = Math.min(x1, M.X0 + M.SX); z1 = Math.min(z1, M.Z0 + M.SZ); const w = x1 - x0, h = z1 - z0; if (w <= 0 || h <= 0) return;
    s.save(); s.beginPath(); s.rect(x0, z0, w, h); s.clip(); s.drawImage(bare, (x0 - M.X0) * PX, (z0 - M.Z0) * PX, w * PX, h * PX, x0, z0, w, h);
    s.fillStyle = 'rgba(217,98,31,.6)'; for (let i = 0; i < N; i++) if (L.tar[i] && !swept[i] && L.x[i] > x0 - 1 && L.x[i] < x1 + 1 && L.z[i] > z0 - 1 && L.z[i] < z1 + 1) s.fillRect(L.x[i] - .35, L.z[i] - .35, .7, .7);
    s.restore();
  };
  // which leaves have come or gone since the last look, and the smallest patch that covers them
  const scan = () => {
    if (!street) { [bare, s] = sheet(); ground(); [street, s] = sheet(); was = new Uint8Array(N); wx = new Float64Array(N); wz = new Float64Array(N); for (let i = 0; i < N; i++) { was[i] = swept[i]; wx[i] = L.x[i]; wz[i] = L.z[i]; } paint(M.X0, M.Z0, M.X0 + M.SX, M.Z0 + M.SZ); return true; }
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const grow = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    for (let i = 0; i < N; i++) if (L.tar[i] && (swept[i] !== was[i] || L.x[i] !== wx[i] || L.z[i] !== wz[i])) { grow(wx[i], wz[i]); grow(L.x[i], L.z[i]); was[i] = swept[i]; wx[i] = L.x[i]; wz[i] = L.z[i]; }
    if (x1 < x0) return false; paint(Math.floor(x0 - 1), Math.floor(z0 - 1), Math.ceil(x1 + 1), Math.ceil(z1 + 1)); return true;
  };
  const pin = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); };
  const draw = dt => {
    if (S.mode !== 'play' || !roomy.matches) { a = null; return; }
    // the way the sweeper faces is up. With less motion asked for, the map holds still, the same way up as the street, and the arrow turns instead
    const to = calm ? M.VIEW : wrap(P.a - Math.PI); a = a === null ? to : wrap(a + wrap(to - a) * Math.min(1, dt * 4));
    if ((t += dt) < 1 / 32) return; t = 0; if (fresh()) last = '';
    const Q = team().on && team().Q.size > .5 ? team().Q : null, key = [P.x, P.z, P.a * 20, a * 60, Q ? Q.x : 0, Q ? Q.z : 0].map(v => Math.round(v * 8)).join(); if (key === last) return; last = key;
    const d = Math.min(2, devicePixelRatio || 1), w = face.clientWidth, px = Math.round(w * d); if (!w) return; if (face.width !== px) face.width = face.height = px;
    const cx = w / 2, cy = w * (calm ? .5 : LOW), k = cy / REACH, c = Math.cos(a), n = Math.sin(a);
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#e9dfc3'; g.fillRect(0, 0, w, w);
    g.save(); g.translate(cx, cy); g.rotate(a); g.scale(k, k); g.translate(-P.x, -P.z); g.drawImage(street, M.X0, M.Z0, M.SX, M.SZ); g.restore();
    const at = (x, z) => { const u = (x - P.x) * k, v = (z - P.z) * k; return [cx + u * c - v * n, cy + u * n + v * c]; }, rim = w / 2 - 15;
    const mark = (o, col, label) => { let [x, y] = at(o.x, o.z); const u = x - w / 2, v = y - w / 2, l = Math.hypot(u, v), off = l > rim; if (off) { x = w / 2 + u / l * rim; y = w / 2 + v / l * rim; } pin(x, y, 8, col); if (label) { g.font = '800 11px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(label, x, y + .8); } };
    { const x = w / 2 + n * rim, y = w / 2 - c * rim; g.font = '800 14px Overpass, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 4; g.strokeStyle = '#fbf8ee'; g.strokeText('N', x, y); g.fillStyle = '#6b5a3c'; g.fillText('N', x, y); }
    mark(vanP, '#3f7f33', 'V'); if (Q) mark(Q, TEAM[team().slot === 'A' ? 'B' : 'A'], 'F');
    g.save(); g.translate(cx, cy); g.rotate(Math.PI - P.a + a); g.beginPath(); g.moveTo(0, -12); g.lineTo(9, 9); g.lineTo(0, 4.5); g.lineTo(-9, 9); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#231f1a'; g.fill(); g.restore();
  };
  const fresh = () => { scanT -= 1; if (street && scanT > 0) return false; scanT = 12; return scan(); };
  if (roomy.matches) setTimeout(scan, 600);   // painted while the title is up, so the shift doesn't start with a stutter
  return { draw, get angle() { return a; }, get street() { return street; } };
}

// the stickers nearest to being earned. They only change places when one is earned or a load is tipped, so the list doesn't shuffle while you read it
export function goals({ S, have, goal }) {
  const list = document.getElementById('goalList'), left = document.getElementById('goalLeft'); let key = '', rows = [], t = 0;
  const el = (tag, txt = '') => { const e = document.createElement(tag); e.textContent = txt; return e; };
  return dt => {
    if (S.mode !== 'play' || !roomy.matches) { t = 0; return; } if ((t -= dt) > 0) return; t = .5;
    const k = [S.st.join(), S.loads].join('|');
    if (k !== key) {
      key = k; const part = s => Math.min(1, have[s.id]() / (goal(s) || 1)), todo = STICKERS.filter(s => !S.st.includes(s.id)), near = todo.map(s => [part(s), s]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(q => q[1]);
      rows = near.map(s => { const li = el('li'), how = el('span', s.how), bar = el('div'), fill = el('i'), num = el('em'); bar.className = 'bar'; bar.append(fill); li.append(picture(s, 84), how); if (goal(s) > 1) li.append(bar, num); return { s, li, fill, num }; });
      list.replaceChildren(...rows.map(r => r.li)); left.textContent = todo.length ? `${todo.length} to go` : `All ${STICKERS.length} earned`;
    }
    for (const r of rows) { const m = goal(r.s), n = Math.min(m, have[r.s.id]()), txt = `${n}/${m}`; if (r.num.textContent !== txt) { r.num.textContent = txt; r.fill.style.width = n / m * 100 + '%'; } }
  };
}

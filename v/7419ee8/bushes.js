// A bush never grows through anything solid: walls, fences, gates, cars, houses, sheds, posts, benches. Bush through bush is fine.
// Everything solid leaves a footprint here as it is built (see Batch in gfx.js), then every bush is tried against them just before it is drawn. One that touches is moved a little, or made smaller, or as a last resort left out.
import * as T from './lib/three.js';
import { rise } from './ground.js';
import { place } from './places.js';
const CELL = 2, LOW = .1, SLOPE = place.village ? .2 : .12, ROOM = 1.04, v = new T.Vector3(), key = (i, j) => i * 100003 + j;   // LOW: kerbs, slabs and rails lying on the ground don't count. SLOPE and ROOM: a little to spare, for ground that isn't level. A village on a hill needs more
export class Rigid {
  constructor() { this.cells = new Map(); this.n = 0; }
  // one shape, as it goes into a batch: the box round it, turned the way it is turned. y is above the ground, or above `flat`
  add(geo, mat, flat = null, house = false) {
    geo.boundingBox || geo.computeBoundingBox(); const b = geo.boundingBox, e = mat.elements, c = v.addVectors(b.min, b.max).multiplyScalar(.5).applyMatrix4(mat), x = c.x, z = c.z, h = [(b.max.x - b.min.x) / 2, (b.max.y - b.min.y) / 2, (b.max.z - b.min.z) / 2];
    const up = Math.abs(e[1]) * h[0] + Math.abs(e[5]) * h[1] + Math.abs(e[9]) * h[2], base = c.y + (flat === null ? 0 : flat - rise(x, z)), y0 = base - up, y1 = base + up; if (y1 < LOW || y0 > 3.2) return;
    const len = k => Math.hypot(e[k * 4], e[k * 4 + 2]) * h[k], k = [0, 1, 2].reduce((p, q) => len(q) > len(p) ? q : p), l = Math.hypot(e[k * 4], e[k * 4 + 2]); if (!l) return; const dx = e[k * 4] / l, dz = e[k * 4 + 2] / l;   // along its longest side, seen from above
    let L = 0, W = 0; for (let i = 0; i < 3; i++) { L += Math.abs(e[i * 4] * dx + e[i * 4 + 2] * dz) * h[i]; W += Math.abs(e[i * 4] * dz - e[i * 4 + 2] * dx) * h[i]; }
    if (L > 3 && W > 1.2 && geo.attributes.position.count > 36) return this.outline(geo, mat, flat, house);
    this.put({ x, z, dx, dz, L, W, y0, y1, house });
  }
  put(o) { const { x, z, dx, dz, L, W } = o; this.n++; const X = Math.abs(dx) * L + Math.abs(dz) * W, Z = Math.abs(dz) * L + Math.abs(dx) * W;
    for (let i = Math.floor((x - X) / CELL); i <= Math.floor((x + X) / CELL); i++) for (let j = Math.floor((z - Z) / CELL); j <= Math.floor((z + Z) / CELL); j++) { const q = key(i, j); this.cells.has(q) ? this.cells.get(q).push(o) : this.cells.set(q, [o]); }
  }
  // a big building of any shape: a thin piece along each of its upright sides, since the box round it would take in the ground beside it
  outline(geo, mat, flat, house) {
    const P = geo.attributes.position, I = geo.index, at = i => { const p = v.fromBufferAttribute(P, I ? I.array[i] : i).applyMatrix4(mat); return [p.x, p.y + (flat === null ? 0 : flat - rise(p.x, p.z)), p.z]; };
    for (let i = 0, n = I ? I.count : P.count; i < n; i += 3) { const t = [at(i), at(i + 1), at(i + 2)], ys = t.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys); if (y1 - y0 < .2 || y0 > 3.2) continue; let a = t[0], b = t[1], l = 0; for (let k = 0; k < 3; k++) { const p = t[k], q = t[(k + 1) % 3], d = Math.hypot(p[0] - q[0], p[2] - q[2]); if (d > l) { l = d; a = p; b = q; } }
      if (l > .02) this.put({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, dx: (b[0] - a[0]) / l, dz: (b[2] - a[2]) / l, L: l / 2, W: .04, y0, y1, house }); }
  }
  // does a bush here, R wide and H high each way from its middle at height y, reach anything solid?
  touches(x, z, y, R, H, own) {
    for (let i = Math.floor((x - R) / CELL); i <= Math.floor((x + R) / CELL); i++) for (let j = Math.floor((z - R) / CELL); j <= Math.floor((z + R) / CELL); j++) for (const o of this.cells.get(key(i, j)) || []) {
      if (own && own(o)) continue; const dy = Math.max(0, o.y0 - SLOPE - y, y - o.y1 - SLOPE) / H; if (dy >= 1) continue; const a = x - o.x, b = z - o.z, p = Math.max(0, Math.abs(a * o.dx + b * o.dz) - o.L), q = Math.max(0, Math.abs(a * o.dz - b * o.dx) - o.W); if ((p * p + q * q) / (R * R) + dy * dy < 1) return o;
    } return null;
  }
  // where a bush can stand and how big it can be: [x, z, size], or null if there is no room. ok(x, z): ground it may move to
  fit(x, z, y, R, H, ok, own) {
    R *= ROOM; if (!this.touches(x, z, y, R, H, own)) return [x, z, 1];
    for (const k of [1, .85, .7, .55]) for (const d of [0, .12, .25, .4, .55, .75, 1]) for (let i = 0; i < (d ? 12 : 1); i++) { const a = i * Math.PI / 6, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (!this.touches(X, Z, y * k, R * k, H * k, own) && (!d || ok(X, Z, R * k))) return [X, Z, k]; }
    return null;
  }
}

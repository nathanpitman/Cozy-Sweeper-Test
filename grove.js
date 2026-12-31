import * as T from './lib/three.js';
// Trees and bushes, thousands of them in a handful of shapes. Each frame only the ones in view are sent to be drawn, one draw per shape,
// and separately only the ones whose shadow can fall in view are drawn into the shadow map.
const CELL = 16, m = new T.Matrix4(), v = new T.Vector3(), P = new Float32Array(24);
// the six sides of what a camera sees, as planes facing inwards
const sides = cam => { const e = m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements; let k = 0; for (let i = 0; i < 3; i++) for (let s = 1; s > -2; s -= 2) { const a = e[3] + s * e[i], b = e[7] + s * e[4 + i], c = e[11] + s * e[8 + i], d = e[15] + s * e[12 + i], l = Math.hypot(a, b, c); P[k++] = a / l; P[k++] = b / l; P[k++] = c / l; P[k++] = d / l; } };
// 0 out of sight, 1 partly in, 2 wholly in
const seen = (x, y, z, r) => { let all = 2; for (let k = 0; k < 24; k += 4) { const d = P[k] * x + P[k + 1] * y + P[k + 2] * z + P[k + 3]; if (d < -r) return 0; if (d < r) all = 1; } return all; };
class Kind {
  constructor(scene, geo, mat, list) {
    // sorted by square, so a whole square can be kept or passed over at once
    const n = list.length, key = ([a]) => Math.floor(a.elements[12] / CELL) * 1000 + Math.floor(a.elements[14] / CELL), squares = new Map(); for (const o of list) { const k = key(o); squares.has(k) || squares.set(k, []); squares.get(k).push(o); }
    this.mats = new Float32Array(n * 16); this.cols = new Float32Array(n * 3); this.balls = new Float32Array(n * 4); this.squares = []; geo.computeBoundingSphere(); const g = geo.boundingSphere; let i = 0;
    for (const l of squares.values()) { const from = i, box = new T.Box3(); for (const [a, c] of l) { a.toArray(this.mats, i * 16); c.toArray(this.cols, i * 3); v.copy(g.center).applyMatrix4(a); const r = g.radius * a.getMaxScaleOnAxis() + .3;   // .3 for swaying
      this.balls.set([v.x, v.y, v.z, r], i * 4); box.expandByPoint(v.clone().addScalar(r)); box.expandByPoint(v.clone().addScalar(-r)); i++; } const b = box.getBoundingSphere(new T.Sphere()); this.squares.push([b.center.x, b.center.y, b.center.z, b.radius, from, i]); }
    const make = shade => { const o = new T.InstancedMesh(geo, mat, n); o.frustumCulled = false; o.matrixAutoUpdate = false; o.castShadow = shade; o.receiveShadow = true; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.picked = new Int32Array(n); scene.add(o); return o; };
    this.plain = make(false); this.shade = make(true); this.plain.setColorAt(0, new T.Color()); this.plain.instanceColor.setUsage(T.DynamicDrawUsage); this.shade.instanceColor = this.plain.instanceColor; this.plain.count = this.shade.count = 0;
    const s = this.shade; let kept = 0; s.onBeforeRender = () => { kept = s.count; s.count = 0; }; s.onAfterRender = () => { s.count = kept; };   // the shadow one never shows in the picture itself
  }
  pick(o) {
    const { squares, balls: b } = this, was = o.picked, old = o.count; let n = 0, same = true; const take = i => { if (was[n] !== i || n >= old) { same = false; was[n] = i; } n++; };
    for (const [x, y, z, r, from, to] of squares) { const s = seen(x, y, z, r); if (!s) continue; for (let i = from; i < to; i++) if (s === 2 || seen(b[i * 4], b[i * 4 + 1], b[i * 4 + 2], b[i * 4 + 3])) take(i); }
    o.count = n; if (same) return; const put = (at, from, size) => { for (let i = 0; i < n; i++) { const a = was[i] * size; for (let c = 0; c < size; c++) at.array[i * size + c] = from[a + c]; } at.clearUpdateRanges(); at.addUpdateRange(0, n * size); at.needsUpdate = true; };
    put(o.instanceMatrix, this.mats, 16); if (o === this.plain) put(o.instanceColor, this.cols, 3);
  }
}
export class Grove {
  constructor(scene, kinds) { this.kinds = kinds.map(([geo, mat, list, small]) => Object.assign(new Kind(scene, geo, mat, list), { small })); }   // small: too small to see from high above, where the shift ends
  look(camera, sun) {
    const high = camera.position.y > 130; for (const k of this.kinds) if (k.small) k.plain.visible = k.shade.visible = !high;
    sides(camera); for (const k of this.kinds) k.pick(k.plain);
    sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); sides(sun.shadow.camera); for (const k of this.kinds) k.pick(k.shade);
  }
}

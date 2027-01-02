// The drivable area as a layer on the ground, for finding tight spots: green where the middle of the sweeper can be, amber where it can only ease on to the grass, red where something solid is in the way, and a purple post at every tight spot.
// What it shows comes from reach.js, which the level editor uses too. Switched on under Debug mode in Settings, or by adding ?area to the game's address
import * as T from './lib/three.js';
import { rise } from './ground.js';
const TILE = 5, N = 20, FAR = 24, TINT = { 1: [40, 190, 90, 120], 2: [255, 176, 32, 150], [-1]: [226, 40, 40, 150] };
export function area(scene, make, P) {
  const g = new T.Group(), tiles = new Map(), dot = new T.Mesh(new T.SphereGeometry(.14, 12, 8), new T.MeshBasicMaterial({ color: '#ffffff', depthTest: false })); dot.renderOrder = 9; g.add(dot); g.visible = false; let R = null, posts = null, things = -1;
  const tile = (i, j) => {
    const data = new Uint8Array(N * N * 4); let any = false; for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const t = TINT[R.at((i + (a + .5) / N) * TILE, (j + (b + .5) / N) * TILE)]; if (t) { data.set(t, (b * N + a) * 4); any = true; } } if (!any) return null;
    const map = new T.DataTexture(data, N, N); map.colorSpace = T.SRGBColorSpace; map.needsUpdate = true; const geo = new T.PlaneGeometry(TILE, TILE, 10, 10).rotateX(-Math.PI / 2), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let k = 0; k < p.count; k++) { const x = (i + .5) * TILE + p.getX(k), z = (j + .5) * TILE + p.getZ(k); uv.setXY(k, x / TILE - i, z / TILE - j); p.setXYZ(k, x, rise(x, z) + .12, z); }
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.renderOrder = 5; g.add(m); return m; };
  const wipe = () => { for (const m of tiles.values()) if (m) { g.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } tiles.clear(); if (posts) { g.remove(posts); posts.geometry.dispose(); posts.material.dispose(); } };
  const self = { spots: [], get on() { return g.visible; }, set on(v) { g.visible = v; if (v) { things = -1; scene.add(g); } else scene.remove(g); },
    // a few tiles a frame, nearest first, so that turning it on or driving along never stalls. n: how many solid things there are, as the layer is made again when a parked car leaves
    tick(n, most = 2) { if (!g.visible) return; if (n !== things) { wipe(); things = n; R = make(); self.spots = R.tight(); posts = new T.InstancedMesh(new T.CylinderGeometry(.09, .09, 2.4, 8).translate(0, 1.2, 0), new T.MeshBasicMaterial({ color: '#a020f0' }), Math.max(1, self.spots.length)); posts.count = self.spots.length; posts.frustumCulled = false; self.spots.forEach((s, i) => posts.setMatrixAt(i, new T.Matrix4().makeTranslation(s.x, rise(s.x, s.z), s.z))); g.add(posts); }
      dot.position.set(P.x, rise(P.x, P.z) + .2, P.z); const ci = Math.floor(P.x / TILE), cj = Math.floor(P.z / TILE), k = Math.ceil(FAR / TILE), todo = []; for (let i = ci - k; i <= ci + k; i++) for (let j = cj - k; j <= cj + k; j++) if (!tiles.has(i + ',' + j)) todo.push([Math.hypot(i - ci, j - cj), i, j]);
      todo.sort((a, b) => a[0] - b[0]); for (const [, i, j] of todo.slice(0, most)) tiles.set(i + ',' + j, tile(i, j)); for (const [id, m] of tiles) if (m) { const [i, j] = id.split(','); m.visible = Math.hypot(i - ci, j - cj) < k + 2; } } };
  return self;
}

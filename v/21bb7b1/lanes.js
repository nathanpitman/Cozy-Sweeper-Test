// A chime and a run of light along each road or path as the last of its leaves go.
// Nothing here is told about sweeping: twice a second it counts what lies on each one, so leaves that drift back, scatter or are swept by a friend are all seen to
import * as T from './lib/three.js'; import * as M from './map.js'; import { rise } from './ground.js';
export const DONE = .9, PATCH = .7, AGAIN = .8, SHORT = 12, BIT = 10;
// Finished means DONE of it is swept, as for a round, with no BIT metres of it less than PATCH swept, so a few strays don't matter but a stretch still to do does.
// It can chime again once it has dropped to AGAIN. Ways shorter than SHORT metres count as part of the one they join
export const lanes = ({ L, N, swept, scene, calm, onDone }) => {
  const list = [], bits = [], ways = new Map(), cells = new Int32Array(M.SX * M.SZ).fill(-1), main = w => M.tarmac(w) && w.len >= SHORT;
  const lane = w => { if (!ways.has(w)) { const p = w.at(w.len / 2), o = w.len < SHORT && M.near(p.x, p.z, main).w; if (o) ways.set(w, lane(o)); else { const l = { way: w, all: 0, left: 0, done: false, bits: Array.from({ length: Math.max(1, Math.round(w.len / BIT)) }, () => ({ all: 0, left: 0 })) }; l.bits.forEach(b => { b.lane = l; }); list.push(l); ways.set(w, l); } } return ways.get(w); };
  const find = (x, z) => { const { w } = M.near(x, z, M.tarmac); if (!w) return -2; const l = lane(w), n = l.bits.length; return bits.push(l.bits[Math.min(n - 1, Math.floor(l.way.nearS(x, z) / l.way.len * n))]) - 1; };
  const bit = (x, z) => { const a = Math.floor(x - M.X0), b = Math.floor(z - M.Z0); if (a < 0 || b < 0 || a >= M.SX || b >= M.SZ) return; const c = b * M.SX + a; if (cells[c] === -1) cells[c] = find(M.X0 + a + .5, M.Z0 + b + .5); return bits[cells[c]]; };
  const count = () => { for (const l of list) { l.all = l.left = 0; for (const b of l.bits) b.all = b.left = 0; } for (let i = 0; i < N; i++) if (L.tar[i]) { const b = bit(L.x[i], L.z[i]); if (!b) continue; b.all++; b.lane.all++; if (!swept[i]) { b.left++; b.lane.left++; } } };
  const part = l => l.all ? 1 - l.left / l.all : 0, over = l => part(l) >= DONE && l.bits.every(b => b.all < 20 || part(b) >= PATCH);
  let wait = 0, quiet = true, glows = [];
  const glow = (w, x, z) => {
    const n = Math.max(2, Math.ceil(w.len / 1.5)), from = w.nearS(x, z), pos = [], q = [], ix = []; for (let i = 0; i <= n; i++) { const s = w.len * i / n; for (const o of [-1, -.5, 0, .5, 1]) { const p = w.at(s, o * w.hw); pos.push(p.x, rise(p.x, p.z) + .13, p.z); q.push(o, Math.abs(s - from)); } if (i) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a - 5; ix.push(b, a, b + 1, b + 1, a, a + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('q', new T.Float32BufferAttribute(q, 2)); g.setIndex(ix);
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { t: { value: 0 }, all: { value: calm ? 1 : 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5,   // brick paving is pulled forward by 3
     
      vertexShader: 'attribute vec2 q;varying vec2 v;void main(){v=q;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float t,all;varying vec2 v;void main(){float d=t*26.-v.y,a=smoothstep(0.,2.5,d)*(1.-smoothstep(6.,36.,d));a=mix(a,smoothstep(0.,.4,t)*(1.-smoothstep(.6,2.,t))*.7,all);a*=1.-smoothstep(.7,1.,abs(v.x));gl_FragColor=vec4(vec3(1.,.6,.18)*a*.32,1.);}' }));
    m.renderOrder = 3; scene.add(m); glows.push({ m, t: 0, end: calm ? 2 : Math.max(from, w.len - from) / 26 + 1.5 }); };
  const tick = (dt, x, z) => {
    glows = glows.filter(g => { g.t += dt; g.m.material.uniforms.t.value = g.t; if (g.t < g.end) return true; scene.remove(g.m); g.m.geometry.dispose(); g.m.material.dispose(); return false; });
    if ((wait -= dt) > 0) return; wait = .5; count(); const fresh = [];
    for (const l of list) { if (!l.done && over(l)) { l.done = true; if (!quiet) fresh.push(l.way); } else if (l.done && part(l) < AGAIN) l.done = false; }
    quiet = false; if (fresh.length) { for (const w of fresh) glow(w, x, z); onDone(fresh); } };
  return { list, part, count, bitOf: i => bit(L.x[i], L.z[i]), tick, get lit() { return glows.length; }, hush() { quiet = true; wait = 0; } };   // hush: whatever is finished already says nothing
};

import * as T from './lib/three.js';
import { X0, Z0, SX, SZ } from './map.js';
import { rise, riseMap, RISE } from './ground.js';

// uniforms shared by every material
export const U = {
  uTime: { value: 0 }, uP: { value: new T.Vector3(0, -99, 0) }, uMap: { value: null }, uTrail: { value: null },
  uRise: { value: riseMap() }, uGlow: { value: 0 }, uFadeOn: { value: 1 }, uLamp: { value: 0 },
};
const NOISE = `
uniform float uTime,uFadeOn,uGlow; uniform vec3 uP; uniform sampler2D uMap,uTrail; varying vec3 vW;varying float vH;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec2 wuv(vec2 p){return (p-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/vec2(${SX.toFixed(1)},${SZ.toFixed(1)});}
float bay(vec2 p){ivec2 i=ivec2(mod(p,4.));int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i.x+i.y*4])+.5)/16.;}
vec3 leafy(vec3 c,vec2 p,float amt,float sc){            // painted leaf litter, one leaf per cell
  vec2 q=p*sc,i=floor(q),f=fract(q)-.5;vec2 r=h2(i);float a=r.x*6.28;f+=(r-.5)*.35;
  f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;float e=length(f*vec2(1.5,2.9));
  vec3 lc=mix(vec3(.62,.24,.06),vec3(.86,.52,.12),r.y);lc=mix(lc,vec3(.42,.2,.09),step(.75,fract(r.x*7.)));
  return mix(c,lc*(.75+.45*fract(r.y*9.)),step(e,.62)*step(fract(r.x*13.+r.y),amt));}
`;
const FADE = `
{vec3 d=vW-cameraPosition;if(d.y<-.01&&vH>.7&&uFadeOn>.0){vec3 g=cameraPosition+d*((cameraPosition.y-uP.y)/-d.y);
 float ds=distance(g.xz,uP.xz),rd=texture2D(uMap,wuv(g.xz)).b;
 float k=max(smoothstep(17.,7.,ds)*smoothstep(.25,.7,rd),smoothstep(5.,2.6,ds))*smoothstep(.7,1.6,vH)*uFadeOn;
 if(k*1.04>bay(gl_FragCoord.xy))discard;}}
`;
export function hook(mat, { fade, sway, ground } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying vec3 vW;varying float vH;' + (fade || sway ? RISE : ''))
      .replace('#include <project_vertex>', `
vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
wq=modelMatrix*wq;vW=wq.xyz;vH=${fade || sway ? 'wq.y-lie(wq.xz)' : '0.'};
${sway ? 'float sw=smoothstep(.8,6.,vH)*.16;vec2 wv=vec2(sin(uTime*.9+vW.x*.35+vW.z*.2),cos(uTime*.7+vW.z*.3))*sw+sin(uTime*2.7+vW.xz*2.1)*sw*.25;transformed.xz+=wv*.35;' : ''}
#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (fade ? FADE : '') + (ground || ''));
  };
  mat.customProgramCacheKey = () => [fade, sway, ground].join('|');
  return mat;
}
const L = (o, h) => hook(new T.MeshLambertMaterial(o), h);
export const mats = {
  solid: L({ vertexColors: true }, { fade: true }),
  toy: L({ vertexColors: true }),                                                     // things that never dissolve
  window: L({ vertexColors: true, emissive: 0xffffff }, { fade: true }),
  canopy: null, trunk: L({ vertexColors: true }, { fade: true, sway: true }),
  leaf: L({ side: T.DoubleSide }, {}),
  asphalt: L({}, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);
 float g=vn(p*22.)*.5+vn(p*57.)*.5,b=vn(p*.6);
 vec3 dirty=vec3(.235,.205,.185)*(.8+.32*g+.2*b);dirty=leafy(dirty,p,.2,4.6);dirty=leafy(dirty,p+3.7,.16,6.5);
 vec3 clean=vec3(.125,.134,.158)*(.8+.32*g+.2*b);
 diffuseColor.rgb=mix(dirty,clean,sw);}` }),
  tarpath: L({}, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);float g=vn(p*22.)*.5+vn(p*57.)*.5;
 vec3 dirty=leafy(vec3(.27,.235,.21)*(.82+.32*g),p,.24,5.);
 diffuseColor.rgb=mix(dirty,vec3(.17,.172,.19)*(.8+.35*g),sw);}` }),
  track: L({}, { ground: `
{vec2 p=vW.xz;float g=vn(p*9.)*.5+vn(p*31.)*.5;diffuseColor.rgb=leafy(leafy(vec3(.47,.35,.235)*(.72+.45*g),p,.34,4.),p+9.1,.3,5.5);}` }),
  paving: L({ vertexColors: true }, { ground: `
{vec2 p=vW.xz;diffuseColor.rgb*=.86+.2*vn(p*14.)+.1*vn(p*1.1);diffuseColor.rgb=leafy(diffuseColor.rgb,p,.045,4.5);}` }),
  puddle: L({ vertexColors: true, transparent: true }, { ground: `
{vec2 p=vW.xz;float k=vColor.r*1.25-.3-vColor.g-(vn(p*1.9)-.5)*.4;if(k<0.)discard;float w=vn(p*3.+vec2(uTime*.25,0.))+vn(p*6.-vec2(0.,uTime*.35))*.5;
 diffuseColor=vec4(mix(vec3(.1,.16,.23),vec3(.34,.46,.58),smoothstep(.45,1.2,w)),.55+.4*smoothstep(0.,.2,k));diffuseColor.rgb+=vec3(.7,.6,.45)*smoothstep(1.2,1.34,w);}` }),
  water: L({}, { ground: `
{vec2 p=vW.xz;float w=vn(p*2.+vec2(0.,uTime*.7))+vn(p*4.3-vec2(uTime*.3,-uTime*.9))*.5;
 diffuseColor.rgb=mix(vec3(.1,.17,.2),vec3(.36,.45,.46),smoothstep(.55,1.15,w));diffuseColor.rgb+=vec3(.9,.7,.45)*smoothstep(1.22,1.34,w);}` }),
  grass: L({}, { ground: `
{vec2 p=vW.xz;vec4 m=texture2D(uMap,wuv(p));float n=vn(p*.35),f=vn(p*7.)*.6+vn(p*19.)*.4;
 vec3 lawn=mix(vec3(.26,.34,.115),vec3(.36,.4,.14),n)*(.72+.5*f);
 float st=smoothstep(-.25,.25,sin((p.x*.55+p.y*.83)*2.4));lawn=mix(lawn,mix(vec3(.33,.43,.14),vec3(.42,.5,.19),st)*(.78+.38*f),m.g*.85);
 vec3 floor_=mix(vec3(.3,.18,.085),vec3(.42,.24,.09),n)*(.7+.5*f);
 vec3 c=mix(lawn,floor_,smoothstep(.35,.75,m.r+(f-.5)*.3));
 float a=clamp(m.r*.85+.05,0.,.85);c=leafy(c,p,a,3.2);c=leafy(c,p+5.3,a*.9,4.4);c=leafy(c,p+11.9,a*.8,5.9);diffuseColor.rgb=c;}` }),
};
mats.window.onBeforeCompile = (base => s => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=vColor.rgb*uGlow*1.9;'); })(mats.window.onBeforeCompile);
mats.window.customProgramCacheKey = () => 'window';

// ---- one leaf-cluster texture drives every canopy, hedge top and fern
function clusterTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 46; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 44, v = 150 + r() * 105 | 0;
    g.save(); g.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.rotate(r() * 6.28);
    g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, -10, 13, 0); g.quadraticCurveTo(0, 10, -13, 0); g.fill(); g.restore();
  }
  g.fillStyle = '#ccc'; g.fillRect(0, 0, 14, 14);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; return t;
}
mats.heap = hook(new T.MeshLambertMaterial({ map: clusterTexture(), alphaTest: .42, side: T.DoubleSide, vertexColors: true }), {});
mats.canopy = hook(new T.MeshLambertMaterial({ map: clusterTexture(), alphaTest: .42, side: T.DoubleSide, vertexColors: true }), { fade: true, sway: true });

export function canopyGeo(r, n = 78, flat = 1) {              // fluffy ball of leaf cards around a dark core
  const p = [], nn = [], u = [], c = [], q = new T.Quaternion(), zv = new T.Vector3(0, 0, 1), d = new T.Vector3(), v = new T.Vector3();
  const core = new T.IcosahedronGeometry(.74, 1), cp = core.attributes.position;
  for (let i = 0; i < cp.count; i++) { p.push(cp.getX(i), cp.getY(i) * flat, cp.getZ(i)); d.set(cp.getX(i), cp.getY(i), cp.getZ(i)).normalize(); nn.push(d.x, d.y, d.z); u.push(.04, .04); const k = .42 + .22 * d.y; c.push(k, k * .93, k * .9); }
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, h = Math.sqrt(1 - y * y), rad = .72 + r() * .26, s = .34 + r() * .2;
    d.set(Math.cos(a) * h, y, Math.sin(a) * h); q.setFromUnitVectors(zv, d);
    const roll = new T.Quaternion().setFromAxisAngle(zv, r() * 6.28), tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), (r() - .5) * 1.1);
    const Q = q.clone().multiply(tilt).multiply(roll), sh = (.74 + .3 * y) * (.86 + r() * .28);
    for (const [ux, uy] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      v.set(ux * s, uy * s, 0).applyQuaternion(Q).addScaledVector(d, rad); p.push(v.x, v.y * flat, v.z);
      nn.push(d.x, d.y * .8 + .3, d.z); u.push(.5 + ux * .48, .5 + uy * .48); c.push(sh, sh, sh);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nn, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
}

// ---- collects coloured shapes into a few big meshes
const flatG = g => g.index ? g.toNonIndexed() : g;
const taper = (tx, tz) => { const g = new T.BoxGeometry(1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tx); p.setZ(i, p.getZ(i) * tz); } const f = flatG(g); f.computeVertexNormals(); return f; };
const gable = () => { const g = new T.BufferGeometry(), a = [-.5, 0, .5], b = [.5, 0, .5], c = [.5, 0, -.5], d = [-.5, 0, -.5], e = [-.5, 1, 0], f = [.5, 1, 0];
  g.setAttribute('position', new T.Float32BufferAttribute([a, b, f, a, f, e, c, d, e, c, e, f, b, c, f, d, a, e, d, c, b, d, b, a].flat(), 3)); g.computeVertexNormals(); return g; };
export const G = {
  box: flatG(new T.BoxGeometry(1, 1, 1)), round: flatG(new RBG()), cyl: flatG(new T.CylinderGeometry(.5, .5, 1, 14)), pole: flatG(new T.CylinderGeometry(.5, .5, 1, 7)),
  cone: flatG(new T.ConeGeometry(.5, 1, 12)), ball: flatG(new T.SphereGeometry(.5, 14, 10)), cab: taper(.82, .62), tub: taper(1.12, 1.12), van: taper(.9, .72), gable: gable(),
};
function RBG() { return new T.RoundedBoxGeometry(1, 1, 1, 2, .14); }
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color(), _n = new T.Vector3();
export const TR = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) => new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
export class Batch {
  constructor(cell = 0, ao = false, hill = false) { this.cell = cell; this.ao = ao; this.hill = hill; this.flat = null;   // hill: stands on the ground, each corner following it, or all at one height when flat is set
    this.m = new Map(); }
  add(geo, mat, col, key) {
    const P = geo.attributes.position, N = geo.attributes.normal, e = mat.elements;
    key ??= this.cell ? Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell) : '0';
    let b = this.m.get(key); if (!b) this.m.set(key, b = { p: [], n: [], c: [] });
    _m.copy(mat).invert().transpose(); _c.set(col);
    for (let i = 0; i < P.count; i++) {
      _p.fromBufferAttribute(P, i).applyMatrix4(mat); _n.fromBufferAttribute(N, i).transformDirection(_m);
      b.p.push(_p.x, _p.y + (this.hill ? this.flat ?? rise(_p.x, _p.z) : 0), _p.z); b.n.push(_n.x, _n.y, _n.z);
      const k = this.ao ? .62 + .38 * Math.min(1, Math.max(0, _p.y / .9)) : 1; b.c.push(_c.r * k, _c.g * k, _c.b * k);
    }
  }
  meshes(mat, cast = true, recv = true) {
    return [...this.m.values()].map(b => { const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
      const o = new T.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = recv; return o; });
  }
  mesh(mat = mats.toy, cast, recv) { return this.meshes(mat, cast, recv)[0]; }
}
// flat strip along a way, with round ends
export function ribbon(w, hw, y, col, off = 0) {
  const p = [], pt = w.pts, N = pt.length, L = [], R = [];
  for (let i = 0; i < N; i++) { const a = pt[Math.max(0, i - 1)], b = pt[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
    L.push([pt[i][0] + nx * (off + hw), y, pt[i][1] + nz * (off + hw)]); R.push([pt[i][0] + nx * (off - hw), y, pt[i][1] + nz * (off - hw)]); }
  for (let i = 1; i < N; i++) p.push(...L[i - 1], ...R[i - 1], ...R[i], ...L[i - 1], ...R[i], ...L[i]);
  if (!off) for (const c of [pt[0], pt[N - 1]]) for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832, b = (k + 1) / 20 * 6.2832; p.push(c[0], y, c[1], c[0] + Math.sin(a) * hw, y, c[1] + Math.cos(a) * hw, c[0] + Math.sin(b) * hw, y, c[1] + Math.cos(b) * hw); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const c = new T.Color(col || '#fff'); g.setAttribute('color', new T.Float32BufferAttribute(p.map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); return g;
}

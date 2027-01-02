// How dirty the sweeper is. It gathers by distance driven, on every street and from one shift to the next, until it goes through the car wash at the depot (depot/wash.js). Nathan's rule: the brushes,
// the bodywork, the horn and the thumb stick all go by this one number, so they get dirty at the same pace
import { DIRT } from './places.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const FULL = 8000;   // as dirty as it gets, in metres as the shift report counts them: about two and a half of the smaller streets
const read = () => { try { const v = JSON.parse(localStorage.getItem(DIRT))?.metres; return typeof v === 'number' && v >= 0 ? Math.min(v, FULL) : 0; } catch { return 0; } };
const write = v => { try { localStorage.setItem(DIRT, JSON.stringify({ metres: Math.round(v) })); } catch {} };
let base = read(), extra = 0, washing = 1;
export const grime = {
  get level() { return clamp((base + extra) / FULL) * washing; },   // 0 clean, 1 filthy
  add: m => { extra += m; },
  // read again first, in case another tab has driven some or been washed
  keep: () => { if (!extra) return; base = Math.min(FULL, read() + extra); extra = 0; write(base); },
  // while it's in the car wash: how much is still on. Only a finished wash is written down
  rinse: left => { washing = left; }, clean: () => { base = extra = 0; washing = 1; write(0); },
  fill: () => { base = FULL; extra = 0; write(base); },   // debug mode
};

// ---------------------------------------------------------------- on the sweeper: grime over whatever colour is there, built up low down from the leaves and dust the brushes kick up (Nathan: grime, not mud), with a thin film of dust above.
// s.dirt is how much. Whatever is further forward than s.wipe is clean already, which is how it comes off in the car wash. at: where a part's own middle is on the machine. glass: the wipers keep two arcs of the windscreen clear
export const soiling = () => ({ dirt: { value: 0 }, wipe: { value: 99 } });
export function soil(mat, s, at = [0, 0, 0], { glass, wheel, most = 1 } = {}) {
  const m = mat.clone(), u = { uDirt: s.dirt, uWipe: s.wipe, uAt: { value: at }, uMost: { value: most } };
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, u);
    q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uAt;varying vec3 gP;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngP=position+uAt;');
    q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
uniform float uDirt,uWipe,uMost;varying vec3 gP;
float g1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float g3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(g1(i),g1(i+vec3(1,0,0)),f.x),mix(g1(i+vec3(0,1,0)),g1(i+vec3(1,1,0)),f.x),f.y),mix(mix(g1(i+vec3(0,0,1)),g1(i+vec3(1,0,1)),f.x),mix(g1(i+vec3(0,1,1)),g1(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{float D=pow(uDirt,.72)*uMost*${wheel ? '(1.-smoothstep(0.,1.,step(uWipe,0.)))' : '(1.-smoothstep(uWipe-.12,uWipe+.12,gP.z))'};if(D>.004){
 vec3 q=gP+vec3(7.,3.,9.);float y=${wheel ? '.3' : 'gP.y'},n=g3(q*2.6)*.65+g3(q*7.)*.35,run=g3(vec3(q.x*9.,q.y*.9,q.z*9.)),fine=g3(q*34.);
 // it builds up from the sills, higher as it gets dirtier and highest at the front, where the brushes kick it up. Old rain has drawn it down in faint runs
 float top=.35+D*(1.2+.35*smoothstep(.2,1.5,gP.z)),low=1.-smoothstep(.12,top,y+(n-.5)*.34+(run-.5)*.3),film=D*(.15+.2*n);
 float k=clamp(low*D*(.9+.3*run)*(.86+.22*fine)+film,0.,.9);${glass ? `
 vec2 a=vec2(-gP.x-.12,gP.y-1.1),b=vec2(-gP.x+.42,gP.y-1.1);float arc=gP.z>.8?max(smoothstep(.66,.6,length(a)),smoothstep(.66,.6,length(b))):0.;k*=1.-arc*.85;` : ''}
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.235,.175,.11),vec3(.11,.078,.047),low*D)*(.85+.3*n),k);${glass ? 'diffuseColor.a=max(diffuseColor.a,k);' : ''}}}`);
  };
  m.customProgramCacheKey = () => 'grime' + (glass ? 'g' : '') + (wheel ? 'w' : ''); return m;
}

// ---------------------------------------------------------------- on the controls: grime from use, drawn over the horn, the thumb stick and a laptop's keys. It gathers at the edges, most of all on the side the
// thumb comes from (Nathan: top right on the horn, top left on the stick), and the middle stays rubbed clean. Steering with the left thumb swaps the two over, and index.html turns the grime round with them
const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); }, ease = t => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), m = (a, b, t) => a + (b - a) * t; return m(m(hash(i, j), hash(i + 1, j), u), m(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
function smear(e, level, from, seed) {
  const w = e.parentElement.offsetWidth, h = e.parentElement.offsetHeight, k = 2; if (!w) return false; e.width = w * k; e.height = h * k; if (level < .01) return true;
  const c = e.getContext('2d'), img = c.createImageData(w * k, h * k), d = img.data, round = Math.abs(w - h) < 2 && w > 55, R = Math.min(w, h) / 2;
  for (let j = 0, o = 0; j < h * k; j++) for (let i = 0; i < w * k; i++, o += 4) {
    const x = i / k - w / 2, y = j / k - h / 2, l = Math.hypot(x, y) || 1;
    // 0 in the middle, 1 at the rim. side: 1 where the thumb comes from, 0 across from it
    const rim = Math.min(1, round ? l / R : 1 - Math.min(w / 2 - Math.abs(x), h / 2 - Math.abs(y)) / R), side = .5 + .5 * (x / (round ? l : w / 2) * from[0] + y / (round ? l : h / 2) * from[1]), lean = Math.min(1, Math.max(0, side));
    const n = noise(x * .16 + seed * 9, y * .16) * .6 + noise(x * .45, y * .45 + seed * 5) * .4, fine = noise(x * 1.9 + seed, y * 1.9);
    const thick = rim ** (4.6 - 3 * lean * level) * (.34 + .8 * lean ** 1.6) * (.62 + .62 * n) * (.86 + .24 * fine), crease = round && from[0] < 0 ? .5 * Math.exp(-(((rim - .58) / .07) ** 2)) * (.5 + lean) : 0, a = .88 * (1 - Math.exp(-2.9 * level ** .8 * (thick + crease + .06)));
    // crease: where the stick's ring meets its smooth middle
    const deep = a / .88; d[o] = 108 - 52 * deep; d[o + 1] = 80 - 43 * deep; d[o + 2] = 48 - 26 * deep; d[o + 3] = a * 255;
  }
  c.putImageData(img, 0, 0); return true;
}
export function controls() {
  const all = [['knob', -.707, -.707], ['beep', .707, -.707], ['cap-u', 0, .7], ['cap-l', 0, .7], ['cap-d', 0, .7], ['cap-r', 0, .7]].map(([id, ...from], i) => { const e = document.createElement('canvas'), to = document.getElementById(id); e.className = 'muck'; e.setAttribute('aria-hidden', 'true'); to.append(e); return { e, to, from, seed: i + 1, was: '' }; }); let wait = 0;
  // looked at a few times a second, and drawn again only when it shows
  return (dt, level) => { if ((wait -= dt) > 0) return; wait = .12; for (const o of all) { const key = Math.round(level * 60) + '|' + o.to.offsetWidth; if (key !== o.was && smear(o.e, level, o.from, o.seed)) o.was = key; } };
}

// What a neighbour puts out to say thank you (see neighbours.js). Each belongs in a front garden or on the front of the house, never on a path, drive or road
import * as T from './lib/three.js';
import { Batch, G, TR, mats } from './gfx.js';
import { rise } from './ground.js';
const FL=['#ff5f8f','#ffd23a','#fff6ee','#c563d6','#ff8440'];
// Each draws with p(shape, across, out, up, colour, size x, y, z, lean, roll, lit), measured from its own foot, or from the front door for anything on the house.
// r: how much ground one takes up. n: how many there are, if more than one. wall: on the house, so it takes up none
const ballOf=(p,a,b,y,r,cols,n=34,dens=.2)=>{p(G.ball,a,b,y,'#4f7a2b',r*2,r*1.5,r*2);for(let j=0;j<n;j++){const t=j*2.4,k=Math.sqrt((j+.5)/n),R=r*k*.95;p(G.ball,a+Math.cos(t)*R,b+Math.sin(t)*R,y+r*.78*Math.sqrt(1-k*k*.9),j%5===4?'#79a83f':cols[j%cols.length],dens,dens*.75,dens)}};
const pot=(p,a,b,cols,r=.42)=>{p(G.cyl,a,b,.26,'#c0694a',r*1.7,.52,r*1.7);p(G.cyl,a,b,.52,'#d68260',r*1.95,.12,r*1.95);ballOf(p,a,b,.74,r,cols)};
export const GIFTS = {
 pots:{r:.45,n:3,f:(p,k)=>pot(p,0,0,[[FL[0],FL[2]],[FL[1],FL[4]],[FL[3],FL[0]]][k])},
 bird:{r:.75,f:p=>{p(G.cyl,0,0,.06,'#8a6547',.8,.12,.8);p(G.pole,0,0,.75,'#a77c54',.17,1.5,.17);p(G.box,0,0,1.5,'#d3ab7c',1.35,.1,1.15);for(const s of[-.55,.55])for(const d of[-.45,.45])p(G.pole,s,d,1.8,'#a77c54',.08,.6,.08);p(G.gable,0,0,2.08,'#4f8fa0',1.7,.55,1.5);for(const[u,v,y,c]of[[-.3,.62,1.56,'#e8603f'],[.35,.5,1.56,'#4f9fe0'],[.1,0,2.62,'#e8603f']]){p(G.ball,u,v,y+.14,c,.3,.3,.4);p(G.ball,u,v+.08,y+.34,c,.23);p(G.cone,u,v+.24,y+.33,'#f0a020',.08,.14,.08,1.57)}}},
 windmills:{r:.42,n:3,f:(p,k)=>{const c=[['#ff5f8f','#fff6ee'],['#2f9fe0','#ffd23a'],['#ff8440','#fff6ee']][k],h=[1.35,1.7,1.5][k];p(G.pole,0,0,h/2,'#fff6e6',.09,h,.09);for(let n=0;n<4;n++){const t=n*Math.PI/2+.4;p(G.box,Math.cos(t)*.27,.1,h+Math.sin(t)*.27,c[n%2],.46,.28,.06,-.35,t+.5)}p(G.ball,0,.18,h,'#ffd23a',.18)}},
 gnomes:{r:.36,n:3,f:(p,k)=>{const c=['#e0453a','#3f8fd0','#f0b41c'][k];p(G.round,0,0,.34,['#3f8fd0','#e8603f','#62994a'][k],.62,.66,.56);p(G.ball,0,.2,.68,'#fff6ee',.52,.6,.34);p(G.ball,0,.02,.82,'#f6cdb2',.46);p(G.ball,0,.27,.82,'#ee9a86',.15);p(G.cone,0,0,1.3,c,.62,.95,.62)}},
 barrow:{r:.8,f:p=>{p(G.tub,0,0,.52,'#3f9f8a',1.05,.5,1.25);p(G.cyl,0,.85,.24,'#2b2d30',.5,.14,.5,0,1.57);for(const s of[-.42,.42]){p(G.pole,s,-.85,.55,'#a77c54',.09,.9,.09,1.45);p(G.pole,s,-.4,.18,'#7a5a3a',.08,.4,.08)}for(const[a,b]of[[-.25,.3],[.25,.25],[0,-.2]])ballOf(p,a,b,.82,.38,FL,26)}},
 pumpkins:{r:.7,f:p=>{for(const[a,b,s]of[[-.35,0,.85],[.4,.1,.62],[.02,.45,.45]]){for(let k=0;k<6;k++)p(G.ball,a+Math.cos(k*1.05)*s*.2,b+Math.sin(k*1.05)*s*.2,s*.36,k%2?'#f08a24':'#e67a1a',s*.66,s*.74,s*.66);p(G.pole,a,b,s*.78,'#5d7a33',.1,.2,.1)}}},
 bench:{r:.85,f:p=>{for(const k of[-.18,.08])p(G.box,0,k,.48,'#5fa0b5',1.5,.08,.22);for(const k of[.72,.96])p(G.box,0,-.28,k,'#5fa0b5',1.5,.18,.07);for(const s of[-.62,.62])p(G.box,s,-.05,.25,'#4a8598',.1,.5,.5);p(G.round,-.38,-.1,.7,'#ffd23a',.46,.44,.18,-.3);p(G.round,.35,-.1,.7,'#ff5f8f',.46,.44,.18,-.3);p(G.round,.05,.1,.56,'#fff3e0',.9,.07,.62)}},
 books:{r:.45,f:p=>{p(G.pole,0,0,.5,'#fff3e0',.18,1,.18);p(G.box,0,0,1.35,'#d8402f',.95,.8,.6);p(G.box,0,.29,1.35,'#4a3020',.78,.6,.04);['#ffd23a','#4f9fe0','#fff6ee','#62994a','#ff8440','#c563d6'].forEach((c,k)=>p(G.box,-.3+k*.12,.32,1.28,c,.1,.42+k%2*.08,.06));p(G.gable,0,0,1.73,'#2f6f86',1.2,.42,.85)}},
 churn:{r:.42,n:2,f:(p,k)=>{p(G.cyl,0,0,.36,'#b9c4c4',.58,.72,.58);p(G.cyl,0,0,.8,'#a7b3b3',.4,.2,.4);ballOf(p,0,0,1.02,.4,k?[FL[3],FL[2]]:[FL[1],FL[4]])}},
 trough:{r:.75,f:p=>{p(G.box,0,0,.26,'#b5aa94',1.45,.52,.62);for(const a of[-.45,0,.45])ballOf(p,a,0,.58,.34,a?[FL[0],FL[2]]:[FL[3],FL[1]],24)}},
 stall:{r:.75,f:p=>{p(G.box,0,0,.55,'#c49a68',1.35,.08,.7);for(const s of[-.58,.58]){p(G.box,s,0,.28,'#a77c54',.08,.55,.6);p(G.pole,s,-.25,1,'#a77c54',.07,1.1,.07)}for(let k=0;k<6;k++)p(G.box,-.58+k*.232,.05,1.6,k%2?'#fff6ee':'#d8402f',.232,.07,.95,.25);[['#c22f4a',-.45],['#f0a020',-.2],['#7a3f8a',.05]].forEach(([c,a])=>{p(G.cyl,a,.1,.71,c,.2,.24,.2);p(G.cyl,a,.1,.85,'#fff6ee',.22,.06,.22)});p(G.ball,.4,.08,.72,'#f08a24',.34,.28,.34)}},
 // on the house: nothing to stand on
 wreath:{f:p=>{for(let k=0;k<14;k++){const t=k*.449;p(G.ball,Math.cos(t)*.3,.12,1.28+Math.sin(t)*.3,k%3?'#4f7a2b':['#d8402f','#ffd23a'][k%2],.2)}p(G.ball,0,.18,.96,'#d8402f',.24,.16,.12)}},
 boxes:{wall:1,f:(p,o)=>{for(const w of o.win){for(const u of[0]){p(G.box,w.a,w.b+.2,w.y-w.h/2-.2,'#fff3e0',w.w+.15,.28,.34);for(let j=0;j<22;j++)p(G.ball,w.a+(j/21-.5)*w.w,w.b+.22+(j%3)*.08,w.y-w.h/2+.02+(j%2)*.08-(j%5===0?.24:0),j%4===1?'#5d8a33':FL[(j+w.k)%5],.22)}}}},
 bunting:{wall:1,f:(p,o)=>{const a0=-o.w/2-o.door+.1,a1=o.w/2-o.door-.1,n=11;for(let k=0;k<n;k++){const u=(k+.5)/n,y=2.45-Math.sin(u*Math.PI)*.35,c=['#ff5f8f','#ffd23a','#3fa9c0','#fff6ee','#62b04a'][k%5],a=a0+(a1-a0)*u,w=(a1-a0)/n;p(G.box,a,.32,y,'#fff6ee',w,.05,.05);p(G.box,a,.34,y-.17,c,w*.78,.3,.05);p(G.box,a,.34,y-.38,c,w*.36,.18,.05)}}},
 lights:{wall:1,f:(p,o)=>{const a0=-o.w/2-o.door+.1,a1=o.w/2-o.door-.1,n=15;for(let k=0;k<n;k++){const u=(k+.5)/n,y=2.55-Math.abs(Math.sin(u*Math.PI*2))*.32,a=a0+(a1-a0)*u;p(G.box,a,.3,y+.08,'#3a3028',(a1-a0)/n,.04,.04);p(G.ball,a,.32,y-.06,['#ffd27a','#ffb35a','#fff0b8'][k%3],.24,.27,.24,0,0,1)}}},
 lanterns:{wall:1,f:p=>{for(const s of[-.9,.9]){p(G.box,s,.16,2.02,'#2f3a40',.07,.34,.07);p(G.box,s,.34,1.5,'#ffca6a',.34,.46,.34,0,0,1);for(const u of[-.18,.18])for(const v of[-.18,.18])p(G.box,s+u,.34+v,1.5,'#2f3a40',.05,.5,.05);p(G.cone,s,.34,1.88,'#2f3a40',.6,.3,.6);p(G.box,s,.34,1.24,'#2f3a40',.42,.07,.42)}}},
 rose:{wall:1,f:p=>{for(let j=0;j<90;j++){const t=j/89,side=t<.38?-1:t>.62?1:0,a=side?side*(.85+.12*Math.sin(j*3)):-.85+(t-.38)/.24*1.7,y=side?(side<0?t/.38:(1-t)/.38)*2.15:2.15+.28*Math.sin((t-.38)/.24*Math.PI);p(G.ball,a+Math.sin(j*5)*.16,.2+.1*Math.cos(j*7),y+Math.cos(j*4)*.12,j%2?['#ff6f9a','#ffb3c8','#fff0f0'][j%3]:['#4f7a2b','#6b9a3a'][j%4>>1],j%2?.24:.36)}}}
};
// drawn a little large, then made to sit right beside the people
export const SMALLER = .75;
const lamp = new T.MeshBasicMaterial({ vertexColors: true });
// h: the house (see homeOf). spots: where each one stands, as [x, z]. piece: [which, of how many] draws only that much of it, for putting it out bit by bit (see neighbours.js)
export function gift(name, h, spots = [], piece) {
  const d = GIFTS[name], g = new T.Group(), b = new Batch(), lit = new Batch(), all = piece && !d.r ? strokes(name, h) : 0; let i = 0;
  const k = d.r ? SMALLER : 1, draw = (x0, z0, y0, arg) => d.f((shape, a, out, up, col, sx, sy = sx, sz = sx, rx = 0, rz = 0, glow) => { if (all && Math.floor(i++ * piece[1] / all) !== piece[0]) return; (glow ? lit : b).add(shape, TR(x0 + (h.dz * a + h.dx * out) * k, y0 + up * k, z0 + (h.dz * out - h.dx * a) * k, h.turn, sx * k, sy * k, sz * k, rx, rz), col); }, arg);
  if (d.r) spots.forEach(([x, z], k) => (!piece || piece[0] === k) && draw(x, z, rise(x, z), k)); else draw(h.x, h.z, h.y, h);
  for (const [q, m] of [[b, mats.toy], [lit, lamp]]) if (q.m.size) { const o = q.mesh(); o.material = m; o.castShadow = o.receiveShadow = m !== lamp; g.add(o); } return g;
}
const strokes = (name, h) => { let n = 0; GIFTS[name].f(() => n++, h); return n; };
// how many pieces it goes up in: one by one along the front for lights, bunting and window boxes, or one for each thing on the ground
export const pieces = (name, h, spots) => ({ boxes: h.win.length, bunting: 11, lights: 15, lanterns: 2, rose: 9 })[name] || spots.length || 1;
// a home by its front door: x, z the door, dx, dz the way it faces, w the front's width, door how far along the front the door is, win the front windows, front what its door is like (see town.js)
export function homeOf(town, [x, z]) {
  const f = town.fronts.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a), h = town.houses[f.i], along = (f.x - h.x) * h.dz - (f.z - h.z) * h.dx, out = (f.x - h.x) * h.dx + (f.z - h.z) * h.dz, win = [];
  for (let k = 0; k < town.windows.length; k += 7) { const [i, wall, ext, u, y, w, tall] = town.windows.slice(k, k + 7); if (i === f.i && wall === 1 && ext === -1) win.push({ a: u - along, b: h.d / 2 - out, y, w, h: tall, k }); } win.sort((a, b) => a.a - b.a);
  return { i: f.i, x: f.x, z: f.z, dx: h.dx, dz: h.dz, y: rise(f.x + h.dx * .3, f.z + h.dz * .3), turn: Math.atan2(h.dx, h.dz), w: h.w, door: along, win, front: town.doors?.[f.i] };
}

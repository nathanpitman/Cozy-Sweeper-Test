import * as T from './lib/three.js';
import { X0, Z0, SX, SZ } from './map.js';
import { rise, riseMap, RISE } from './ground.js';

// uniforms shared by every material
export const U = {
  uTime: { value: 0 }, uP: { value: new T.Vector3(0, -99, 0) }, uMap: { value: null }, uTrail: { value: null }, uTyre: { value: null },
  uRise: { value: riseMap() }, uGlow: { value: 0 }, uFadeOn: { value: 1 }, uLamp: { value: 0 },
};
const NOISE = `
uniform float uTime,uFadeOn,uGlow; uniform vec3 uP; uniform sampler2D uMap,uTrail,uTyre; varying vec3 vW;varying float vH;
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
export function hook(mat, { fade, sway, ground, det } = {}) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying vec3 vW;varying float vH;' + (fade || sway ? RISE : '') + (det ? 'attribute vec3 det;varying vec3 vD;varying vec3 vN;' : ''))
      .replace('#include <project_vertex>', `
vec4 wq=vec4(transformed,1.);
#ifdef USE_INSTANCING
wq=instanceMatrix*wq;
#endif
${det ? 'vD=vec3(det.x,det.yz/256.);vN=mat3(modelMatrix)*normal;' : ''}wq=modelMatrix*wq;vW=wq.xyz;vH=${fade || sway ? 'wq.y-lie(wq.xz)' : '0.'};
${sway ? 'float sw=smoothstep(.8,6.,vH)*.16;vec2 wv=vec2(sin(uTime*.9+vW.x*.35+vW.z*.2),cos(uTime*.7+vW.z*.3))*sw+sin(uTime*2.7+vW.xz*2.1)*sw*.25;transformed.xz+=wv*.35;' : ''}
#include <project_vertex>`);
    // the ground throws no shadow, so it can't be striped by its own. Its shadows are looked up a hair deeper instead, so they start right under a thing and not just beside it
    if (ground && !det && !fade) s.vertexShader = s.vertexShader.replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
vDirectionalShadowCoord[0].z+=.0003;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE + (det ? 'varying vec3 vD;varying vec3 vN;' : ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (fade ? FADE : '') + (ground || ''));
  };
  mat.customProgramCacheKey = () => [fade, sway, ground, det].join('|');
  return mat;
}
const GRASS = `
{vec2 p=vW.xz;vec4 m=texture2D(uMap,wuv(p));float n=vn(p*.35),f=vn(p*7.)*.6+vn(p*19.)*.4;
 vec3 lawn=mix(vec3(.26,.34,.115),vec3(.36,.4,.14),n)*(.72+.5*f);
 float st=smoothstep(-.25,.25,sin((p.x*.55+p.y*.83)*2.4));lawn=mix(lawn,mix(vec3(.33,.43,.14),vec3(.42,.5,.19),st)*(.78+.38*f),m.g*.85);
 vec3 floor_=mix(vec3(.3,.18,.085),vec3(.42,.24,.09),n)*(.7+.5*f);
 vec3 c=mix(lawn,floor_,smoothstep(.35,.75,m.r+(f-.5)*.3));
 float a=clamp(m.r*.85+.05,0.,.85);c=leafy(c,p,a,3.2);c=leafy(c,p+5.3,a*.9,4.4);c=leafy(c,p+11.9,a*.8,5.9);`;
const L = (o, h) => hook(new T.MeshLambertMaterial(o), h);
export const mats = {
  solid: L({ vertexColors: true }, { fade: true }),
  // houses built by detail.js. vD is what the surface is, the height above the house's floor, and how far below the eaves it is
  house: L({ vertexColors: true }, { fade: true, det: true, ground: `
{vec3 n=normalize(vN);float hl=max(length(n.xz),.05),K=vD.x;vec2 q=vec2(dot(vW.xz,vec2(n.z,-n.x)/hl),vD.y),w=vec2(fwidth(q.x),fwidth(vW.y));vec3 c=diffuseColor.rgb;   // w: size of a pixel on the wall, so a pattern fades out before it gets too fine to draw
 if(K>99.5){float id=floor(K-99.5),u=vD.z,e=fwidth(u),a=1.-smoothstep(.4,1.,e),f=fract(u),y=vD.y;vec2 r=h2(vec2(floor(u)+id*31.,id+3.));   // a timber fence: upright boards, each its own shade, lapped over the next, and weathered
  vec3 b=c*(.7+.56*r.x);b=mix(b,vec3(dot(b,vec2(.4,.2).xxy))*vec3(1.1,1.03,.94),step(.62,r.y)*.65);b*=.9+.2*vn(vec2(u*9.,y*1.6+r.x*40.));b*=mix(1.08-.2*f,.4,max(smoothstep(.86-e*.5,.95,f),smoothstep(.06+e*.3,.0,f)));float lv=log2(max(e*2.5,1.)),g=exp2(floor(lv));c=mix(c*(.58+.52*mix(h1(vec2(floor(u/g)+id*7.,id+g)),h1(vec2(floor(u/g*.5)+id*7.,id+g*2.)),fract(lv))),b,a);   // seen too edge-on for single boards, they go in twos, fours and so on, so the side never turns plain
  c*=.88+.24*vn(vec2(u*.13+id*7.,y*.8));if(n.y<.5){c=mix(c,c*vec3(.62,.68,.5),smoothstep(.42,.0,y+.2*(vn(vec2(u*.6,id))-.5)));c*=.72+.28*smoothstep(-.05,.5,y);}}   // greener and darker near the ground
 else if(K>12.5){vec2 a=vec2(.975,-.222),b=vec2(.222,.975);if(K>13.5){vec2 t=a;a=b;b=t;}float u=dot(vW.xz,a),v=dot(vW.xz,b),e=fwidth(u),i=floor(u/.92),j=floor(v/2.3+h1(vec2(floor(u/7.),2.))),r=h1(vec2(i,j+4.)),f=fract(u/.23);   // corrugated sheets, the ridges running from front to back. 13 for a row that runs one way, 14 for the other: the estate has only two
  c*=mix(1.,.7+.42*sin(f*3.1416),1.-smoothstep(.07,.2,e));c*=(.9+.17*r)*(1.-.3*smoothstep(.95,1.,fract(u/.92))*(1.-smoothstep(.04,.12,e)));c=mix(c,c*vec3(1.24,1.23,1.2),step(.93,h1(vec2(i*.5,j+9.))));   // a paler sheet here and there, where one was replaced
  c*=.78+.34*vn(vW.xz*vec2(.8,.8))+.12*vn(vW.xz*7.);c=mix(c,vec3(.23,.135,.06)*(.7+.6*vn(vW.xz*5.)),.55*smoothstep(.8,1.05,vn(vW.xz*.33+13.)+.35*vn(vW.xz*2.6)));c=mix(c,vec3(.4,.41,.36),.4*smoothstep(.76,.9,vn(vW.xz*11.)));}   // moss and lichen
 else if(K>11.5){float f=fract(q.x/.19);c*=mix(1.,(1.05-.42*smoothstep(.8,1.,f))*(.94+.12*h1(vec2(floor(q.x/.19),3.))),1.-smoothstep(.05,.16,w.x));}
 else if(K>10.5){float a=1.-smoothstep(.05,.14,w.x),i=floor(q.x/.17+h1(vec2(3.,floor(q.x)))*.3),f=abs(fract(q.x/.17)-.5);c*=mix(1.,.72+.5*h1(vec2(i,5.)),a)*(1.-.6*smoothstep(.34,.48,f)*a)*(.84+.3*vn(vW.xz*3.));}
 else if(K>9.5){float a=1.-smoothstep(.08,.26,w.y),i=floor(q.y/.34),f=fract(q.y/.34);c*=mix(1.,(.88+.24*h1(vec2(i,8.)))*(1.-.4*smoothstep(.88,.97,f)),a)*(.88+.22*vn(q*3.));}
 else if(K>7.5){bool dry=K>8.5;vec2 s=dry?vec2(.34,.15):vec2(.46,.21);float row=floor(q.y/s.y+.22*vn(vec2(q.x*1.7,floor(q.y/s.y))));float k=.72+.56*h1(vec2(row,2.));vec2 g=vec2(q.x/(s.x*k)+h1(vec2(row,6.))*5.,q.y/s.y+.22*vn(vec2(q.x*1.7,row))),a=1.-smoothstep(s*.25,s*.8,w),f=abs(fract(g)-.5),r=h2(floor(g)+4.);float m=max(smoothstep(.4,.49,f.x+.05*vn(q*9.)),smoothstep(.34,.48,f.y+.06*vn(q*7.)))*a.x*a.y;
  vec3 b=c*(.78+.4*r.x);b=mix(b,c*vec3(1.1,1.,.82),step(.7,r.y)*.8);b=mix(b,c*vec3(.78,.8,.86),step(r.y,.2)*.8);c=mix(c,b,a.x*a.y);c=mix(c,dry?c*.32:c*1.1+vec3(.05,.045,.035),m*(dry?.85:.6));c*=.84+.3*vn(q*.9)*1.1;if(dry)c=mix(c,c*vec3(.72,.86,.5),smoothstep(.55,.8,vn(q*1.3+20.))*.6);}
 else if(K>6.5)c*=(.78+.3*vn(vW.xz*.7)+.14*vn(vW.xz*6.))*(1.-.16*smoothstep(.6,.75,vn(vW.xz*.35+9.)));
 else if(K<1.5||K>5.5){vec2 s=K>5.5?vec2(.1,.4):vec2(.3,.115),a=1.-smoothstep(s*.25,s*.8,w);float row=K>5.5?0.:floor(q.y/s.y);vec2 g=vec2(q.x/s.x+mod(row,2.)*.5,q.y/s.y),f=abs(fract(g)-.5)*s,r=h2(floor(g)+7.),e=s*.5-.013,m=smoothstep(e-w,e+w*.3,f)*a;
  vec3 b=c*(.76+.42*r.x);b=mix(b,c*vec3(.68,.62,.68),step(.9,r.y)*.7);b=mix(b,c*vec3(1.22,1.02,.86),step(r.y,.12)*.7);
  c=mix(mix(c,b,a.x*a.y),c*.55+vec3(.2,.17,.13),max(m.x,K>5.5?0.:m.y)*.62);c*=.9+.2*vn(vec2(q.x,q.y*1.4)*.8);}
 else if(K<3.5){float up=K<2.5?vW.y/hl:q.y;if(K<2.5)w.y/=hl;vec2 s=K<2.5?vec2(.25,.27):vec2(.17,.2),a=1.-smoothstep(s*.25,s*.8,w);float row=floor(up/s.y);vec2 g=vec2(q.x/s.x+mod(row,2.)*.5,up/s.y),f=fract(g),r=h2(floor(g)+3.);
  float lip=smoothstep(.62,1.,f.y),j=smoothstep(.45-w.x/s.x*.5,.5,abs(f.x-.5));
  c*=mix(1.,.8+.34*r.x,a.x*a.y)*mix(1.,1.08-.5*lip,a.y)*(1.-.32*j*a.x);c=mix(c,c*vec3(1.25,1.,.82),step(.86,r.y)*.6*a.x*a.y);c*=.84+.32*vn(vW.xz*.9+vW.y);}
 else if(K<4.5){float f=fract(q.y/.2);c*=mix(1.,(1.05-.38*smoothstep(.8,1.,f))*(.95+.1*h1(vec2(floor(q.y/.2),3.))),1.-smoothstep(.05,.16,w.y));}
 if(((K>2.5||K<1.5)&&K<6.5)||(K>7.5&&K<8.5)||(K>9.5&&K<10.5)||(K>11.5&&K<12.5)){c*=(.52+.48*smoothstep(-.15,.9,vD.y))*(.5+.5*smoothstep(.0,.85,vD.z));}
 diffuseColor.rgb=c;}` }),
  soft: L({ vertexColors: true }),
  toy: L({ vertexColors: true }),                                                     // things that never dissolve
  window: L({ vertexColors: true, emissive: 0xffffff }, { fade: true }),
  // house windows: dark glass that catches the sky, and a warm light behind the ones with someone in, each coming on at its own moment as it gets dark. vD is that moment (1 to 100), then height, then how far below the top of the pane
  glass: L({ vertexColors: true, emissive: 0xffffff }, { fade: true, det: true, ground: `
float gOn=step(.3,vColor.r)*smoothstep(-.05,.05,uGlow-.1-.0072*vD.x);vec3 gWarm;
{vec2 t=vec2(vN.z,-vN.x);float u=dot(vW.xz,t),c=dot(cameraPosition.xz,t)*.06,s=vn(vec2((u+vW.y*.7)*1.1+c,vD.x))*.65+vn(vec2((u+vW.y*.7)*3.1+c*2.,vD.x+7.))*.35,lip=smoothstep(-.02,.32,vD.z);
 vec3 glass=mix(vec3(.022,.032,.045),vec3(.17,.235,.3),smoothstep(.38,.72,s)*(.45+.55*smoothstep(1.1,.0,vD.z)))*(.45+.55*lip);
 gWarm=mix(vec3(1.,.5,.17),vec3(1.,.62,.28),fract(vD.x*.37))*(.62+.3*vn(vec2(u*1.7,vW.y*1.3+vD.x)))*(.7+.3*lip);
 diffuseColor.rgb=mix(glass,gWarm*.3,gOn);}` }),
  canopy: null, trunk: L({ vertexColors: true }, { fade: true, sway: true }),
  leaf: L({ side: T.DoubleSide }, {}),
  // the same tarmac for cracks and patches: the colour of each piece says how much darker or lighter it is (see wear.js)
  worn: L({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { ground: `
{vec3 tone=diffuseColor.rgb;
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);
 float g=vn(p*22.)*.5+vn(p*57.)*.5,b=vn(p*.6);
 vec3 dirty=vec3(.235,.205,.185)*(.8+.32*g+.2*b);float ty=texture2D(uTyre,wuv(p)).r;dirty*=1.-.13*ty;dirty=leafy(dirty,p,.2*(1.-.9*ty),4.6);dirty=leafy(dirty,p+3.7,.16*(1.-.9*ty),6.5);   // thin where the wheels run
 float old=vn(p*.17+31.)*.6+vn(p*.9+7.)*.4,chip=step(.8,vn(p*41.))*.16;vec3 clean=vec3(.125,.134,.158)*(.8+.32*g+.2*b)*(.82+.42*old+chip);   // bleached in places, with pale stone showing
 diffuseColor.rgb=mix(dirty,clean,sw);}
diffuseColor.rgb*=tone;}` }),
  asphalt: L({}, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);
 float g=vn(p*22.)*.5+vn(p*57.)*.5,b=vn(p*.6);
 vec3 dirty=vec3(.235,.205,.185)*(.8+.32*g+.2*b);float ty=texture2D(uTyre,wuv(p)).r;dirty*=1.-.13*ty;dirty=leafy(dirty,p,.2*(1.-.9*ty),4.6);dirty=leafy(dirty,p+3.7,.16*(1.-.9*ty),6.5);   // thin where the wheels run
 float old=vn(p*.17+31.)*.6+vn(p*.9+7.)*.4,chip=step(.8,vn(p*41.))*.16;vec3 clean=vec3(.125,.134,.158)*(.8+.32*g+.2*b)*(.82+.42*old+chip);   // bleached in places, with pale stone showing
 diffuseColor.rgb=mix(dirty,clean,sw);}` }),
  tarpath: L({}, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);float g=vn(p*22.)*.5+vn(p*57.)*.5;
 vec3 dirty=leafy(vec3(.2,.195,.198)*(.82+.32*g),p,.18,5.);
 diffuseColor.rgb=mix(dirty,vec3(.17,.172,.19)*(.8+.35*g),sw);}` }),
  // pale paving slabs you can sweep: the middle of Tawny Owl Square
  slabs: L({}, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);vec2 q=mat2(.958,-.287,.287,.958)*p*1.15;q.x+=.5*mod(floor(q.y),2.);vec2 f=abs(fract(q)-.5);float j=smoothstep(.455,.49,max(f.x,f.y)),g=vn(p*22.)*.5+vn(p*57.)*.5;
 vec3 slab=mix(vec3(.52,.45,.37),vec3(.46,.37,.3),h1(floor(q)))*(.84+.3*g);slab=mix(slab,slab*.62,j);
 vec3 dirty=leafy(leafy(slab*.72,p,.2,4.6),p+3.7,.14,6.5);diffuseColor.rgb=mix(dirty,slab*1.06,sw);}` }),
  // roads laid in small blocks, in the colour of each piece: Tawny Owl Square (see `paving` in make-streets.py). It lies over the plain tarmac and any cracks in it
  pavers: L({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);vec2 s=vec2(.44,.22),q=mat2(.788,-.616,.616,.788)*p,w=fwidth(q);float row=floor(q.y/s.y);vec2 g=vec2(q.x/s.x+mod(row,2.)*.5,q.y/s.y),a=1.-smoothstep(s*.25,s*.8,w),f=smoothstep(s*.5-.03-w,s*.5-.008,abs(fract(g)-.5)*s),r=h2(floor(g)+5.);
 float n=vn(p*22.)*.5+vn(p*57.)*.5,b=vn(p*.6),k=a.x*a.y;vec3 c=diffuseColor.rgb*(.82+.26*n+.16*b);c*=mix(1.,.8+.38*r.x,k);c=mix(c,c*vec3(.8,.78,.84),step(.86,r.y)*.7*k);c*=1.-.42*max(f.x,f.y)*k;
 float ty=texture2D(uTyre,wuv(p)).r;vec3 dirty=mix(c,vec3(.235,.205,.185)*(.8+.4*n),.3)*.8*(1.-.13*ty);dirty=leafy(dirty,p,.2*(1.-.9*ty),4.6);dirty=leafy(dirty,p+3.7,.16*(1.-.9*ty),6.5);diffuseColor.rgb=mix(dirty,c*1.05,sw);}` }),
  // cast concrete, as in the garage courts at Holbeck: big pale slabs with a dark joint round each, weeds in some of the joints, stains and old patches. The estate is laid out square to these two directions
  concrete: L({}, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);vec2 q=vec2(dot(p,vec2(.975,-.222))/4.4,dot(p,vec2(.222,.975))/4.4),f=abs(fract(q)-.5)*4.4,i=floor(q);float g=vn(p*22.)*.5+vn(p*57.)*.5,d=2.2-max(f.x,f.y)+(vn(p*6.)-.5)*.05,j=smoothstep(.075,.03,d);
 vec3 slab=mix(vec3(.6,.475,.345),vec3(.5,.41,.315),h1(i))*(.8+.28*g)*(.86+.28*vn(p*.55+3.));slab=mix(slab,vec3(.62,.53,.45),.5*smoothstep(.68,.74,vn(p*.5+21.)));slab*=1.-.22*smoothstep(.62,.85,vn(p*.8+40.));slab=mix(slab,slab*.36,j);slab=mix(slab,vec3(.2,.25,.07)*(.6+.8*g),smoothstep(.13,.05,d)*smoothstep(.6,.75,vn(p*1.3+8.))*.9);
 vec3 dirty=leafy(leafy(slab*.74,p,.17,4.6),p+3.7,.12,6.5);diffuseColor.rgb=mix(dirty,slab*1.04,sw);}` }),
  // red block paving: the lay-bys at Holbeck
  blocks: L({}, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);vec2 s=vec2(.34,.17),q=vec2(dot(p,vec2(.975,-.222)),dot(p,vec2(.222,.975)))/s;q.x+=.5*mod(floor(q.y),2.);vec2 w=fwidth(q),f=abs(fract(q)-.5);float a=1.-smoothstep(.35,.9,max(w.x*.5,w.y)),j=max(smoothstep(.43,.48,f.x),smoothstep(.38,.47,f.y))*a,g=vn(p*22.)*.5+vn(p*57.)*.5;
 vec3 b=mix(vec3(.46,.155,.105),vec3(.34,.115,.09),mix(.5,h1(floor(q)),a))*(.82+.3*g)*(.88+.24*vn(p*.7));b=mix(b,vec3(.3,.23,.17),j*.6);
 vec3 dirty=leafy(leafy(b*.8,p,.17,4.6),p+3.7,.12,6.5);diffuseColor.rgb=mix(dirty,b*1.06,sw);}` }),
  track: L({}, { ground: `
{vec2 p=vW.xz;float g=vn(p*9.)*.5+vn(p*31.)*.5;diffuseColor.rgb=leafy(leafy(vec3(.47,.35,.235)*(.72+.45*g),p,.34,4.),p+9.1,.3,5.5);}` }),
  // a path you can drive but not sweep: stony wheel ruts, worn grass between, and no clean edge. vColor.r runs from one side to the other, and .g, .b and .a do the same for tracks that cross it
  rough: L({ vertexColors: true }, { ground: `
{vec2 p=vW.xz;vec4 X=abs(vColor-.5)*2.8;float x=min(min(X.r,X.g),min(X.b,X.a)),n=vn(p*1.7),f=vn(p*6.)*.6+vn(p*17.)*.4;if(x+(n-.5)*.7+(f-.5)*.3>1.2)discard;
 vec4 R=abs(X-.62);float rut=smoothstep(.42,.2,min(min(R.r,R.g),min(R.b,R.a))+(vn(p*2.6+4.)-.5)*.3);vec2 q=p*7.,i=floor(q),r=h2(i);float st=smoothstep(.42,.3,length(fract(q)-.5+(r-.5)*.4));
 vec3 stone=vec3(.56,.49,.385)*(.72+.4*f);stone=mix(stone,vec3(.74,.69,.6)*(.7+.45*r.y),st*step(.45,r.x));
 vec3 grass=mix(vec3(.3,.33,.13),vec3(.42,.36,.18),n)*(.68+.55*f);diffuseColor.rgb=leafy(leafy(mix(grass,stone,rut),p,.2,4.),p+9.1,.16,5.5);}` }),
  // the same in the Quintilis woods (from Nathan): damp, dark bark chippings, soggy in patches, and leaves drifting in over soft edges
  earth: L({ vertexColors: true }, { ground: `
{vec2 p=vW.xz;vec4 X=abs(vColor-.5)*2.6;float x=min(min(X.r,X.g),min(X.b,X.a)),n=vn(p*1.3),f=vn(p*7.)*.6+vn(p*23.)*.4,e=x+(n-.5)*.6+(f-.5)*.35;if(e>1.16)discard;
 float m=smoothstep(1.05,.7,e),wet=smoothstep(.42,.72,vn(p*.8+17.)+(f-.5)*.2);
 vec3 bark=vec3(.22,.115,.062)*(.7+.35*n);for(int k=0;k<2;k++){float a=k==0?.6:2.1;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p*vec2(4.2,9.5)+float(k)*5.3;q.x+=h1(vec2(floor(q.y),float(k)))*7.;vec2 i=floor(q),r=h2(i),u=abs(fract(q)-.5+(r-.5)*.3);bark=mix(bark,mix(vec3(.36,.19,.095),vec3(.12,.06,.035),r.x)*(.8+.4*r.y),step(max(u.x,u.y),.36)*step(.3,r.y)*.85);}
 vec3 c=bark*mix(1.,.62,wet*m);diffuseColor.rgb=leafy(leafy(c,p,mix(.4,.015,m),4.),p+9.1,mix(.3,.01,m),5.5);}` }),
  // the row of stones along a swept path
  edging: L({ vertexColors: true }, { ground: `
{vec2 p=vW.xz;float a=max(abs(fract(p.x*1.9)-.5),0.),b=abs(fract(p.y*1.9)-.5);diffuseColor.rgb*=(.84+.22*vn(p*13.))*(1.-.35*smoothstep(.44,.5,max(a,b)));}` }),
  paving: L({ vertexColors: true }, { ground: `
{vec2 p=vW.xz;diffuseColor.rgb*=.86+.2*vn(p*14.)+.1*vn(p*1.1);diffuseColor.rgb=leafy(diffuseColor.rgb,p,.045,4.5);}` }),
  puddle: L({ vertexColors: true, transparent: true }, { ground: `
{vec2 p=vW.xz;float k=vColor.r*1.25-.3-vColor.g-(vn(p*1.9)-.5)*.4;if(k<0.)discard;float w=vn(p*3.+vec2(uTime*.25,0.))+vn(p*6.-vec2(0.,uTime*.35))*.5;
 diffuseColor=vec4(mix(vec3(.1,.16,.23),vec3(.34,.46,.58),smoothstep(.45,1.2,w)),.55+.4*smoothstep(0.,.2,k));diffuseColor.rgb+=vec3(.7,.6,.45)*smoothstep(1.2,1.34,w);}` }),
  // tyre marks of mud on a lane, gone once the brushes have been over
  mud: L({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, { ground: `
{vec2 p=vW.xz;float sw=smoothstep(.15,.8,texture2D(uTrail,wuv(p)).r+(vn(p*5.)-.5)*.35);if(sw*1.1+vn(p*4.)*.55>.62)discard;diffuseColor.rgb*=.8+.4*vn(p*16.);}` }),
  // mud a tractor has just dropped, lying on clean ground too. The brushes take it away piece by piece (see farm.js)
  clod: L({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }, { ground: `
diffuseColor.rgb*=.8+.4*vn(vW.xz*16.);` }),
  // earth worn bare in a gateway, ragged at the edges. vColor is 1 in the middle and 0 at the edge
  tread: L({ vertexColors: true, side: T.DoubleSide }, { ground: `
{vec2 p=vW.xz;float k=vColor.r+(vn(p*2.6)-.5)*.7+(vn(p*9.)-.5)*.4;if(k<.38)discard;diffuseColor.rgb=mix(vec3(.4,.31,.17),mix(vec3(.3,.2,.11),vec3(.4,.28,.16),vn(p*4.)),smoothstep(.38,.7,k))*(.75+.4*vn(p*17.));diffuseColor.rgb=leafy(diffuseColor.rgb,p,.12,4.2);}` }),
  // the banks and beds of streams and ponds (see water.js): the same grass, worn to earth where it is dug, wet and pebbly by the water. vColor is how deep it is dug, how high above the water, and how flat it is
  bank: L({ vertexColors: true }, { ground: GRASS + `
 float dg=vColor.r,up=vColor.g,e=(n-.5)*.16+(f-.5)*.22,bare=smoothstep(.13,.34,dg+e)*(1.-.5*smoothstep(.55,.9,vn(p*1.7+4.))*step(.12,up));
 vec3 earth=mix(vec3(.235,.15,.08),vec3(.36,.25,.14),f)*(.75+.5*vn(p*3.1));earth*=1.-.14*smoothstep(.0,1.,abs(fract(vW.y*5.+vn(p*2.)*1.5)-.5)*2.)*smoothstep(.95,.7,vColor.b);
 vec2 q=p*4.6,i=floor(q),g=fract(q)-.5,r=h2(i);float sn=1.-smoothstep(.16+.2*r.x,.24+.22*r.x,length(g+(r-.5)*.4));vec3 peb=mix(vec3(.4,.36,.29),vec3(.25,.23,.21),r.y)*(.7+.5*r.x);
 earth=mix(earth,peb,sn*step(r.y*.9,.62)*smoothstep(.2,.02,up+e*.4));
 c=mix(c,earth,bare);c=leafy(c,p+2.3,.2*bare,4.1);c*=mix(1.,.52,smoothstep(.13,.0,up+e*.25))*(1.-.22*smoothstep(.1,.7,dg));diffuseColor.rgb=c;}` }),
  // vColor is the depth, how fast it runs, and 1 for a pond. vD is how far along the stream and how far across
  water: L({ vertexColors: true, emissive: 0xffffff }, { det: true, ground: `
vec3 wSky=vec3(0.);
{vec2 p=vW.xz;float deep=max(vColor.r,0.),run=vColor.g,still=vColor.b;vec2 F=vec2(vD.x,vD.y),q=F-vec2(uTime*run*.62,0.);
 // ripples: the slope of three layers of waves, long ones along a stream, wind ripples on a pond
 vec2 a=mix(vec2(1.5,3.4),vec2(1.5,1.9),still),d1=mix(vec2(0.),vec2(uTime*.32,uTime*.21),still),d2=mix(vec2(uTime*.5*run,uTime*.12),vec2(-uTime*.27,uTime*.38),still);const vec2 e=vec2(.09,0.);
 vec2 A=q*a+d1,B=q*a*2.3+d2+7.,D=p*7.+vec2(uTime*.9,-uTime*.7);float ha=vn(A),hb=vn(B),hd=vn(D);
 vec2 sl=(vec2(vn(A+e)-ha,vn(A+e.yx)-ha)+.62*vec2(vn(B+e)-hb,vn(B+e.yx)-hb)+.3*vec2(vn(D+e)-hd,vn(D+e.yx)-hd))/e.x*mix(.15+.07*run,.15,still);
 vec3 v=normalize(cameraPosition-vW),nn=normalize(vec3(-sl.x,1.,-sl.y));
 // the bed, seen bent through the surface, sinking into green-brown as it gets deeper
 vec2 b=p-sl*min(deep,.4)*.45-v.xz*deep*.4,c=b*3.8,ci=floor(c),r=h2(ci);float pb=1.-smoothstep(.2+.16*r.x,.34+.16*r.x,length(fract(c)-.5+(r-.5)*.3));
 vec3 bed=mix(vec3(.23,.17,.095),vec3(.33,.27,.17),vn(b*2.3));bed=mix(bed,mix(vec3(.42,.38,.3),vec3(.2,.19,.17),r.y),pb*.75);bed=leafy(bed,b,.16,2.6)*.95;
 float net=1.-abs(vn(b*2.6+vec2(uTime*.35,0.))-vn(b*2.9-vec2(0.,uTime*.3)+3.))*2.;bed*=.86+.3*pow(max(net,0.),9.)*(1.-smoothstep(.1,.4,deep));
 float thick=1.-exp(-deep*mix(4.2,5.6,still));vec3 body=mix(bed*vec3(.86,.93,.85),mix(vec3(.052,.085,.07),vec3(.045,.085,.085),still),thick);
 // where it runs over a drop, and the thin bright line where it laps the bank
 float foam=smoothstep(1.02,1.36,run+(vn(q*vec2(2.2,8.))-.5)*1.1)*(1.-still)*.55;foam*=.8;foam=max(foam,smoothstep(.05,.0,deep+(vn(p*5.+vec2(uTime*.4,uTime*.3))-.5)*.05)*.3);
 // leaves that have come down on it, riding along
 vec3 lv=leafy(leafy(body,mix(q,p+vec2(uTime*.045,uTime*.03),still),.05+.05*(1.-thick),2.7),mix(q,p-vec2(uTime*.03,-uTime*.02),still)+4.4,.035,3.3);float on=step(.004,distance(lv,body));
 // the sky and the trees round about, thrown back more where you look along the water than down into it
 vec3 h=reflect(-v,nn);float fr=.07+.93*pow(1.-max(dot(nn,v),0.),3.);vec2 w=vW.xz+h.xz/max(h.y,.25)*3.2;float wood=smoothstep(.46,.62,vn(w*.42)*.62+vn(w*1.25+9.)*.38);
 vec3 air=mix(fogColor*1.1,vec3(.52,.66,.8)*mix(1.,.55,uGlow),smoothstep(.3,.9,h.y)),tree=mix(vec3(.2,.105,.035),vec3(.34,.2,.06),vn(w*.9+3.))*mix(1.,.45,uGlow);
 float lee=mix(.42,1.,smoothstep(.0,.2,deep));lv=mix(lv,lv*lee,.7);   // darker in the lee of the bank
 wSky=mix(air,tree,wood*.8)*(fr*1.1+.05)*lee*(1.-on)*(1.-foam);
 float gli=pow(max(dot(nn,normalize(normalize((vec4(directionalLights[0].direction,0.)*viewMatrix).xyz)+v)),0.),240.);
 diffuseColor.rgb=mix(lv,vec3(.62,.66,.64),foam)+vec3(1.,.86,.62)*gli*2.2*(1.-on);}` }),
  grass: L({}, { ground: GRASS + 'diffuseColor.rgb=c;}' }),
  // grass creeping over the edge of a road that has no kerb (see verge.js): r says how far in from the edge, g how far it may reach here. A crumble of dry earth lies along the front of it
  verge: L({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }, { ground: `
{vec2 e=diffuseColor.rg;vec2 k=vW.xz;float d=e.x*1.2-.4,big=vn(k*.42+17.),re=e.y*(.09+.5*big*big+(vn(k*2.3)-.5)*.3)+(vn(k*7.)-.5)*.1+(vn(k*19.)-.5)*.07*e.y,earth=e.y*(.05+.2*vn(k*1.3+5.));
 if(d>re+earth+(vn(k*31.)-.5)*.08)discard;float soil=smoothstep(re-.05,re+.02,d+(vn(k*13.)-.5)*.08);
` + GRASS + `
 c=mix(c,vec3(.4,.37,.17)*(.7+.5*f),smoothstep(.3,.0,re-d)*.45*smoothstep(-.2,.0,d));diffuseColor.rgb=mix(c,vec3(.27,.2,.125)*(.65+.6*f),soil);}}` }),
};
mats.window.onBeforeCompile = (base => s => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=vColor.rgb*uGlow*1.9;'); })(mats.window.onBeforeCompile);
mats.window.customProgramCacheKey = () => 'window';
mats.glass.onBeforeCompile = (base => s => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=gWarm*gOn*(.35+.75*uGlow);'); })(mats.glass.onBeforeCompile);
mats.glass.customProgramCacheKey = () => 'glass';
// people and animals (folk.js): mottled matte colour, and fibres that thin out the further a layer stands off the shape
mats.soft.onBeforeCompile = (base => s => { base(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 pile;varying float vK;varying vec3 vB;').replace('#include <begin_vertex>', 'vK=pile.x;vB=position;vec3 transformed=position+normal*pile.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vK;varying vec3 vB;float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
if(vK>.01&&h3(floor(vB*26.+sin(vB.yzx*40.)*.5))<.2+vK*.65)discard;diffuseColor.rgb*=.74+.34*n3(vB*9.)+.26*n3(vB*24.)+vK*.1;`); })(mats.soft.onBeforeCompile);
mats.soft.customProgramCacheKey = () => 'soft';
mats.water.onBeforeCompile = (base => s => { base(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=wSky;'); })(mats.water.onBeforeCompile);
mats.water.customProgramCacheKey = () => 'water';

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

// ---- fir trees: the same idea with sprays of needles instead of leaves. The picture is one bough from above, trunk end on the left
function needleTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const stroke = (x, y, a, l, w, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(0, -w * .4); g.quadraticCurveTo(l * .5, -w, l, 0); g.quadraticCurveTo(l * .5, w, 0, w * .4); g.fill(); g.restore(); };
  for (let k = 0; k < 15; k++) for (const d of [-1, 1]) {                                    // side shoots, longest a third of the way out, each fringed with needles
    const t = k / 14, x = 2 + t * 98, l = (t < .3 ? 34 + t * 85 : 60 * (1 - t) + 17) * (.88 + r() * .24), a = d * (1.02 - t * .5 + (r() - .5) * .16), v = 128 + r() * 55 | 0;
    stroke(x, 64, a, l, 5, v); for (let i = 1; i < 6; i++) for (const e of [-1, 1]) { const q = i / 6 * l; stroke(x + Math.cos(a) * q, 64 + Math.sin(a) * q, a + e * .62, 13 - i, 2.7, Math.min(255, v + 25 + r() * 65) | 0); }
  }
  stroke(0, 64, 0, 126, 5, 205); g.fillStyle = '#ccc'; g.fillRect(0, 0, 10, 10);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; return t;
}
mats.fir = hook(new T.MeshLambertMaterial({ map: needleTexture(), alphaTest: .42, side: T.DoubleSide, vertexColors: true }), { fade: true, sway: true });

export function firGeo(r, tiers = 9) {                       // rings of drooping boughs round a dark core, about 1 wide each way and 3.1 tall
  const p = [], nn = [], u = [], c = [], TOP = 3.12, put = (x, y, z, n, s, t, k) => { p.push(x, y, z); nn.push(...n); u.push(s, t); c.push(k, k, k); };
  for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map(k => k / 8 * Math.PI * 2), at = (q, R, y, k) => put(Math.sin(q) * R, y, Math.cos(q) * R, [Math.sin(q) * .9, .43, Math.cos(q) * .9], .03, .03, k); at(a, .66, .22, .2); at(b, .66, .22, .2); at(a, 0, 2.95, .42); }
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y = .42 + 2.3 * Math.pow(t, .92), R = 1.12 * (1 - t) + .24, n = Math.round(11 - 6 * t), turn = i * 1.13;
    for (let j = 0; j < n; j++) {
      const a = turn + (j + (r() - .5) * .35) / n * Math.PI * 2, L = R * (.88 + r() * .24), w = Math.max(.17, L * Math.PI / n * 1.12), sx = Math.sin(a), sz = Math.cos(a), y0 = y + (r() - .5) * .09, k = (.66 + .3 * t) * (.86 + r() * .28);
      // three places along the bough: at the trunk, where it bends, and the tip
      const spine = [[.06, .3 * R + .1, .42], [.56, .1 * R + .03, .82], [1, -.24 * R, 1.22]].map(([d, h, sh], q) => [d * L, y0 + h, sh * k, q / 2]), [n0, up] = [.72, .69];
      const V = ([d, h, sh, s], side) => put(sx * d + sz * w * side, h, sz * d - sx * w * side, [sx * n0 + sz * side * .35, up, sz * n0 - sx * side * .35], .02 + s * .96, .5 + side * .48, sh);
      for (let q = 0; q < 2; q++) for (const [o, side] of [[0, -1], [1, -1], [1, 1], [0, -1], [1, 1], [0, 1]]) V(spine[q + o], side);
    }
  }
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, x = Math.sin(a) * .13, z = Math.cos(a) * .13, n = [0, .8, .6], q = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]; for (const [s, h] of q) put(x * s, 2.62 + h * (TOP - 2.62), z * s, n, .3 + h * .68, .5 + s * .3, .95 + h * .25); }   // the leading shoot
  const g = new T.BufferGeometry(); for (const [k, l, n] of [['position', p, 3], ['normal', nn, 3], ['uv', u, 2], ['color', c, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(l, n)); return g;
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
const welded = new WeakMap(), weld = g => { let o = welded.get(g); if (o) return o; const p = g.attributes.position, n = g.attributes.normal, at = new Map(), P = [], N = [], I = [];   // each corner once, where neighbouring triangles face the same way
  for (let k = 0; k < (g.index ? g.index.count : p.count); k++) { const i = g.index ? g.index.getX(k) : k, v = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)], key = v.map(x => Math.round(x * 1e4)).join(); let j = at.get(key); if (j === undefined) { at.set(key, j = P.length / 3); P.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); } I.push(j); }
  o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setIndex(I); welded.set(g, o); return o; };
export class Batch {
  // every shape's repeated corners are shared (see weld). tight: numbers packed small too, for the big sets of houses. A set must stick to one or the other per material
  constructor(cell = 0, ao = false, hill = false, tight = false) { this.tight = tight; this.cell = cell; this.ao = ao; this.hill = hill; this.flat = null;   // hill: stands on the ground, each corner following it, or all at one height when flat is set
    this.m = new Map(); }
  add(geo, mat, col, key) {
    this.log?.add(geo, mat, this.flat, this.log.house);         // solid things are noted, so that no bush grows through them (see bushes.js)
    geo = weld(geo); const P = geo.attributes.position, N = geo.attributes.normal, e = mat.elements;
    key ??= this.cell ? Math.floor(e[12] / this.cell) + ',' + Math.floor(e[14] / this.cell) : '0';
    let b = this.m.get(key); if (!b) this.m.set(key, b = { p: [], n: [], c: [], d: [], i: [] });
    _m.copy(mat).invert().transpose(); _c.set(col);
    const first = b.p.length / 3; for (const j of geo.index.array) b.i.push(first + j);
    for (let i = 0; i < P.count; i++) {
      _p.fromBufferAttribute(P, i).applyMatrix4(mat); _n.fromBufferAttribute(N, i).transformDirection(_m);
      b.p.push(_p.x, _p.y + (this.hill ? this.flat ?? rise(_p.x, _p.z) : 0), _p.z); b.n.push(_n.x, _n.y, _n.z);
      const k = this.ao ? .62 + .38 * Math.min(1, Math.max(0, _p.y / .9)) : 1; b.c.push(_c.r * k, _c.g * k, _c.b * k);
      if (this.det) b.d.push(this.det[0], _p.y, this.along ? (P.getZ(i) + .5) * this.along : this.det[2] && Math.abs(_n.x * this.det[2][0] + _n.z * this.det[2][1]) < .5 ? 99 : this.det[1] - _p.y);                    // what it is made of, height, distance below the eaves (see detail.js), or for a fence how many boards along
    }
  }
  meshes(mat, cast = true, recv = true) {
    return [...this.m.values()].map(b => { const g = new T.BufferGeometry();
      if (this.tight) { const n = b.p.length / 3, pack = (Kind, src, k, top) => { const o = new Kind(n * 4); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) o[i * 4 + j] = Math.round(src[i * 3 + j] * (k[j] ?? k)); o[i * 4 + 3] = top; } return new T.BufferAttribute(o, 4, top > 0); };
        g.setIndex(n > 65535 ? new T.BufferAttribute(new Uint32Array(b.i), 1) : new T.BufferAttribute(new Uint16Array(b.i), 1)); g.setAttribute('normal', pack(Int8Array, b.n, 127, 127)); g.setAttribute('color', pack(Uint16Array, b.c, 65535, 65535)); if (b.d.length) g.setAttribute('det', pack(Int16Array, b.d, [1, 256, 256], 0)); }
      g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3)); if (!this.tight) { g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); }
      const o = new T.Mesh(g, mat); o.castShadow = cast; o.receiveShadow = recv; return o; });
  }
  mesh(mat = mats.toy, cast, recv) { return this.meshes(mat, cast, recv)[0]; }
}
// The unswept tracks as one flat shape that never lies over itself: two layers at the same height flicker, as each pixel is drawn from one or
// the other by chance. Where tracks cross, the ground is cut into pieces that know how far across each track they are (red the first, green
// the second, then blue and alpha; 0 is off its edge), so the surface can show both sets of ruts. A track that ends on another opens out into it, with one rut
// curving round each corner, as if some had turned left there and some right, and grass between them.
export function trails(ways, more, y) {
  const P = [], pieces = [], cells = new Map(), S = 4, BACK = 4, ALONG = 5, strips = [], ends = [];   // a corner is x, z and how far across each track
  const nearest = (w, q) => { let d = 1e9, k = 0; w.pts.forEach((p, i) => { const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) { d = e; k = i; } }); return [d, k]; }, along = (w, k) => { let s = 0; for (let i = 1; i <= k; i++) s += Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]); return s; };
  const lay = (pt, hw, n, sides = [0, 1]) => { const N = pt.length, rows = pt.map((q, i) => { const a = pt[Math.max(0, i - 1)], b = pt[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l; return sides.map(r => [q[0] + nx * hw * (1 - 2 * r), q[1] + nz * hw * (1 - 2 * r), r]); }); for (let i = 1; i < N; i++) { const [a, b] = rows[i - 1], [d, c] = rows[i]; strips.push({ n, t: [a, b, c] }, { n, t: [a, c, d] }); } };
  const turns = []; ways.forEach((w, n) => { const hw = w.hw + more, back = Math.min(BACK, w.len / 2), cut = [0, 1].map(e => { const q = w.pts[e ? w.pts.length - 1 : 0], o = ways.find((o, m) => { const [d, k] = nearest(o, q); return m !== n && d < o.hw * 2 && k > 2 && k < o.pts.length - 3; }); if (!o) return 0;
      const k = nearest(o, q)[1], from = w.at(e ? w.len - back : back), J = o.pts[k], s = along(o, k), pair = [-1, 1].map(sd => { const to = o.at(Math.min(o.len, Math.max(0, s + sd * ALONG))), f = .62, l = Math.hypot(to.x - J[0], to.z - J[1]) * f, A = [from.x, from.z], B = [A[0] + (J[0] - A[0]) * f, A[1] + (J[1] - A[1]) * f], C = [to.x - to.dx * sd * l, to.z - to.dz * sd * l], D = [to.x, to.z]; return Array.from({ length: 15 }, (_, i) => { const t = i / 14, u = 1 - t; return [0, 1].map(m => u * u * u * A[m] + 3 * u * u * t * B[m] + 3 * u * t * t * C[m] + t * t * t * D[m]); }); }); turns.push([...pair, hw]); return back; });
    const a = w.at(cut[0]), b = w.at(w.len - cut[1]), pt = [[a.x, a.z], ...w.pts.filter((_, i) => { const s = along(w, i); return s > cut[0] + .2 && s < w.len - cut[1] - .2; }), [b.x, b.z]];
    for (let i = 1; i < pt.length - 1; i++) { const [p, q, r] = [pt[i - 1], pt[i], pt[i + 1]], a = [q[0] - p[0], q[1] - p[1]], b = [r[0] - q[0], r[1] - q[1]], la = Math.hypot(...a), lb = Math.hypot(...b); if (Math.min(la, lb) < .6 && a[0] * b[0] + a[1] * b[1] < .4 * la * lb) pt.splice(i--, 1); }   // a tiny zigzag in the map would leave a notch
    if (cut[0] + cut[1] < w.len - .1) lay(pt, hw, n);
    for (const e of [0, 1]) if (!cut[e]) { const c = pt[e ? pt.length - 1 : 0]; for (let k = 0; k < 20; k++) { const at = k => [c[0] + Math.sin(k / 20 * 6.2832) * hw, c[1] + Math.cos(k / 20 * 6.2832) * hw, 0]; ends.push({ n, end: true, t: [[...c, .5], at(k), at(k + 1)] }); } } });
  // each turn keeps only the half on its own corner's side; the ground between the two is all middle
  turns.forEach(([a, b, hw], i) => { const n = ways.length + i, z = a.length - 1, mid = v => [...v, .5];
    for (const [c, o] of [[a, b], [b, a]]) lay(c, hw, n, (c[z][0] - o[z][0]) * (c[1][1] - c[0][1]) - (c[z][1] - o[z][1]) * (c[1][0] - c[0][0]) > 0 ? [0, .5] : [.5, 1]);
    for (let j = 1; j <= z; j++) strips.push({ n, t: [a[j - 1], b[j - 1], b[j]].map(mid) }, { n, t: [a[j - 1], b[j], a[j]].map(mid) }); });
  const area = p => { let s = 0; for (let i = 2; i < p.length; i++) s += (p[i - 1][0] - p[0][0]) * (p[i][1] - p[0][1]) - (p[i][0] - p[0][0]) * (p[i - 1][1] - p[0][1]); return s / 2; }, big = p => p.length > 2 && Math.abs(area(p)) > 1e-5;
  // the part of p where f, which changes evenly, is above nought
  const where = (p, f) => { const o = [], d = p.map(f); p.forEach((v, i) => { const j = (i + 1) % p.length; if (d[i] >= 0) o.push(v); if ((d[i] > 0 && d[j] < 0) || (d[i] < 0 && d[j] > 0)) { const t = d[i] / (d[i] - d[j]); o.push(v.map((q, m) => q + (p[j][m] - q) * t)); } }); return o; };
  const split = (p, t) => { const g = Math.sign(area(t)), out = []; for (let k = 0; k < t.length; k++) { const a = t[k], b = t[(k + 1) % t.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4) continue; const f = v => g * ((b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])); const o = where(p, v => -f(v)); if (big(o)) out.push(o); p = where(p, f); if (!big(p)) return [null, out]; } return [p, out]; };
  const box = p => { const x = p.map(v => v[0]), z = p.map(v => v[1]); return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; }, squares = (b, f) => { for (let i = Math.floor(b[0] / S); i <= Math.floor(b[2] / S); i++) for (let j = Math.floor(b[1] / S); j <= Math.floor(b[3] / S); j++) f(i * 1e4 + j); };
  const add = (p, who) => { if (!big(p)) return; const o = { p, who, box: box(p) }; pieces.push(o); squares(o.box, k => { cells.has(k) || cells.set(k, new Set()); cells.get(k).add(o); }); }, drop = o => { o.gone = true; squares(o.box, k => cells.get(k).delete(o)); };
  // how far across a track the corner v is, going by one of its triangles
  const across = ([a, b, c]) => { const D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); return v => { const i = ((b[1] - c[1]) * (v[0] - c[0]) + (c[0] - b[0]) * (v[1] - c[1])) / D, j = ((c[1] - a[1]) * (v[0] - c[0]) + (a[0] - c[0]) * (v[1] - c[1])) / D; return Math.min(1, Math.max(0, i * a[2] + j * b[2] + (1 - i - j) * c[2])); }; };
  for (const { n, end, t } of [...strips, ...ends]) {
    if (!big(t)) continue; const B = box(t), under = new Set(); squares(B, k => { for (const o of cells.get(k) || []) if (o.box[0] < B[2] && o.box[2] > B[0] && o.box[1] < B[3] && o.box[3] > B[1]) under.add(o); });
    let left = [t.map(v => [v[0], v[1], v[2], 0, 0, 0])]; const f = across(t);
    for (const o of under) {
      const [both, rest] = split(o.p, t); if (!both) continue; left = left.flatMap(p => split(p, o.p)[1]);
      const ch = o.who.length; if (end || ch > 3 || o.who.includes(n)) continue;   // round ends, and a track's own bends, add nothing
      drop(o); rest.forEach(p => add(p, o.who)); add(both.map(v => { const q = [...v]; q[2 + ch] = f(v); return q; }), [...o.who, n]);
    }
    left.forEach(p => add(p, [n]));
  }
  for (const o of pieces) if (!o.gone) { const p = area(o.p) > 0 ? o.p.reverse() : o.p; for (let k = 2; k < p.length; k++) P.push(p[0], p[k - 1], p[k]); }   // all facing up, or they aren't drawn
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P.flatMap(v => [v[0], y, v[1]]), 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.flatMap(() => [0, 1, 0]), 3)); g.setAttribute('color', new T.Float32BufferAttribute(P.flatMap(v => v.slice(2)), 4)); return g;
}

import * as T from './lib/three.js';
// Tilt-shift: the scene is drawn once, blurred at half size, and mixed back in above and below a sharp band.
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene();
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.scene.add(this.quad);
    // The sharp picture, drawn at four samples a pixel, packs red, green and blue into 32 bits where the phone can (R11F_G11F_B10F), half the usual 64.
    // The blurred ones keep the finer kind: their small errors would add up from pass to pass and show as bands
    const gl = r.getContext(), small = gl.getExtension('EXT_color_buffer_float') && gl.getInternalformatParameter(gl.RENDERBUFFER, gl.R11F_G11F_B10F, gl.SAMPLES)[0] >= 4 ? { type: 35899, format: 1022 } : {};
    const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
    this.main = new T.WebGLRenderTarget(4, 4, { ...o, ...small, depthBuffer: true, samples: 4, resolveDepthBuffer: false });
    this.a = new T.WebGLRenderTarget(4, 4, o); this.b = new T.WebGLRenderTarget(4, 4, o); this.c = new T.WebGLRenderTarget(4, 4, o); this.d = new T.WebGLRenderTarget(4, 4, o);
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const AMT = 'uniform float focus,band,power;float amt(float y){return power*smoothstep(band,band+.42,abs(y-focus));}';
    this.u = { t: { value: null }, t2: { value: null }, t3: { value: null }, dir: { value: new T.Vector2() }, focus: { value: .45 }, band: { value: .13 }, power: { value: 1 }, exposure: { value: 1 }, tint: { value: new T.Color(1, 1, 1) }, sat: { value: 1.06 }, fadeK: { value: 0 }, time: { value: 0 } };
    const M = f => new T.ShaderMaterial({ uniforms: this.u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false });
    this.blur = M(`varying vec2 v;uniform sampler2D t;uniform vec2 dir;${AMT}
void main(){float k=amt(v.y);vec3 c=vec3(0);float w=0.;for(int i=-7;i<=7;i++){float x=float(i)/7.;vec2 p=v+dir*x*k;vec3 s=min(texture2D(t,p).rgb,vec3(6.));
float g=exp(-x*x*1.6)*(1.+min(dot(s,vec3(.33)),2.)*.9);c+=s*g;w+=g;}gl_FragColor=vec4(c/w,1.);}`);
    this.bright = M(`varying vec2 v;uniform sampler2D t;void main(){vec3 c=min(texture2D(t,v).rgb,vec3(5.));float l=dot(c,vec3(.3,.6,.1));gl_FragColor=vec4(c*smoothstep(.55,1.5,l),1.);}`);
    this.glow = M(`varying vec2 v;uniform sampler2D t;uniform vec2 dir;void main(){vec3 c=vec3(0);float w=0.;for(int i=-6;i<=6;i++){float x=float(i)/6.,g=exp(-x*x*2.);c+=texture2D(t,v+dir*x).rgb*g;w+=g;}gl_FragColor=vec4(c/w,1.);}`);
    this.out = M(`varying vec2 v;uniform sampler2D t,t2,t3;uniform float exposure,sat,fadeK,time;uniform vec3 tint;${AMT}
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){float k=amt(v.y);vec3 c=mix(texture2D(t,v).rgb,texture2D(t2,v).rgb,smoothstep(.0,.22,k));c+=texture2D(t3,v).rgb*.32;
c*=exposure*tint;c=film(c*.82);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(.022,.012,.02)*(1.-l);
vec2 q=v-.5;c*=1.-dot(q,q)*.62;c=mix(c,vec3(.1,.06,.045),fadeK);c=pow(max(c,0.),vec3(1./2.2));
c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/200.;gl_FragColor=vec4(c,1.);}`);
  }
  size(w, h) { this.main.setSize(w, h); const a = w >> 1, b = h >> 1; this.a.setSize(a, b); this.b.setSize(a, b); this.c.setSize(a >> 1, b >> 1); this.d.setSize(a >> 1, b >> 1); this.asp = w / h; }
  pass(m, src, dst, x = 0, y = 0) { this.u.t.value = src.texture; this.u.dir.value.set(x, y); this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r, R = .02; r.setRenderTarget(this.main); r.render(scene, camera);
    r.shadowMap.autoUpdate = false;
    if (this.u.power.value > .01) { this.pass(this.blur, this.main, this.a, R / this.asp, 0); this.pass(this.blur, this.a, this.b, 0, R); this.pass(this.blur, this.b, this.a, R * .6 / this.asp, R * .35); this.pass(this.blur, this.a, this.b, -R * .6 / this.asp, R * .35); }
    this.pass(this.bright, this.main, this.c); this.pass(this.glow, this.c, this.d, .035 / this.asp, 0); this.pass(this.glow, this.d, this.c, 0, .035);
    this.u.t2.value = this.b.texture; this.u.t3.value = this.c.texture; this.pass(this.out, this.main, null);
    r.shadowMap.autoUpdate = true;
  }
}

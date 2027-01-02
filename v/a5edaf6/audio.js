// Everything you hear is made here; there are no sound files.
import { snowy } from './season.js';
export class Audio {
  constructor() { this.on = false; this.music = true; this.sound = true; }
  // iPhones treat page audio as a ringtone-like extra and mute it with the silent switch. Asking for a
  // "playback" session, and keeping a silent track playing for older iOS, makes it behave like a music app.
  session() {
    const want = this.sound || this.music; try { if (navigator.audioSession) navigator.audioSession.type = want ? 'playback' : 'ambient'; } catch {}
    if (!this.hush) { const n = 8000, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), s = (o, t) => [...t].forEach((c, i) => b[o + i] = c.charCodeAt(0)); s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); const a = this.hush = document.createElement('audio'); a.loop = true; a.setAttribute('playsinline', ''); a.src = URL.createObjectURL(new Blob([b], { type: 'audio/wav' })); }
    if (want && this.hush.paused) this.hush.play()?.catch(() => {}); else if (!want) this.hush.pause();
  }
  wake() { if (this.ctx && this.ctx.state !== 'running' && !document.hidden) { this.ctx.resume()?.catch(() => {}); this.session(); } }   // on every tap: iOS can pause sound after a call or an app switch
  sleep() { this.ctx?.suspend(); this.hush?.pause(); }
  start() {
    this.session(); if (this.ctx) { this.wake(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(); c.resume(); this.on = true;
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.connect(c.destination);
    this.master = G(1.5, comp); this.sfx = G(this.sound ? 1 : 0, this.master); this.mus = G(this.music ? .55 : 0, this.master);
    const ir = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.8); }
    this.rev = c.createConvolver(); this.rev.buffer = ir; this.revM = G(.5, this.mus); const rs = G(.16, this.sfx); this.revS = c.createConvolver(); this.revS.buffer = ir; this.revS.connect(rs); this.rev.connect(this.revM);
    const nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this.nb = nb;
    const loop = (type, f, q, v) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = G(v, this.sfx); s.connect(b); b.connect(g); s.start(0, Math.random() * 2); return { g, b }; };
    // engine: two soft detuned tones through a low filter
    this.eng = G(0, this.sfx); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.connect(this.eng); this.osc = [['triangle', 58, .5], ['sine', 87, .35], ['triangle', 174, .16], ['sawtooth', 116, .07]].map(([t, f, v]) => { const o = c.createOscillator(); o.type = t; o.frequency.value = f; o.connect(G(v, lp)); o.start(); o.f0 = f; return o; });
    this.brush = loop('bandpass', 2300, .7, 0); const lfo = c.createOscillator(); lfo.frequency.value = 7; const lg = G(.012, this.brush.g.gain); lfo.connect(lg); lfo.start(); this.lfo = lfo;
    this.rust = loop('highpass', 3600, .4, 0); this.wind = loop('lowpass', 420, .3, .035); this.water = loop('bandpass', 900, .8, 0);
    this.nextBird = c.currentTime + (snowy ? 9 : 2); this.nextBar = c.currentTime + .6; this.bar = 0; this.r = 0;
  }
  tone(f, t, d, v, type = 'sine', to = this.sfx, wet = this.revS, f2) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.02, d * .3)); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g); g.connect(to); wet && g.connect(wet); o.start(t); o.stop(t + d + .05);
  }
  puff(t, d, v, f, type = 'lowpass') { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f * .35, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .03); g.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(b); b.connect(g); g.connect(this.sfx); g.connect(this.revS); s.start(t, Math.random() * 2, d + .1); }
  note(f, t, v) { // felt piano-ish
    const m = this.mus, r = this.rev; this.tone(f, t, 3.2, v, 'sine', m, r); this.tone(f * 2.001, t, 1.6, v * .22, 'sine', m, r); this.tone(f * 3.003, t, .5, v * .07, 'triangle', m, r); this.puffM(t, v); }
  puffM() {}
  // the snowy level: the same tune on a music box, an octave up, and now and then a robin, the one bird that sings through an English winter
  chime(f, t, v) { const m = this.mus, r = this.rev; this.tone(f * 2, t, 2.4, v * .62, 'sine', m, r); this.tone(f * 5.4, t, .28, v * .09, 'sine', m, r); this.tone(f, t, 2.8, v * .3, 'sine', m, r); }
  robin(t) { for (let i = 0, f = 4300 + Math.random() * 500, n = 6 + Math.random() * 5 | 0; i < n; i++) { const d = .06 + Math.random() * .12, g = f * (.72 + Math.random() * .4); this.tone(g, t, d, .006, 'sine', this.sfx, this.revS, g * (.82 + Math.random() * .3)); t += d + .02 + (Math.random() < .25 ? .14 : 0); } }
  do(name) {
    if (!this.ctx) return; const t = this.ctx.currentTime + .01;
    if (name === 'beep') { this.tone(587, t, .16, .16, 'triangle'); this.tone(784, t + .17, .24, .17, 'triangle'); }
    if (name === 'reply') { const a = 520 + Math.random() * 240; this.tone(a, t, .14, .05, 'sine', this.sfx, this.revS, a * 1.2); this.tone(a * 1.25, t + .15, .2, .05, 'sine', this.sfx, this.revS, a); }
    if (name === 'toot') { this.tone(392, t, .13, .07, 'triangle'); this.tone(392, t + .2, .16, .07, 'triangle'); }
    if (name.startsWith('chug')) { const v = +name.split(':')[1]; this.tone(74, t, .1, .13 * v, 'triangle', this.sfx, null, 52); this.puff(t, .09, .07 * v, 420); }   // one beat of a tractor's engine
    if (name === 'parp') { this.tone(247, t, .3, .07, 'triangle'); this.tone(311, t, .3, .05, 'triangle'); }
    if (name === 'woof') { this.tone(330, t, .11, .1, 'triangle', this.sfx, this.revS, 170); this.tone(350, t + .2, .12, .1, 'triangle', this.sfx, this.revS, 180); }
    if (name === 'mew') this.tone(620, t, .35, .04, 'triangle', this.sfx, this.revS, 480);
    if (name === 'quack') [0, .2, .46].forEach((d, i) => this.tone(360 - i * 22, t + d, .13, .045, 'sawtooth', this.sfx, this.revS, 235));
    // two sweepers meeting: a rubbery squeak at a touch, a spring let go at a knock, and a dropped tray with the spring still going at full tilt
    if (name.startsWith('bump')) { const k = +name.split(':')[1], far = Math.random() * .12 + .94;
      if (k < .28) { this.tone(620 * far, t, .09, .05 + k * .1, 'sine', this.sfx, this.revS, 940); this.tone(900 * far, t + .09, .1, .04 + k * .1, 'sine', this.sfx, this.revS, 560); this.puff(t, .06, .05, 700); }
      else { this.puff(t, .16, .1 + k * .16, 500); this.tone(110, t, .18, .12 + k * .14, 'triangle', this.sfx, null, 58); const n = k > .6 ? 6 : 3; for (let i = 0; i < n; i++) this.tone((210 + i * 34) * far, t + .04 + i * .095, .1, (.11 + k * .05) * (1 - i / (n + 1)), 'triangle', this.sfx, this.revS, (i % 2 ? 150 : 400) * far); }
      if (k > .6) { [523, 1187, 1741].forEach((f, i) => this.tone(f * far, t, .55 - i * .13, .05 - i * .012, 'triangle', this.sfx, this.revS)); [.3, .43, .53, .6, .65].forEach((d, i) => { this.tone(1500 - i * 90, t + d, .04, .035 - i * .005, 'square', this.sfx, this.revS); this.puff(t + d, .03, .05 - i * .007, 2400); }); } }
    if (name.startsWith('rub')) { const k = +name.split(':')[1], f = 700 + Math.random() * 260; this.tone(f, t, .2, .018 + k * .025, 'sine', this.sfx, this.revS, f * 1.35); }
    if (name === 'whump') { this.puff(t, .5, .32, 300); this.tone(90, t, .3, .22, 'sine', this.sfx, null, 45); }
    if (name === 'tip') { this.puff(t, 2.1, .2, 2600, 'bandpass'); this.puff(t + .5, 1.5, .28, 700); this.tone(150, t, .7, .05, 'triangle', this.sfx, null, 230); }
    // the car wash, about ten seconds: spray, rollers going round, a rinse, and bubbles popping here and there
    if (name === 'wash') { this.puff(t + .5, 3.4, .13, 5200, 'bandpass'); this.puff(t + 6.4, 2.6, .15, 6200, 'bandpass'); for (let i = 0; i < 22; i++) this.puff(t + 2.4 + i * .24, .3, .07 * Math.sin(Math.PI * (i + 1) / 23), 1100, 'bandpass'); this.tone(92, t + 1.2, 6.8, .05, 'triangle', this.sfx, null, 104); for (let i = 0; i < 16; i++) { const f = 700 + Math.random() * 800; this.tone(f, t + 1.5 + Math.random() * 6.5, .07, .03, 'sine', this.sfx, this.revS, f * 1.6); } }
    if (name === 'find') [659, 880, 1109].forEach((f, i) => this.tone(f, t + i * .11, .9, .08));
    if (name === 'lane') [880, 1175, 1480].forEach((f, i) => { this.tone(f, t + i * .13, 1.5 + i * .3, .055); this.tone(f * 2.76, t + i * .13, .35, .012); });   // a small rising bell in D, as the music is: a road or path finished
    if (name === 'done') [440, 554, 659, 880, 1109].forEach((f, i) => this.tone(f, t + i * .16, 1.8, .08));
    if (name === 'pop') { this.tone(260, t, .16, .16, 'sine', this.sfx, this.revS, 720); this.puff(t, .22, .1, 2400); }
    if (name === 'knock') { this.tone(190, t, .07, .13, 'triangle', this.sfx, this.revS, 110); this.puff(t, .05, .08, 1800); }   // a hollow plastic cone
    if (name === 'clunk') { this.tone(120, t, .16, .22, 'triangle', this.sfx, this.revS, 70); this.puff(t, .12, .12, 1200); }
    if (name === 'gurgle') { for (let i = 0; i < 11; i++) { const f = 330 - i * 15 + Math.random() * 90; this.tone(f, t + i * .13 + Math.random() * .05, .11, .07, 'sine', this.sfx, this.revS, f * 1.7); } this.puff(t, 1.7, .07, 900, 'bandpass'); }
    if (name === 'sticker') { this.puff(t, .06, .16, 1800); [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, t + .1 + i * .085, .7, .07)); this.tone(150, t + 1.55, .1, .16, 'triangle', this.sfx, this.revS, 90); }
    if (name === 'litter') { this.tone(1450, t, .07, .07, 'triangle', this.sfx, this.revS, 900); this.tone(1900, t + .07, .06, .05, 'triangle', this.sfx, this.revS, 1200); this.puff(t, .1, .08, 3200); }
    if (name === 'splash') { this.puff(t, .35, .12, 2600, 'bandpass'); this.puff(t + .06, .4, .06, 5000, 'highpass'); }
    if (name.startsWith('bell')) { const [, n, v] = name.split(':').map(Number); for (let i = 0; i < n; i++) for (const [f, k, d] of [[1, 1, 5], [2, .6, 3.4], [2.4, .35, 2.4], [3, .22, 1.8], [4.1, .12, 1]]) this.tone(233 * f, t + i * 2.1, d, .06 * k * v, 'sine'); }   // the church clock
    if (name === 'tap') this.tone(520, t, .07, .05);
  }
  frame(dt, s) { // s: speed 0..1, brush 0..1, leaves per frame, near water 0..1, dusk 0..1
    const c = this.ctx; if (!c || c.state !== 'running') return; const t = c.currentTime, k = .12;
    this.eng.gain.setTargetAtTime(s.engine * (.2 + .1 * s.speed), t, k); this.osc.forEach(o => o.frequency.setTargetAtTime(o.f0 * (1 + .32 * s.speed + .06 * s.brush), t, .25));
    this.brush.g.gain.setTargetAtTime(.034 * s.brush * s.engine, t, k); this.brush.b.frequency.setTargetAtTime(1900 + 900 * s.speed + s.kerb * 900, t, k); this.lfo.frequency.setTargetAtTime(5 + 5 * s.speed, t, k);
    this.r += (Math.min(1, s.leaves / 7) - this.r) * Math.min(1, dt * 9); this.rust.g.gain.setTargetAtTime(.075 * this.r, t, .05); this.water.g.gain.setTargetAtTime(.04 * s.water, t, .4);
    if (snowy && t > this.nextBird) { this.nextBird = t + 22 + Math.random() * 28; if (s.dusk < .9) this.robin(t); }
    if (!snowy && t > this.nextBird) { this.nextBird = t + 3 + Math.random() * 7; if (s.dusk < .75) { const f = 2300 + Math.random() * 1300, n = 2 + Math.random() * 4 | 0; for (let i = 0; i < n; i++) this.tone(f * (1 + (i % 2) * .16), t + i * .13, .1, .011, 'sine', this.sfx, this.revS, f * (.9 + Math.random() * .35)); }
      else if (Math.random() < .35) { this.tone(690, t, .5, .02, 'sine', this.sfx, this.revS, 640); this.tone(640, t + .9, .9, .02, 'sine', this.sfx, this.revS, 610); } }
    if (this.music && t > this.nextBar - .3) {
      const ch = [[38, 57, 61, 64, 66], [35, 57, 62, 66, 69], [43, 59, 62, 66, 69], [40, 55, 59, 62, 66], [42, 57, 61, 64, 69], [43, 57, 59, 62, 67], [45, 55, 59, 62, 64], [45, 57, 61, 64, 67]][this.bar++ % 8], f = m => 440 * 2 ** ((m - 69) / 12), b = this.nextBar, L = snowy ? 5.4 : 4.6;
      if (this.bar % 24 < 17 || this.bar < 17) { this.note(f(ch[0]), b, snowy ? .1 : .13); this.note(f(ch[0] + 12), b + .02, .06); const seq = [0, 1, 1.5, 2.5, 3, 3.5].filter(() => Math.random() < (snowy ? .5 : .62));
        seq.forEach((q, i) => { let m = ch[1 + (Math.random() * 4 | 0)]; if (Math.random() < .35) m += 12; this[snowy ? 'chime' : 'note'](f(m), b + q * L / 4 + Math.random() * .03, .05 + Math.random() * .035); }); }
      this.nextBar += L; if (this.nextBar < t) this.nextBar = t + 1;
    }
  }
  set(k, v) { this[k] = v; if (!this.ctx) return; this.session(); this.wake(); const g = k === 'music' ? this.mus : this.sfx; g.gain.setTargetAtTime(v ? (k === 'music' ? .55 : 1) : 0, this.ctx.currentTime, .15); }
}

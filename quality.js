// Lowers the picture's resolution on a phone whose graphics can't keep up, and only then.
// Slow frames alone don't prove that: Low Power Mode and some embedded pages hold every page to 30 frames a second, however simple the picture.
// So the first time frames run slow, it tries the lowest resolution for a moment. If that is no faster, something else sets the pace, and full sharpness comes back for good.
const SLOW = .0235, LOOK = 80, TRY = 30;
export class Quality {
  constructor(pr) { this.top = this.pr = pr; this.bar = SLOW; this.helps = false; this.trial = 0; this.reset(); }
  reset(skip = 0) { this.sum = this.n = 0; this.skip = skip; }
  set(pr) { const was = this.pr; this.pr = pr; this.reset(4); return pr !== was; }   // the first frames at a new size are slow in themselves
  // call with each frame's length in seconds. True when pr has changed
  frame(t) {
    if (t >= .2 || this.top <= 1) return false; if (this.skip > 0) { this.skip--; return false; }
    this.sum += t; if (++this.n < (this.trial ? TRY : LOOK)) return false;
    const avg = this.sum / this.n; this.reset();
    if (this.trial) { const before = this.trial; this.trial = 0; this.helps = avg < before * .85; if (!this.helps) this.bar = before * 1.3; return this.set(this.helps ? Math.max(1, this.top * .82) : this.top); }
    if (avg < .02) { this.bar = SLOW; return false; }                                  // up to full speed again, so the next slow spell is worth a look
    if (avg <= this.bar || this.pr <= 1) return false;
    if (this.helps) return this.set(Math.max(1, this.pr * .82));
    this.trial = avg; return this.set(1);
  }
}

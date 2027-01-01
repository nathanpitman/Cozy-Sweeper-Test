// Lowers the picture's resolution on a phone whose graphics can't keep up, and only then.
// Slow frames alone don't prove that: Low Power Mode and some embedded pages hold every page to 30 frames a second, however simple the picture.
// So the first time frames run slow, it tries the lowest resolution for a moment. If that is no faster, something else sets the pace, and full sharpness comes back for good.
// A slow moment can still fool it, so once a lowered picture has run at full speed for a while it goes back to full sharpness for another look, three times at most.
const SLOW = .0235, LOOK = 80, TRY = 30;
export class Quality {
  constructor(pr) { this.top = this.pr = pr; this.bar = SLOW; this.helps = false; this.trial = this.back = this.good = 0; this.wait = 10; this.goes = 3; this.reset(); }
  get idle() { return !this.trial && !this.back; }   // not in the middle of trying another sharpness
  reset(skip = 0) { this.sum = this.n = 0; this.skip = skip; }
  set(pr) { const was = this.pr; this.pr = pr; this.reset(4); return pr !== was; }   // the first frames at a new size are slow in themselves
  // call with each frame's length in seconds. True when pr has changed
  frame(t) {
    if (t >= .2 || this.top <= 1) return false; if (this.skip > 0) { this.skip--; return false; }
    this.sum += t; if (++this.n < (this.trial || this.back ? TRY : LOOK)) return false;
    const avg = this.sum / this.n, spent = this.sum; this.reset();
    if (this.trial) { const before = this.trial; this.trial = 0; this.helps = avg < before * .85; if (!this.helps) this.bar = before * 1.3; return this.set(this.helps ? Math.max(1, this.top * .82) : this.top); }
    if (this.back) { const was = this.back; this.back = 0; if (avg > SLOW) return this.set(was); this.helps = false; return false; }   // still too slow at full sharpness, or it was only a moment
    if (avg < .02) { this.bar = SLOW;                                                  // up to full speed again, so the next slow spell is worth a look
      if (this.pr >= this.top || !this.goes || (this.good += spent) < this.wait) return false; this.good = 0; this.wait *= 4; this.goes--; this.back = this.pr; return this.set(this.top); }
    if (avg <= this.bar || this.pr <= 1) return false;
    if (this.helps) return this.set(Math.max(1, this.pr * .82));
    this.trial = avg; return this.set(1);
  }
}

/** Tiny Web Audio sound-effect synth (no audio files needed, works offline). */
class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  muted = false;
  private last: Record<string, number> = {};

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.35;
  }
  private tone(f: number, dur: number, type: OscillatorType = "sine", vol = 0.4, slide = 0, delay = 0) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  private noise(dur: number, vol = 0.3, freq = 1200, delay = 0, q = 0.7) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const n = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }
  play(name: string) {
    if (this.muted || !this.ctx) return;
    const now = performance.now();
    if (now - (this.last[name] ?? 0) < 150) return;
    this.last[name] = now;
    switch (name) {
      case "click":
        this.tone(520, 0.08, "triangle", 0.3);
        break;
      case "select":
        this.tone(440, 0.1, "triangle", 0.3);
        this.tone(660, 0.14, "triangle", 0.3, 0, 0.07);
        break;
      case "good":
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.22, "triangle", 0.3, 0, i * 0.09));
        break;
      case "bad":
        this.tone(330, 0.25, "triangle", 0.3, -80);
        this.tone(262, 0.35, "triangle", 0.3, -60, 0.18);
        break;
      case "wind":
        this.noise(2.2, 0.22, 500, 0, 0.5);
        break;
      case "power":
        this.tone(180, 0.5, "sawtooth", 0.18, -120);
        this.noise(0.25, 0.2, 2500);
        break;
      case "bump":
        this.tone(120, 0.25, "sine", 0.5, -60);
        this.noise(0.2, 0.25, 300);
        break;
      case "skid":
        this.noise(0.9, 0.25, 2200, 0, 3);
        break;
      case "slip":
        this.tone(600, 0.3, "sine", 0.25, -400);
        this.noise(0.25, 0.15, 800);
        break;
      case "alarm":
        for (let i = 0; i < 6; i++) this.tone(i % 2 ? 880 : 1100, 0.14, "square", 0.12, 0, i * 0.18);
        break;
      case "siren":
        for (let i = 0; i < 3; i++) {
          this.tone(620, 0.4, "sawtooth", 0.08, 300, i * 0.8);
          this.tone(920, 0.4, "sawtooth", 0.08, -300, i * 0.8 + 0.4);
        }
        break;
      case "zap":
        this.noise(0.5, 0.35, 3500, 0, 1.2);
        this.tone(90, 0.3, "sawtooth", 0.2, 200);
        break;
      case "ping":
        this.tone(1320, 0.12, "sine", 0.3);
        this.tone(1760, 0.16, "sine", 0.3, 0, 0.1);
        break;
      case "birds":
        for (let i = 0; i < 5; i++) this.tone(2200 + Math.random() * 900, 0.08, "sine", 0.1, 600, i * 0.18);
        break;
      case "cheer":
        [523, 659, 784, 988, 1175].forEach((f, i) => this.tone(f, 0.3, "triangle", 0.25, 0, i * 0.08));
        break;
      case "fanfare":
        [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, "triangle", 0.3, 0, i * 0.14));
        break;
      case "whoosh":
        this.noise(0.5, 0.15, 900, 0, 0.6);
        break;
    }
  }
}
export const sfx = new Sfx();

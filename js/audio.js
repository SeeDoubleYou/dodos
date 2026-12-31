import { clamp, pick, rand, store } from './utils.js';

/** All sound is synthesized. Dodos are sawtooth throats behind two moving formant filters. */
export const audio = {
  ctx: null,
  muted: store.get('muted', false),
  musicOn: store.get('music', true),
  beat: 0,
  next: 0,
  voices: 0,

  start() {
    if (this.ctx) return void this.ctx.resume();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const x = (this.ctx = new AC());
    this.master = x.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(x.createDynamicsCompressor()).connect(x.destination);
    this.fx = x.createGain();
    this.fx.gain.value = 0.7;
    this.fx.connect(this.master);
    this.music = x.createGain();
    this.music.gain.value = this.musicOn ? 0.3 : 0;
    this.music.connect(this.master);
    this.noiseBuffer = x.createBuffer(1, x.sampleRate, x.sampleRate);
    const d = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.next = x.currentTime + 0.1;
    setInterval(() => this.schedule(), 50);
  },
  toggleMute() {
    this.muted = !this.muted;
    store.set('muted', this.muted);
    if (this.ctx) this.master.gain.value = this.muted ? 0 : 0.8;
  },
  toggleMusic() {
    this.musicOn = !this.musicOn;
    store.set('music', this.musicOn);
    if (this.ctx) this.music.gain.value = this.musicOn ? 0.3 : 0;
  },

  tone(f, dur, { type = 'sine', vol = 0.2, to, at = 0, bus = this.fx } = {}) {
    if (!this.ctx) return;
    const t = Math.max(this.ctx.currentTime, at),
      o = this.ctx.createOscillator(),
      g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  },
  noise(dur, { vol = 0.2, cut = 1000, type = 'lowpass', at = 0, bus = this.fx } = {}) {
    if (!this.ctx) return;
    const t = Math.max(this.ctx.currentTime, at),
      n = this.ctx.createBufferSource(),
      f = this.ctx.createBiquadFilter(),
      g = this.ctx.createGain();
    n.buffer = this.noiseBuffer;
    f.type = type;
    f.frequency.value = cut;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    n.connect(f).connect(g).connect(bus);
    n.start(t, Math.random() * 0.5, dur + 0.02);
  },

  /** A dodo voice. `notes` is a list of [time, pitch], from start to end. */
  squawk(notes, { vol = 0.3, wobble = 30, rate = 17, bright = 1 } = {}) {
    if (!this.ctx || this.voices > 5) return;
    this.voices++;
    const x = this.ctx,
      t = x.currentTime,
      end = notes.at(-1)[0],
      throat = x.createOscillator(),
      shake = x.createOscillator(),
      depth = x.createGain(),
      out = x.createGain(),
      size = rand(0.85, 1.25); // every dodo is a slightly different instrument
    throat.type = 'sawtooth';
    notes.forEach(([at, f], i) =>
      i
        ? throat.frequency.exponentialRampToValueAtTime(f * size, t + at)
        : throat.frequency.setValueAtTime(f * size, t),
    );
    shake.frequency.value = rate;
    depth.gain.value = wobble;
    shake.connect(depth).connect(throat.frequency);
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(vol, t + 0.03);
    out.gain.setValueAtTime(vol, t + end * 0.7);
    out.gain.exponentialRampToValueAtTime(0.001, t + end);
    for (const [from, to, q] of [
      [700, 1250, 5],
      [1900, 2700, 8],
    ]) {
      const f = x.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(from * size * bright, t);
      f.frequency.linearRampToValueAtTime(to * size * bright, t + end * 0.35);
      f.frequency.linearRampToValueAtTime(from * size * bright, t + end);
      throat.connect(f).connect(out);
    }
    out.connect(this.fx);
    throat.start(t);
    shake.start(t);
    throat.stop(t + end + 0.05);
    shake.stop(t + end + 0.05);
    throat.onended = () => this.voices--;
  },

  /** Sounds for the events of the game rules. */
  play({ type, step = 0, tool }) {
    if (!this.ctx) return;
    const f = pick([1, 1.12, 1.25]);
    const sounds = {
      launch: () => {
        this.noise(0.25, { vol: 0.35, cut: 900 });
        // The long scream: up in terror, then fading into the distance
        this.squawk(
          [
            [0, 420],
            [0.18, 980 * f],
            [0.55, 860 * f],
            [1.5, 300],
          ],
          { vol: 0.42, wobble: 70, rate: 23, bright: 1.15 },
        );
      },
      bounce: () => {
        this.tone(130, 0.35, { type: 'triangle', to: 420, vol: 0.35 });
        this.squawk(
          [
            [0, 380],
            [0.12, 640 * f],
            [0.3, 470],
          ],
          { vol: 0.2 },
        );
      },
      spawn: () =>
        this.squawk(
          [
            [0, 300 * f],
            [0.07, 430 * f],
            [0.16, 280],
          ],
          { vol: 0.13 },
        ),
      splat: () => {
        this.noise(0.22, { vol: 0.5, cut: 500 });
        this.tone(190, 0.3, { type: 'square', to: 50, vol: 0.12 });
        this.squawk(
          [
            [0, 520],
            [0.25, 180],
          ],
          { vol: 0.22, wobble: 12 },
        );
      },
      nuke: () =>
        [0, 0.25, 0.5, 0.75, 1, 1.25].forEach((d) =>
          this.tone(880, 0.09, { type: 'square', vol: 0.08, at: this.ctx.currentTime + d }),
        ),
      pop: () => {
        this.noise(0.3, { vol: 0.4, cut: 1400 });
        this.tone(420 * f, 0.22, { type: 'triangle', to: 70, vol: 0.3 });
        this.squawk(
          [
            [0, 700 * f],
            [0.14, 260],
          ],
          { vol: 0.15 },
        );
      },
      drown: () =>
        [0, 0.12, 0.22, 0.36].forEach((d, i) =>
          this.tone(220 + i * 70, 0.12, {
            to: 520 + i * 90,
            vol: 0.2,
            at: this.ctx.currentTime + d,
          }),
        ),
      home: () => {
        [523, 659, 784].forEach((n, i) =>
          this.tone(n, 0.22, { type: 'triangle', vol: 0.14, at: this.ctx.currentTime + i * 0.07 }),
        );
        this.squawk(
          [
            [0, 420 * f],
            [0.09, 600 * f],
            [0.2, 520 * f],
          ],
          { vol: 0.12 },
        );
      },
      dig: () => this.noise(0.1, { vol: 0.2, cut: rand(500, 1100), type: 'bandpass' }),
      brick: () => this.tone(260 * 2 ** (step / 12), 0.1, { type: 'triangle', vol: 0.25 }),
      shrug: () =>
        this.squawk(
          [
            [0, 330],
            [0.12, 300],
            [0.32, 420],
          ],
          { vol: 0.2, wobble: 8 },
        ),
      assign: () =>
        this.squawk(
          [
            [0, 350 * f],
            [0.08, 520 * f],
            [0.14, 440 * f],
          ],
          { vol: 0.17 },
        ),
      release: () =>
        this.squawk(
          [
            [0, 520],
            [0.1, 380],
          ],
          { vol: 0.17 },
        ),
      place: () => {
        this.noise(0.12, { vol: 0.3, cut: 700 });
        this.tone(tool === 'port' ? 660 : 160, 0.18, {
          type: 'triangle',
          to: tool === 'port' ? 990 : 110,
          vol: 0.25,
        });
      },
      port: () => this.tone(300, 0.35, { to: 1500, vol: 0.16 }),
      portOut: () => this.tone(1400, 0.3, { to: 320, vol: 0.13 }),
      creak: () => this.tone(95, 0.4, { type: 'sawtooth', to: 150, vol: 0.09 }),
      bonk: () => this.tone(230, 0.12, { type: 'square', to: 120, vol: 0.14 }),
      nope: () => this.tone(170, 0.16, { type: 'square', to: 140, vol: 0.1 }),
      won: () =>
        [392, 523, 659, 784, 1047].forEach((n, i) =>
          this.tone(n, 0.4, { type: 'triangle', vol: 0.22, at: this.ctx.currentTime + i * 0.11 }),
        ),
      lost: () =>
        [330, 311, 294, 220].forEach((n, i) =>
          this.tone(n, 0.42, { type: 'sawtooth', vol: 0.09, at: this.ctx.currentTime + i * 0.26 }),
        ),
    };
    sounds[type]?.();
  },

  /** A wobbly little oompah march. */
  schedule() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime,
      step = 0.19;
    if (this.next < now) this.next = now + 0.05;
    while (this.next < now + 0.2) {
      const i = this.beat++ % 64,
        bar = i >> 3,
        root = [0, 0, 5, 0, 7, 5, 0, 7][bar],
        hz = (n) => 130.8 * 2 ** (n / 12),
        o = { at: this.next, bus: this.music };
      if (i % 4 === 0)
        this.tone(hz(root - (i % 8 ? 5 : 12)), 0.26, { ...o, type: 'triangle', vol: 0.5 });
      if (i % 4 === 2)
        for (const n of [4, 7, 12])
          this.tone(hz(root + n), 0.09, { ...o, type: 'square', vol: 0.05 });
      const tune = [
        12,
        null,
        16,
        19,
        null,
        21,
        19,
        null,
        16,
        null,
        14,
        12,
        null,
        null,
        7,
        null,
        17,
        null,
        21,
        24,
        null,
        21,
        17,
        null,
        16,
        14,
        12,
        null,
        16,
        null,
        null,
        null,
      ];
      const n = tune[clamp(i % 32, 0, 31)];
      if (n !== null)
        this.tone(hz(n + (i >= 32 && bar === 4 ? 2 : 0)), 0.2, {
          ...o,
          type: 'triangle',
          vol: 0.22,
          to: hz(n) * 1.015,
        });
      if (i % 2) this.noise(0.03, { ...o, vol: 0.06, cut: 5000, type: 'highpass' });
      this.next += step * (i % 2 ? 0.85 : 1.15);
    }
  },
};

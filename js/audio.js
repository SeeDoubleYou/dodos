import { BREEDS, breedOf } from './breeds.js';
import { clamp, pick, rand, store } from './utils.js';

/** The dodos talk. Every voice in breeds.js has every word, in sounds/<voice>-<word>.mp3. */
const VOICES = ['squeaky', 'dopey'];
const WORDS = ['okay', 'huh', 'whoa', 'yippee', 'oof', 'bwak', 'uhoh'];

const VOLUME = { music: 0.3, sounds: 0.7 };

// Fetched right away, because the first word may be asked for with the first click
const recordings = VOICES.flatMap((voice) =>
  WORDS.map((word) => {
    const name = `${voice}-${word}`,
      data = fetch(new URL(`../sounds/${name}.mp3`, import.meta.url)).then((r) => r.arrayBuffer());
    data.catch(() => {}); // handled when decoding
    return [name, data];
  }),
);

/** Music, effects, and a flock of birds with very small vocabularies. */
export const audio = {
  ctx: null,
  /** What the player wants to hear: `music`, and `sounds` for the dodos and everything they do. */
  on: { music: store.get('music', true), sounds: store.get('sounds', true) },
  beat: 0,
  next: 0,
  speaking: [],
  words: {},
  loaded: false,

  start() {
    if (this.ctx) return void this.ctx.resume();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const x = (this.ctx = new AC());
    this.master = x.createGain();
    this.master.gain.value = 0.8;
    this.master.connect(x.createDynamicsCompressor()).connect(x.destination);
    this.fx = x.createGain();
    this.fx.gain.value = this.on.sounds ? VOLUME.sounds : 0;
    this.fx.connect(this.master);
    this.music = x.createGain();
    this.music.gain.value = this.on.music ? VOLUME.music : 0;
    this.music.connect(this.master);
    this.noiseBuffer = x.createBuffer(1, x.sampleRate, x.sampleRate);
    const d = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.loading = this.loadVoices();
    this.next = x.currentTime + 0.1;
    setInterval(() => this.schedule(), 50);
  },
  toggle(part) {
    const on = (this.on[part] = !this.on[part]);
    store.set(part, on);
    if (!this.ctx) return;
    const bus = part === 'music' ? this.music : this.fx;
    bus.gain.value = on ? VOLUME[part] : 0;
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

  /** Decode the recordings. A voice that fails to load just stays silent. */
  async loadVoices() {
    await Promise.all(
      recordings.map(async ([name, data]) => {
        try {
          this.words[name] = await this.ctx.decodeAudioData(await data);
        } catch {
          /* no voice, no words */
        }
      }),
    );
    this.loaded = true;
  },

  /**
   * Dodo `id` says a word in the voice of its breed. Words stay short and dry: no pitch
   * slides, no echo, and never more than two dodos at once. `chatter` is dropped when
   * others are talking; anything else interrupts the dodo that has talked longest.
   */
  say(word, id, options = {}) {
    if (!this.loaded) return void this.loading.then(() => this.say(word, id, options));
    const { vol = 0.6, chatter = false } = options,
      breed = breedOf(id ?? Math.floor(rand(BREEDS.length))),
      buffer = this.words[`${breed.voice}-${word}`];
    if (!buffer || (chatter && this.speaking.length)) return;
    const x = this.ctx,
      t = x.currentTime,
      s = x.createBufferSource(),
      g = x.createGain();
    if (this.speaking.length > 1) {
      const quiet = this.speaking.shift();
      quiet.g.gain.setTargetAtTime(0, t, 0.01);
      quiet.s.stop(t + 0.05);
    }
    s.buffer = buffer;
    s.playbackRate.value = breed.pitch * rand(0.96, 1.05);
    g.gain.value = vol;
    s.connect(g).connect(this.fx);
    s.start(t);
    const entry = { s, g };
    this.speaking.push(entry);
    s.onended = () => (this.speaking = this.speaking.filter((e) => e !== entry));
  },

  /** Sounds for the events of the game rules. */
  play({ type, step = 0, tool, id, kind }) {
    if (!this.ctx) return;
    const f = pick([1, 1.12, 1.25]);
    const sounds = {
      launch: () => {
        this.noise(0.25, { vol: 0.35, cut: 900 });
        this.say('whoa', id, { vol: 0.8 });
      },
      bounce: () => {
        this.tone(130, 0.35, { type: 'triangle', to: 420, vol: 0.35 });
        this.say('bwak', id, { chatter: true });
      },
      spawn: () => this.say('bwak', id, { vol: 0.35, chatter: true }),
      splat: () => {
        this.noise(0.22, { vol: 0.5, cut: 500 });
        this.tone(190, 0.3, { type: 'square', to: 50, vol: 0.12 });
        this.say('oof', id, { vol: 0.7 });
      },
      nuke: () => {
        [0, 0.25, 0.5, 0.75, 1, 1.25].forEach((d) =>
          this.tone(880, 0.09, { type: 'square', vol: 0.08, at: this.ctx.currentTime + d }),
        );
        this.say('uhoh', id, { vol: 0.8 });
      },
      pop: () => {
        this.noise(0.3, { vol: 0.4, cut: 1400 });
        this.tone(420 * f, 0.22, { type: 'triangle', to: 70, vol: 0.3 });
        this.say('oof', id, { vol: 0.5, chatter: true });
      },
      drown: () => {
        [0, 0.12, 0.22, 0.36].forEach((d, i) =>
          this.tone(220 + i * 70, 0.12, {
            to: 520 + i * 90,
            vol: 0.2,
            at: this.ctx.currentTime + d,
          }),
        );
        this.say('uhoh', id);
      },
      home: () => {
        [523, 659, 784].forEach((n, i) =>
          this.tone(n, 0.22, { type: 'triangle', vol: 0.14, at: this.ctx.currentTime + i * 0.07 }),
        );
        this.say('yippee', id, { vol: 0.45, chatter: true });
      },
      dig: () => this.noise(0.1, { vol: 0.2, cut: rand(500, 1100), type: 'bandpass' }),
      brick: () => this.tone(260 * 2 ** (step / 12), 0.1, { type: 'triangle', vol: 0.25 }),
      shrug: () => this.say('huh', id, { vol: 0.8 }),
      assign: () => this.say('okay', id),
      release: () => this.say('huh', id),
      place: () => {
        this.noise(0.12, { vol: 0.3, cut: 700 });
        this.tone(tool === 'port' ? 660 : 160, 0.18, {
          type: 'triangle',
          to: tool === 'port' ? 990 : 110,
          vol: 0.25,
        });
      },
      hop: () => this.tone(240, 0.18, { type: 'triangle', to: 560, vol: 0.2 }),
      port: () => this.tone(300, 0.35, { to: 1500, vol: 0.16 }),
      portOut: () => this.tone(1400, 0.3, { to: 320, vol: 0.13 }),
      creak: () => this.tone(95, 0.4, { type: 'sawtooth', to: 150, vol: 0.09 }),
      bonk: () => this.tone(230, 0.12, { type: 'square', to: 120, vol: 0.14 }),
      reject: () =>
        ({
          mud: () =>
            [0, 0.16, 0.34, 0.6].forEach((d, i) =>
              this.tone(300 - i * 55, 0.14, {
                to: 130 - i * 18,
                vol: 0.2,
                at: this.ctx.currentTime + d,
              }),
            ),
          ice: () => this.tone(1250, 0.55, { to: 260, vol: 0.14 }),
          brambles: () => {
            this.noise(0.08, { vol: 0.35, cut: 2600 });
            this.tone(520, 0.6, { type: 'sawtooth', to: 110, vol: 0.06 });
          },
          mushrooms: () =>
            [0, 0.3, 0.58].forEach((d, i) =>
              this.tone(170 + i * 60, 0.2, {
                type: 'triangle',
                to: 420 + i * 90,
                vol: 0.25 - i * 0.05,
                at: this.ctx.currentTime + d,
              }),
            ),
        })[kind](),
      tick: () => this.tone(880, 0.07, { type: 'square', vol: 0.1 }),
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

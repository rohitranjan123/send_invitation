/**
 * A small offline synthesiser for original background music.
 *
 * Everything is computed from maths (Karplus-Strong strings, additive and FM
 * tones, filtered noise drums), so the output is owned outright: no samples,
 * no third-party recordings. Works in seconds and float32 stereo at 44.1 kHz.
 */

export const SR = 44100;

export class Mix {
  constructor(seconds) {
    this.length = Math.ceil(seconds * SR);
    this.L = new Float32Array(this.length);
    this.R = new Float32Array(this.length);
    this.send = new Float32Array(this.length); // reverb bus (mono)
  }
  /** Add a mono buffer at `t` seconds with pan (-1..1), gain and reverb send. */
  add(buf, t, { pan = 0, gain = 1, reverb = 0.2 } = {}) {
    const start = Math.floor(t * SR);
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
    const end = Math.min(buf.length, this.length - start);
    for (let i = 0; i < end; i++) {
      const v = buf[i];
      const j = start + i;
      if (j < 0) continue;
      this.L[j] += v * gl;
      this.R[j] += v * gr;
      this.send[j] += v * gain * reverb;
    }
  }
}

/* ------------------------------ helpers ------------------------------ */

export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

/** Deterministic noise source, so a seed always renders the same track. */
export function noiseGen(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 4294967296) * 2 - 1;
  };
}

function env(i, n, attack, release) {
  const a = Math.min(1, i / Math.max(1, attack * SR));
  const r = Math.min(1, (n - i) / Math.max(1, release * SR));
  return Math.min(a, r);
}

/* ------------------------------ strings ------------------------------ */

/**
 * Karplus-Strong plucked string with a fractional delay line.
 * t60: seconds to decay by 60 dB. bright: 0..1 brightness of the pluck.
 * buzz: jawari-style rattle (sitar, tanpura).
 */
export function pluck(freq, dur, { t60 = 2, bright = 0.6, buzz = 0, amp = 0.5, seed = 7 } = {}) {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  const N = SR / freq;
  const size = Math.ceil(N) + 4;
  const line = new Float32Array(size);
  const rnd = noiseGen(seed + Math.round(freq * 13));
  let prev = 0;
  for (let i = 0; i < size; i++) {
    prev = bright * rnd() + (1 - bright) * prev;
    line[i] = prev;
  }
  const g = 10 ** (-3 / (t60 * freq));
  let w = 0;
  let last = 0;
  for (let i = 0; i < n; i++) {
    let r = w - N;
    while (r < 0) r += size;
    const i0 = Math.floor(r);
    const fr = r - i0;
    const y = line[i0 % size] * (1 - fr) + line[(i0 + 1) % size] * fr;
    const next = g * 0.5 * (y + last);
    last = y;
    line[w % size] = next;
    w++;
    let v = y;
    if (buzz) v = v + buzz * Math.tanh(v * 6) * 0.4;
    out[i] = v * amp;
  }
  // Short fade to avoid clicks at the cut
  for (let i = Math.max(0, n - 200); i < n; i++) out[i] *= (n - i) / 200;
  return out;
}

/** Santoor: a bright, quick double-strike of two slightly detuned strings. */
export function santoor(freq, dur, opts = {}) {
  const a = pluck(freq, dur, { t60: 1.4, bright: 0.9, amp: 0.35, ...opts });
  const b = pluck(freq * 1.003, dur, { t60: 1.2, bright: 0.85, amp: 0.3, seed: 99 });
  for (let i = 0; i < a.length; i++) a[i] += b[i];
  return a;
}

/* ------------------------------ wind voices ------------------------------ */

/**
 * A continuous, legato melodic voice (bansuri flute or shehnai). Notes glide
 * into each other (meend), get vibrato after the attack, and breathe.
 * notes: [{ t, dur, midi }] with t relative to the phrase start.
 */
export function windVoice(notes, kind = "flute", { amp = 0.3, seed = 3 } = {}) {
  const total = Math.max(...notes.map((x) => x.t + x.dur)) + 0.4;
  const n = Math.ceil(total * SR);
  const out = new Float32Array(n);
  const rnd = noiseGen(seed);
  const harmonics =
    kind === "shehnai"
      ? (f) =>
          Array.from({ length: 14 }, (_, k) => {
            const hf = f * (k + 1);
            if (hf > 9000) return 0;
            const formant = Math.exp(-(((hf - 1150) / 420) ** 2)) + 0.7 * Math.exp(-(((hf - 2600) / 700) ** 2));
            return (0.25 / (k + 1) + formant) * (k % 2 === 0 ? 1 : 0.8);
          })
      : () => [1, 0.22, 0.08, 0.03];
  let phase = 0;
  let f = mtof(notes[0].midi);
  let bpLow = 0;
  let bpBand = 0;
  let amps = harmonics(f);
  let ni = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    while (ni < notes.length - 1 && t >= notes[ni + 1].t) ni++;
    const note = notes[ni];
    const target = mtof(note.midi);
    const glide = kind === "shehnai" ? 0.0016 : 0.0022;
    f += (target - f) * glide;
    const since = t - note.t;
    const vib = 1 + Math.min(1, Math.max(0, (since - 0.25) / 0.4)) * (kind === "shehnai" ? 0.006 : 0.004) * Math.sin(2 * Math.PI * 5.4 * t);
    const ff = f * vib;
    phase += (2 * Math.PI * ff) / SR;
    if (i % 256 === 0) amps = harmonics(ff);
    let v = 0;
    for (let k = 0; k < amps.length; k++) if (amps[k]) v += amps[k] * Math.sin((k + 1) * phase);
    // Amplitude: swell into each note, soften gaps between detached notes
    const nextGap = ni < notes.length - 1 ? notes[ni + 1].t - (note.t + note.dur) : 1;
    const inNote = since <= note.dur;
    let e = inNote ? Math.min(1, since / 0.06) : Math.max(0, 1 - (since - note.dur) / 0.12);
    if (nextGap < 0.05) e = Math.max(e, 0.85);
    // Breath noise around the fundamental (flute) or reed buzz (shehnai)
    const fc = Math.min(0.9, (2 * Math.PI * ff) / SR);
    bpLow += fc * bpBand;
    bpBand += fc * (rnd() - bpLow - 0.3 * bpBand);
    const breath = kind === "flute" ? 0.35 * bpBand : 0.08 * rnd();
    out[i] = (v * (kind === "shehnai" ? 0.22 : 1) + breath) * e * amp;
  }
  return out;
}

/* ------------------------------ keys and bells ------------------------------ */

/** FM electric piano. */
export function epiano(freq, dur, { amp = 0.25 } = {}) {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const index = 1.8 * Math.exp(-t * 2.5) + 0.25;
    const tine = 0.15 * Math.exp(-t * 30) * Math.sin(2 * Math.PI * freq * 14 * t);
    const v = Math.sin(2 * Math.PI * freq * t + index * Math.sin(2 * Math.PI * freq * t)) + tine;
    out[i] = v * Math.exp(-t * 1.1) * Math.min(1, t / 0.003) * env(i, n, 0.002, 0.08) * amp;
  }
  return out;
}

/** Glockenspiel / music box. */
export function glock(freq, dur = 1.6, { amp = 0.22 } = {}) {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  const partials = [[1, 1, 1.6], [2.76, 0.35, 3.5], [5.4, 0.15, 7], [8.93, 0.06, 10]];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    for (const [m, a, d] of partials) v += a * Math.exp(-t * d) * Math.sin(2 * Math.PI * freq * m * t);
    out[i] = v * Math.min(1, t / 0.001) * env(i, n, 0.001, 0.05) * amp;
  }
  return out;
}

/** Temple bell: inharmonic partials with slow beating. */
export function bell(freq, dur = 4, { amp = 0.18 } = {}) {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  const partials = [[0.5, 0.4, 0.5], [1, 1, 0.8], [1.19, 0.5, 1], [1.56, 0.4, 1.3], [2, 0.3, 1.6], [2.74, 0.2, 2.2], [3.76, 0.1, 3]];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    for (const [m, a, d] of partials) v += a * Math.exp(-t * d) * Math.sin(2 * Math.PI * freq * m * t + 0.3 * Math.sin(2 * Math.PI * 1.7 * t));
    out[i] = v * Math.min(1, t / 0.002) * env(i, n, 0.001, 0.2) * amp;
  }
  return out;
}

/** Soft pad chord from detuned saws through a lowpass. */
export function pad(freqs, dur, { amp = 0.08, cutoff = 1400, attack = 0.8, release = 1.2 } = {}) {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  const phases = freqs.flatMap((f, i) => [0.997, 1, 1.004].map((d, j) => ({ f: f * d, p: ((i * 3 + j) * 0.377) % 1 })));
  const k = 1 - Math.exp((-2 * Math.PI * cutoff) / SR);
  let lp = 0;
  let lp2 = 0;
  for (let i = 0; i < n; i++) {
    let v = 0;
    for (const o of phases) {
      o.p += o.f / SR;
      if (o.p >= 1) o.p -= 1;
      v += 2 * o.p - 1;
    }
    lp += k * (v - lp);
    lp2 += k * (lp - lp2);
    out[i] = (lp2 / phases.length) * env(i, n, attack, release) * amp * 3;
  }
  return out;
}

/** Round sub-bass note. */
export function bass(freq, dur, { amp = 0.35 } = {}) {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    out[i] = (Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(4 * Math.PI * freq * t)) * env(i, n, 0.01, 0.08) * Math.exp(-t * 1.2) * amp;
  }
  return out;
}

/* ------------------------------ percussion ------------------------------ */

function drum(dur, fn) {
  const n = Math.ceil(dur * SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = fn(i / SR, i) * env(i, n, 0.0005, 0.02);
  return out;
}

/**
 * Tabla strokes. `sa` is the dayan's tuning in Hz.
 * na/ta: ringing rim stroke, tin: open soft ring, ti/te: dry slap,
 * ge: bayan bass with an upward pitch bend, ka: dry bayan slap,
 * dha/dhin: combined strokes.
 */
export function tabla(stroke, sa = 280, seed = 5) {
  const rnd = noiseGen(seed);
  const dayan = (ring, bright) =>
    drum(ring + 0.05, (t) => {
      const e = Math.exp(-t / (ring / 4));
      return (
        e * (Math.sin(2 * Math.PI * sa * t) + bright * 0.5 * Math.sin(2 * Math.PI * sa * 2 * t) + bright * 0.3 * Math.sin(2 * Math.PI * sa * 3.02 * t)) +
        Math.exp(-t * 400) * rnd() * 0.5
      );
    });
  const ge = () =>
    drum(0.7, (t) => {
      const f = 75 + 35 * Math.min(1, t / 0.25);
      return Math.exp(-t * 6) * Math.sin(2 * Math.PI * f * t) * 0.85 + Math.exp(-t * 200) * rnd() * 0.25;
    });
  const slap = (hp) => drum(0.08, (t) => Math.exp(-t * (hp ? 90 : 60)) * rnd() * (hp ? 0.6 : 0.8));
  const mixIn = (a, b) => {
    const out = new Float32Array(Math.max(a.length, b.length));
    for (let i = 0; i < out.length; i++) out[i] = (a[i] ?? 0) + (b[i] ?? 0);
    return out;
  };
  switch (stroke) {
    case "na":
    case "ta":
      return dayan(0.35, 1);
    case "tin":
      return dayan(0.6, 0.5);
    case "ti":
    case "te":
    case "re":
      return slap(true);
    case "ge":
      return ge();
    case "ka":
    case "ke":
      return slap(false);
    case "dha":
      return mixIn(dayan(0.35, 1), ge());
    case "dhin":
    case "dhi":
      return mixIn(dayan(0.6, 0.5), ge());
    default:
      return new Float32Array(1);
  }
}

/** Dhol: "dagga" bass boom and "tilli" stick crack. */
export function dhol(stroke, seed = 9) {
  const rnd = noiseGen(seed);
  if (stroke === "D") {
    return drum(0.5, (t) => {
      const f = 62 + 40 * Math.exp(-t * 25);
      return Math.exp(-t * 6) * Math.sin(2 * Math.PI * f * t) * 1.5 + Math.exp(-t * 80) * rnd() * 0.4;
    });
  }
  let bp = 0;
  let lp = 0;
  return drum(0.12, (t) => {
    const x = rnd();
    lp += 0.3 * (x - lp);
    bp = x - lp;
    return Math.exp(-t * 45) * (bp * 0.9 + 0.5 * Math.sin(2 * Math.PI * 420 * t));
  });
}

export function kick() {
  return drum(0.4, (t) => Math.sin(2 * Math.PI * (45 + 80 * Math.exp(-t * 30)) * t) * Math.exp(-t * 7) * 1.2);
}
export function hat(open = false, seed = 11) {
  const rnd = noiseGen(seed);
  let prev = 0;
  return drum(open ? 0.25 : 0.06, (t) => {
    const x = rnd();
    const hp = x - prev;
    prev = x;
    return hp * Math.exp(-t * (open ? 14 : 70)) * 0.5;
  });
}
export function clap(seed = 13) {
  const rnd = noiseGen(seed);
  return drum(0.25, (t) => {
    const bursts = [0, 0.011, 0.022, 0.034].reduce((s, o) => s + (t >= o ? Math.exp(-(t - o) * (o === 0.034 ? 18 : 220)) : 0), 0);
    return rnd() * bursts * 0.5;
  });
}
export function shaker(seed = 17) {
  const rnd = noiseGen(seed);
  let prev = 0;
  return drum(0.09, (t) => {
    const x = rnd();
    const hp = x - prev;
    prev = x;
    return hp * Math.sin(Math.PI * Math.min(1, t / 0.09)) * 0.35;
  });
}

/* ------------------------------ master ------------------------------ */

/** Freeverb-style stereo reverb of the send bus, then soft-clip and normalise. */
export function master(mix, { wet = 0.28, room = 0.84, fadeOut = 3 } = {}) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const aps = [556, 441, 341, 225];
  const process = (spread) => {
    const out = new Float32Array(mix.length);
    const cs = combs.map((d) => ({ buf: new Float32Array(d + spread), i: 0, store: 0 }));
    const as = aps.map((d) => ({ buf: new Float32Array(d + spread), i: 0 }));
    for (let n = 0; n < mix.length; n++) {
      const x = mix.send[n] * 0.015;
      let y = 0;
      for (const c of cs) {
        const o = c.buf[c.i];
        c.store = o * 0.8 + c.store * 0.2;
        c.buf[c.i] = x + c.store * room;
        c.i = (c.i + 1) % c.buf.length;
        y += o;
      }
      for (const a of as) {
        const o = a.buf[a.i];
        const v = -y + o;
        a.buf[a.i] = y + o * 0.5;
        a.i = (a.i + 1) % a.buf.length;
        y = v;
      }
      out[n] = y;
    }
    return out;
  };
  const wl = process(0);
  const wr = process(23);
  let peak = 0;
  for (let n = 0; n < mix.length; n++) {
    mix.L[n] += wl[n] * wet * 8;
    mix.R[n] += wr[n] * wet * 8;
    peak = Math.max(peak, Math.abs(mix.L[n]), Math.abs(mix.R[n]));
  }
  const g = 0.9 / (peak || 1);
  const fadeN = fadeOut * SR;
  for (let n = 0; n < mix.length; n++) {
    const f = Math.min(1, (mix.length - n) / fadeN, n / (0.05 * SR));
    mix.L[n] = Math.tanh(mix.L[n] * g * 1.1) * f;
    mix.R[n] = Math.tanh(mix.R[n] * g * 1.1) * f;
  }
  return mix;
}

/** 16-bit stereo WAV bytes. */
export function toWav(mix) {
  const n = mix.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(mix.L[i] * 32767))), 44 + i * 4);
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(mix.R[i] * 32767))), 46 + i * 4);
  }
  return buf;
}

/** Peak envelope for drawing a waveform (values 0..1). */
export function peaks(mix, buckets = 600) {
  const out = [];
  const size = Math.floor(mix.length / buckets);
  for (let b = 0; b < buckets; b++) {
    let m = 0;
    for (let i = b * size; i < (b + 1) * size; i++) m = Math.max(m, Math.abs(mix.L[i]), Math.abs(mix.R[i]));
    out.push(Math.round(m * 100) / 100);
  }
  return out;
}

/**
 * Composes original tracks in ten styles from ragas, talas and chord
 * progressions. Each (style, seed) pair always gives the same track.
 */
import { bass, bell, clap, dhol, epiano, glock, hat, kick, master, Mix, mtof, pad, pluck, santoor, shaker, tabla, windVoice } from "./synth.mjs";

/* ------------------------------ theory ------------------------------ */

export const RAGAS = {
  yaman: { scale: [0, 2, 4, 6, 7, 9, 11], rests: [0, 4, 7, 11], label: "Raga Yaman" },
  bhairavi: { scale: [0, 1, 3, 5, 7, 8, 10], rests: [0, 5, 7], label: "Raga Bhairavi" },
  kafi: { scale: [0, 2, 3, 5, 7, 9, 10], rests: [0, 3, 7], label: "Raga Kafi" },
  khamaj: { scale: [0, 2, 4, 5, 7, 9, 10], rests: [0, 4, 7], label: "Raga Khamaj" },
  bilawal: { scale: [0, 2, 4, 5, 7, 9, 11], rests: [0, 4, 7], label: "Raga Bilawal" },
  bhupali: { scale: [0, 2, 4, 7, 9], rests: [0, 4, 7, 9], label: "Raga Bhupali" },
  durga: { scale: [0, 2, 5, 7, 9], rests: [0, 5, 7], label: "Raga Durga" },
  bhairav: { scale: [0, 1, 4, 5, 7, 8, 11], rests: [0, 1, 7], label: "Raga Bhairav" },
  desh: { scale: [0, 2, 4, 5, 7, 9, 10], rests: [0, 2, 7], label: "Raga Desh" },
};

const THEKA = {
  teentaal: ["dha", "dhin", "dhin", "dha", "dha", "dhin", "dhin", "dha", "dha", "tin", "tin", "ta", "ta", "dhin", "dhin", "dha"],
  keherwa: ["dha", "ge", "na", "ti", "na", "ka", "dhi", "na"],
  dadra: ["dha", "dhi", "na", "dha", "ti", "na"],
};

function rng(seed) {
  let a = 2166136261;
  for (const c of String(seed)) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return {
    next() {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    pick(arr) {
      return arr[Math.floor(this.next() * arr.length)];
    },
    range(a0, b0) {
      return a0 + this.next() * (b0 - a0);
    },
    int(a0, b0) {
      return Math.floor(a0 + this.next() * (b0 - a0 + 1));
    },
  };
}

/** All scale pitches from Pa below Sa to Re above upper Sa. */
function pitchSet(scale, sa) {
  const out = [];
  for (let o = -1; o <= 1; o++) for (const s of scale) out.push(sa + o * 12 + s);
  out.push(sa + 24);
  return out.filter((m) => m >= sa - 5 && m <= sa + 14).sort((a, b) => a - b);
}

const CELLS = {
  slow: [[2], [1, 1], [1.5, 0.5], [3], [1, 0.5, 0.5]],
  flowing: [[1], [0.5, 0.5], [1.5, 0.5], [0.5, 0.5, 1], [2], [0.75, 0.25]],
  lively: [[0.5, 0.5], [0.25, 0.25, 0.5], [1], [0.5, 0.25, 0.25], [0.75, 0.25]],
};

/**
 * One melodic phrase: a stepwise walk through the raga, resting on a strong
 * note at the end. Returns [{ beat, beats, midi }].
 */
function phrase(r, pitches, raga, sa, beats, feel, startIdx) {
  const cells = CELLS[feel];
  const rhythm = [];
  let used = 0;
  const ending = feel === "slow" ? 2 : feel === "lively" ? 1 : 1.5;
  while (used < beats - ending) {
    const c = r.pick(cells);
    const len = c.reduce((a, b) => a + b, 0);
    if (used + len > beats - ending) break;
    rhythm.push(...c);
    used += len;
  }
  rhythm.push(beats - used);
  let idx = startIdx;
  const out = [];
  let beat = 0;
  rhythm.forEach((d, i) => {
    if (i === rhythm.length - 1) {
      // Land on the nearest resting note of the raga
      const rests = pitches.map((p, k) => [p, k]).filter(([p]) => raga.rests.includes((((p - sa) % 12) + 12) % 12));
      const [, k] = rests.reduce((best, cur) => (Math.abs(cur[1] - idx) < Math.abs(best[1] - idx) ? cur : best));
      idx = k;
    } else if (i > 0) {
      const x = r.next();
      const centre = pitches.length / 2;
      const dir = r.next() < 0.5 + (centre - idx) * 0.04 ? 1 : -1;
      const step = x < 0.6 ? 1 : x < 0.85 ? 2 : x < 0.9 ? 0 : r.int(3, 4);
      idx = Math.max(0, Math.min(pitches.length - 1, idx + dir * step));
    }
    out.push({ beat, beats: d, midi: pitches[idx] });
    beat += d;
  });
  return { notes: out, endIdx: idx };
}

/** A melody of phrases in an A A' B A form, as beats. */
function melody(r, raga, sa, phraseBeats, count, feel) {
  const pitches = pitchSet(raga.scale, sa);
  const start = pitches.indexOf(sa);
  const A = phrase(r, pitches, raga, sa, phraseBeats, feel, start);
  const B = phrase(r, pitches.map((p) => p), raga, sa, phraseBeats, feel, Math.min(pitches.length - 1, start + 4));
  const vary = (p) => {
    const v = phrase(r, pitches, raga, sa, phraseBeats, feel, start);
    // Keep the opening of A, vary the ending
    const half = p.notes.filter((n) => n.beat < phraseBeats / 2);
    return [...half, ...v.notes.filter((n) => n.beat >= phraseBeats / 2)];
  };
  const form = [A.notes, vary(A), B.notes, vary(A)];
  const notes = [];
  for (let i = 0; i < count; i++) {
    const ph = form[i % form.length];
    for (const n of ph) notes.push({ ...n, beat: n.beat + i * phraseBeats });
  }
  return notes;
}

/* ------------------------------ parts ------------------------------ */

function tanpura(mix, sa, from, to, { gain = 0.5 } = {}) {
  const cycle = 2.2;
  const strings = [sa - 5 - 12 + 12, sa, sa, sa - 12]; // Pa, Sa, Sa, low Sa
  let k = 0;
  for (let t = from; t < to; t += cycle / 4, k++) {
    const m = strings[k % 4];
    mix.add(pluck(mtof(m - 12), 3.5, { t60: 4, bright: 0.45, buzz: 0.7, amp: 0.35, seed: k }), t, { pan: k % 2 ? 0.3 : -0.3, gain, reverb: 0.3 });
  }
}

function playTabla(mix, theka, beat, perBeat, from, bars, sa, { gain = 0.6, fills = true } = {}) {
  const strokeDur = beat / perBeat;
  const cache = new Map();
  const get = (s) => {
    if (!cache.has(s)) cache.set(s, tabla(s, mtof(sa + 12 * Math.round((57 - sa) / 12))));
    return cache.get(s);
  };
  const len = theka.length;
  for (let b = 0; b < bars; b++) {
    const isFill = fills && b % 4 === 3;
    for (let i = 0; i < len; i++) {
      let s = theka[i];
      if (isFill && i >= len - 4) s = ["te", "re", "ka", "ta"][i - (len - 4)];
      mix.add(get(s), from + (b * len + i) * strokeDur, { pan: 0.15, gain, reverb: 0.12 });
    }
  }
}

function notesToTimes(notes, beat, offset) {
  return notes.map((n) => ({ t: offset + n.beat * beat, dur: n.beats * beat, midi: n.midi }));
}

const MAJOR = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];
const MINORISH = [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]];
const ROMANTIC = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]];

/* ------------------------------ styles ------------------------------ */

const STYLES = {
  shehnai: {
    events: ["wedding", "reception"],
    moods: ["royal", "auspicious", "traditional"],
    instruments: ["shehnai", "tanpura", "tabla", "bells"],
    ragas: ["yaman", "bhairavi", "desh", "kafi", "bilawal", "khamaj"],
    titles: ["Baraat at Dusk", "Royal Welcome", "Mandap Lights", "Varmala Moment", "Doli Farewell", "Palace Courtyard"],
    build(r, raga, sa) {
      const bpm = r.int(70, 84);
      const beat = 60 / bpm;
      const intro = 8 * beat;
      const phrases = Math.ceil(50 / (8 * beat));
      const end = intro + phrases * 8 * beat;
      const mix = new Mix(end + 5);
      tanpura(mix, sa - 12, 0, end + 1.5);
      mix.add(bell(mtof(sa + 12), 5), 0.1, { gain: 0.8, reverb: 0.5 });
      const alaap = [{ t: 0.6, dur: 2.2, midi: sa }, { t: 3, dur: 1.2, midi: sa + raga.scale[1] }, { t: 4.3, dur: 2.4, midi: sa + raga.scale[2] }];
      mix.add(windVoice(alaap, "shehnai", { amp: 0.32 }), 0, { gain: 0.9, reverb: 0.4 });
      const mel = notesToTimes(melody(r, raga, sa + 12, 8, phrases, "flowing"), beat, 0);
      mix.add(windVoice(mel, "shehnai", { amp: 0.32 }), intro, { gain: 1, reverb: 0.35 });
      const tala = r.pick(["keherwa", "dadra"]);
      playTabla(mix, THEKA[tala], beat, tala === "keherwa" ? 2 : 2, intro, Math.floor((end - intro) / ((THEKA[tala].length / 2) * beat)), sa);
      for (let t = intro; t < end; t += 16 * beat) mix.add(bell(mtof(sa + 24), 3), t, { gain: 0.35, pan: 0.5, reverb: 0.5 });
      return { mix, bpm, tala };
    },
  },
  sitar: {
    events: ["wedding", "engagement", "anniversary"],
    moods: ["romantic", "elegant", "classical"],
    instruments: ["sitar", "tanpura", "tabla", "pad"],
    ragas: ["yaman", "khamaj", "desh", "kafi", "bhupali", "bilawal"],
    titles: ["Two Hearts, One Raga", "Moonlit Terrace", "First Glance", "Promise Ring", "Evening in Udaipur", "Silk and Strings"],
    build(r, raga, sa) {
      const bpm = r.int(88, 104);
      const beat = 60 / bpm;
      const intro = 8 * beat;
      const phrases = Math.ceil(52 / (8 * beat));
      const end = intro + phrases * 8 * beat;
      const mix = new Mix(end + 5);
      tanpura(mix, sa - 12, 0, end + 1.5, { gain: 0.4 });
      mix.add(pad([mtof(sa - 12), mtof(sa - 5)], end + 2, { amp: 0.05 }), 0, { gain: 1, reverb: 0.3 });
      const mel = melody(r, raga, sa, 8, phrases, "lively");
      for (const n of mel) {
        const t = intro + n.beat * beat;
        mix.add(pluck(mtof(n.midi), Math.max(0.5, n.beats * beat + 0.6), { t60: 1.6, bright: 0.75, buzz: 0.35, amp: 0.45, seed: n.midi }), t, { pan: -0.15, gain: 0.95, reverb: 0.3 });
      }
      playTabla(mix, THEKA.teentaal, beat, 1, intro, Math.floor((end - intro) / (16 * beat)), sa, { gain: 0.55 });
      return { mix, bpm, tala: "teentaal" };
    },
  },
  bansuri: {
    events: ["griha-pravesh", "naming-ceremony", "puja", "wedding"],
    moods: ["devotional", "calm", "peaceful"],
    instruments: ["bansuri", "tanpura", "temple bells", "santoor"],
    ragas: ["bhairav", "bhupali", "durga", "yaman", "bhairavi", "bilawal"],
    titles: ["Morning Aarti", "New Home, New Light", "River Ghats", "Blessings Begin", "Tulsi Courtyard", "Diya by the Door"],
    build(r, raga, sa) {
      const bpm = r.int(60, 72);
      const beat = 60 / bpm;
      const intro = 4 * beat;
      const phrases = Math.ceil(50 / (8 * beat));
      const end = intro + phrases * 8 * beat;
      const mix = new Mix(end + 6);
      tanpura(mix, sa - 12, 0, end + 2);
      mix.add(pad([mtof(sa - 12), mtof(sa - 5), mtof(sa)], end + 3, { amp: 0.05, cutoff: 900 }), 0, { reverb: 0.4 });
      const mel = notesToTimes(melody(r, raga, sa + 12, 8, phrases, "slow"), beat, 0);
      mix.add(windVoice(mel, "flute", { amp: 0.28 }), intro, { gain: 1, reverb: 0.5 });
      for (let t = 0; t < end; t += 8 * beat) mix.add(bell(mtof(sa + 12), 4), t + 0.05, { gain: 0.55, pan: 0.4, reverb: 0.6 });
      // Sparse santoor arpeggios on the drone notes
      for (let t = intro + 16 * beat; t < end - 4 * beat; t += 4 * beat) {
        [0, 7, 12].forEach((s, i) => mix.add(santoor(mtof(sa + s), 1.5), t + i * beat * 0.5, { pan: 0.3, gain: 0.4, reverb: 0.4 }));
      }
      return { mix, bpm, tala: "free" };
    },
  },
  santoor: {
    events: ["haldi", "mehendi", "engagement"],
    moods: ["playful", "bright", "cheerful"],
    instruments: ["santoor", "tabla", "shaker", "bansuri"],
    ragas: ["khamaj", "bilawal", "bhupali", "desh", "kafi", "durga"],
    titles: ["Turmeric Morning", "Yellow Laughter", "Marigold Mischief", "Sunlit Courtyard", "Haldi Splash", "Golden Glow"],
    build(r, raga, sa) {
      const bpm = r.int(100, 116);
      const beat = 60 / bpm;
      const intro = 4 * beat;
      const phrases = Math.ceil(50 / (8 * beat));
      const end = intro + phrases * 8 * beat;
      const mix = new Mix(end + 4);
      tanpura(mix, sa - 12, 0, end + 1, { gain: 0.3 });
      const mel = melody(r, raga, sa + 12, 8, phrases, "lively");
      for (const n of mel) {
        const t = intro + n.beat * beat;
        const dur = n.beats * beat;
        // Long notes become a santoor tremolo
        const hits = dur >= beat ? Math.floor(dur / (beat / 4)) : 1;
        for (let h = 0; h < hits; h++) mix.add(santoor(mtof(n.midi), 1.2), t + h * (beat / 4), { pan: -0.2, gain: h ? 0.55 : 0.8, reverb: 0.25 });
      }
      playTabla(mix, THEKA.keherwa, beat, 2, intro, Math.floor((end - intro) / (4 * beat)), sa, { gain: 0.6 });
      const sh = shaker();
      for (let t = intro; t < end; t += beat / 2) mix.add(sh, t, { pan: 0.5, gain: 0.5, reverb: 0.05 });
      // Flute answers in the second half
      const counter = notesToTimes(melody(r, raga, sa + 12, 8, Math.max(1, Math.floor(phrases / 2) - 1), "flowing"), beat, 0);
      mix.add(windVoice(counter, "flute", { amp: 0.18 }), intro + Math.ceil(phrases / 2) * 8 * beat, { pan: 0.35, gain: 0.8, reverb: 0.4 });
      return { mix, bpm, tala: "keherwa" };
    },
  },
  dhol: {
    events: ["sangeet", "haldi", "mehendi", "baraat"],
    moods: ["energetic", "festive", "dance"],
    instruments: ["dhol", "shehnai", "bass", "claps"],
    ragas: ["kafi", "bilawal", "khamaj", "desh", "bhupali", "kafi", "bilawal"],
    titles: ["Dhol Beats", "Sangeet Night", "Baraat Bounce", "Dance Floor Dhamaal", "Bhangra Lights", "Courtyard Celebration", "Shaadi Swing"],
    build(r, raga, sa) {
      const bpm = r.int(98, 112);
      const beat = 60 / bpm;
      const bars = Math.ceil(55 / (4 * beat));
      const end = bars * 4 * beat;
      const mix = new Mix(end + 3);
      const D = dhol("D");
      const T = dhol("t");
      const chaal = ["D", null, "t", "D", null, "t", "D", "t"];
      const cl = clap();
      const swing = beat * 0.08;
      for (let b = 0; b < bars; b++) {
        chaal.forEach((s, i) => {
          if (!s) return;
          const t = b * 4 * beat + i * (beat / 2) + (i % 2 ? swing : 0);
          mix.add(s === "D" ? D : T, t, { gain: s === "D" ? 0.9 : 0.6, pan: s === "D" ? -0.1 : 0.2, reverb: 0.1 });
        });
        if (b >= 2) [1, 3].forEach((k) => mix.add(cl, b * 4 * beat + k * beat, { gain: 0.45, pan: 0.3, reverb: 0.2 }));
        if (b >= 4) {
          const root = b % 4 < 2 ? sa - 24 : sa - 24 + 7;
          [0, 1.5, 2, 3].forEach((k) => mix.add(bass(mtof(root), beat * 0.9), b * 4 * beat + k * beat, { gain: 0.8, reverb: 0 }));
        }
      }
      // A short riff, repeated as call and response
      const riff = melody(r, raga, sa + 12, 4, 2, "lively");
      const lead = r.pick(["shehnai", "flute"]);
      for (let b = 4; b + 2 <= bars - 2; b += 4) {
        mix.add(windVoice(notesToTimes(riff, beat, 0), lead, { amp: 0.3 }), b * 4 * beat, { gain: 0.9, reverb: 0.3 });
      }
      return { mix, bpm, tala: "bhangra chaal", lead };
    },
  },
  mehendi: {
    events: ["mehendi", "haldi", "sangeet"],
    moods: ["folk", "joyful", "warm"],
    instruments: ["bansuri", "tabla", "santoor", "shaker"],
    ragas: ["desh", "khamaj", "pahadi", "bhupali", "kafi"].map((x) => (x === "pahadi" ? "bilawal" : x)),
    titles: ["Henna Patterns", "Courtyard Songs", "Bangles and Laughter", "Folk of the Fields", "Hands in Colour"],
    build(r, raga, sa) {
      const bpm = r.int(84, 96); // dotted-quarter pulse in 6/8
      const eighth = 60 / bpm / 2;
      const barBeats = 6;
      const bars = Math.ceil(52 / (barBeats * eighth));
      const end = bars * barBeats * eighth;
      const mix = new Mix(end + 4);
      tanpura(mix, sa - 12, 0, end + 1, { gain: 0.3 });
      playTabla(mix, THEKA.dadra, eighth, 1, 2 * barBeats * eighth, bars - 2, sa, { gain: 0.6 });
      const sh = shaker();
      for (let t = 0; t < end; t += eighth) mix.add(sh, t, { pan: 0.5, gain: 0.35 });
      const mel = notesToTimes(melody(r, raga, sa + 12, 12, Math.floor((bars - 2) / 2), "flowing"), eighth, 0);
      mix.add(windVoice(mel, "flute", { amp: 0.27 }), 2 * barBeats * eighth, { gain: 1, reverb: 0.35 });
      for (let b = 2; b < bars; b += 2) [0, 4, 7].forEach((s, i) => mix.add(santoor(mtof(sa + s)), b * barBeats * eighth + i * eighth, { pan: -0.35, gain: 0.35 }));
      return { mix, bpm, tala: "dadra" };
    },
  },
  lounge: {
    events: ["reception", "engagement", "anniversary", "cocktail"],
    moods: ["elegant", "modern", "romantic"],
    instruments: ["electric piano", "pad", "beat", "sitar or flute", "bass"],
    ragas: ["bilawal", "kafi", "yaman", "khamaj", "bilawal", "kafi", "desh"],
    titles: ["Reception Glow", "Champagne Sky", "Velvet Evening", "City of Lights", "Slow Dance", "Golden Hour", "Midnight Mehfil"],
    build(r, raga, sa) {
      const bpm = r.int(84, 96);
      const beat = 60 / bpm;
      const bars = Math.ceil(56 / (4 * beat));
      const end = bars * 4 * beat;
      const mix = new Mix(end + 4);
      const prog = raga.scale.includes(3) ? MINORISH : r.pick([MAJOR, ROMANTIC]);
      const K = kick();
      const H = hat();
      const C = clap();
      for (let b = 0; b < bars; b++) {
        const ch = prog[b % 4];
        const t0 = b * 4 * beat;
        ch.forEach((s, i) => mix.add(epiano(mtof(sa - 12 + s), 4 * beat), t0 + i * 0.012, { pan: (i - 1) * 0.3, gain: 0.7, reverb: 0.35 }));
        if (b % 2 === 0) mix.add(pad(ch.map((s) => mtof(sa - 12 + s)), 8 * beat, { amp: 0.05 }), t0, { reverb: 0.4 });
        mix.add(bass(mtof(sa - 24 + ch[0]), 2 * beat), t0, { gain: 0.8, reverb: 0 });
        mix.add(bass(mtof(sa - 24 + ch[0]), 1.5 * beat), t0 + 2.5 * beat, { gain: 0.6, reverb: 0 });
        if (b >= 2 && b < bars - 1) {
          [0, 2.5].forEach((k) => mix.add(K, t0 + k * beat, { gain: 0.8, reverb: 0 }));
          [1, 3].forEach((k) => mix.add(C, t0 + k * beat, { gain: 0.3, pan: 0.2, reverb: 0.3 }));
          for (let k = 0; k < 8; k++) mix.add(H, t0 + k * (beat / 2), { gain: k % 2 ? 0.35 : 0.5, pan: 0.4, reverb: 0.05 });
        }
      }
      const lead = r.pick(["sitar", "flute"]);
      const mel = melody(r, { ...raga, scale: raga.scale }, sa, 8, Math.floor((bars - 4) / 2), "flowing");
      if (lead === "flute") mix.add(windVoice(notesToTimes(mel, beat, 0), "flute", { amp: 0.24 }), 4 * 4 * beat, { gain: 0.9, reverb: 0.45 });
      else for (const n of mel) mix.add(pluck(mtof(n.midi), n.beats * beat + 0.8, { t60: 1.5, bright: 0.7, buzz: 0.3, amp: 0.4 }), 4 * 4 * beat + n.beat * beat, { pan: -0.2, reverb: 0.35 });
      return { mix, bpm, tala: "4/4 groove", lead };
    },
  },
  birthday: {
    events: ["birthday", "baby-shower", "kids-party"],
    moods: ["cheerful", "fun", "bright"],
    instruments: ["glockenspiel", "piano", "claps", "bass", "shaker"],
    ragas: ["bilawal", "bilawal", "bhupali", "khamaj", "bilawal", "durga"],
    titles: ["Candles and Confetti", "Balloon Parade", "Cake O'Clock", "Party Hats On", "Sprinkles", "Make a Wish"],
    build(r, raga, sa) {
      const bpm = r.int(112, 126);
      const beat = 60 / bpm;
      const bars = Math.ceil(48 / (4 * beat));
      const end = bars * 4 * beat;
      const mix = new Mix(end + 3);
      const K = kick();
      const C = clap();
      const S = shaker();
      for (let b = 0; b < bars; b++) {
        const ch = MAJOR[b % 4];
        const t0 = b * 4 * beat;
        for (let k = 0; k < 4; k++) {
          ch.forEach((s) => mix.add(epiano(mtof(sa - 12 + s), beat * 0.9, { amp: 0.15 }), t0 + k * beat + (k % 2 ? beat / 2 : 0) * 0, { gain: 0.6, reverb: 0.2 }));
          if (b >= 1) mix.add(K, t0 + k * beat, { gain: 0.7, reverb: 0 });
          mix.add(S, t0 + k * beat + beat / 2, { gain: 0.4, pan: 0.4 });
        }
        if (b >= 2) [1, 3].forEach((k) => mix.add(C, t0 + k * beat, { gain: 0.45, reverb: 0.2 }));
        mix.add(bass(mtof(sa - 24 + ch[0]), beat * 1.8), t0, { gain: 0.8, reverb: 0 });
        mix.add(bass(mtof(sa - 24 + ch[0] + 7), beat * 1.8), t0 + 2 * beat, { gain: 0.7, reverb: 0 });
      }
      const mel = melody(r, raga, sa + 12, 8, Math.floor((bars - 2) / 2), "lively");
      for (const n of mel) mix.add(glock(mtof(n.midi + 12)), 2 * 4 * beat + n.beat * beat, { gain: 0.9, pan: 0.15, reverb: 0.3 });
      return { mix, bpm, tala: "4/4 pop" };
    },
  },
  lullaby: {
    events: ["naming-ceremony", "baby-shower", "annaprashan"],
    moods: ["gentle", "tender", "calm"],
    instruments: ["music box", "pad", "bass"],
    ragas: ["bhupali", "bilawal", "yaman", "durga"],
    titles: ["Little Star", "Cradle Song", "Tiny Toes", "Moon Mama"],
    build(r, raga, sa) {
      const bpm = r.int(66, 76);
      const beat = 60 / bpm;
      const bars = Math.ceil(50 / (3 * beat));
      const end = bars * 3 * beat;
      const mix = new Mix(end + 5);
      for (let b = 0; b < bars; b++) {
        const ch = ROMANTIC[Math.floor(b / 2) % 4];
        const t0 = b * 3 * beat;
        if (b % 2 === 0) mix.add(pad(ch.map((s) => mtof(sa - 12 + s)), 6 * beat + 1, { amp: 0.05, cutoff: 900 }), t0, { reverb: 0.5 });
        mix.add(bass(mtof(sa - 24 + ch[0]), 2.5 * beat, { amp: 0.25 }), t0, { reverb: 0.1 });
      }
      const mel = melody(r, raga, sa + 12, 6, Math.floor(bars / 2), "slow");
      for (const n of mel) mix.add(glock(mtof(n.midi + 12), 2.2, { amp: 0.2 }), n.beat * beat, { gain: 0.9, reverb: 0.5 });
      return { mix, bpm, tala: "3/4" };
    },
  },
  diwali: {
    events: ["diwali", "griha-pravesh", "festival"],
    moods: ["festive", "auspicious", "bright"],
    instruments: ["santoor", "shehnai", "tabla", "bells", "glockenspiel"],
    ragas: ["yaman", "bilawal", "bhupali", "khamaj"],
    titles: ["Festival of Lights", "Rangoli at the Door", "Lakshmi Aarti", "Sparkler Night"],
    build(r, raga, sa) {
      const bpm = r.int(100, 116);
      const beat = 60 / bpm;
      const intro = 8 * beat;
      const phrases = Math.ceil(48 / (8 * beat));
      const end = intro + phrases * 8 * beat;
      const mix = new Mix(end + 4);
      tanpura(mix, sa - 12, 0, end + 1, { gain: 0.35 });
      for (let t = 0; t < end; t += 4 * beat) mix.add(bell(mtof(sa + 12), 3), t, { gain: 0.4, pan: -0.4, reverb: 0.5 });
      const mel = notesToTimes(melody(r, raga, sa + 12, 8, phrases, "flowing"), beat, 0);
      mix.add(windVoice(mel, "shehnai", { amp: 0.3 }), intro, { gain: 0.9, reverb: 0.35 });
      playTabla(mix, THEKA.teentaal, beat, 2, intro, Math.floor((end - intro) / (8 * beat)), sa, { gain: 0.55 });
      for (let t = intro; t < end; t += beat * 2) mix.add(glock(mtof(sa + 24 + r.pick(raga.scale))), t + beat, { gain: 0.35, pan: 0.5, reverb: 0.5 });
      return { mix, bpm, tala: "teentaal" };
    },
  },
};

export const STYLE_NAMES = Object.keys(STYLES);

/** Render one track: returns the mastered mix and its metadata. */
export function renderTrack(styleName, index) {
  const style = STYLES[styleName];
  const r = rng(`${styleName}-${index}`);
  const ragaKey = style.ragas[index % style.ragas.length];
  const raga = RAGAS[ragaKey];
  const sa = r.int(58, 63); // Sa between Bb3 and Eb4
  const result = style.build(r, raga, sa);
  master(result.mix, { wet: styleName === "bansuri" || styleName === "lullaby" ? 0.36 : 0.26 });
  return {
    mix: result.mix,
    meta: {
      style: styleName,
      title: style.titles[index % style.titles.length],
      raga: raga.label,
      bpm: result.bpm,
      tala: result.tala,
      events: style.events,
      moods: style.moods,
      instruments: result.lead ? style.instruments.map((x) => (x === "sitar or flute" ? result.lead : x)) : style.instruments,
    },
  };
}

export const STYLE_COUNTS = { shehnai: 6, sitar: 6, bansuri: 6, santoor: 6, dhol: 7, mehendi: 5, lounge: 7, birthday: 6, lullaby: 4, diwali: 4 };

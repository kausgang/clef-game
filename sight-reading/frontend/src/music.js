// Notes are "diatonic indexes": d = octave * 7 + step (C=0 ... B=6). C4 = 28, A0 = 5, C8 = 56.
// A note is {d, alt} where alt is -1 (flat), 0, +1 (sharp).
export const NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const CHROMA = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const PIANO_LO = 5; // A0
export const PIANO_HI = 56; // C8
export const WHITE_KEYS = Array.from({ length: PIANO_HI - PIANO_LO + 1 }, (_, i) => PIANO_LO + i); // 52 keys

export const midi = (d, alt = 0) => 12 * (Math.floor(d / 7) + 1) + SEMITONES[d % 7] + alt;
export const noteFromMidi = (m) => CHROMA[m % 12] + (Math.floor(m / 12) - 1);
export const spell = (d, alt = 0) => NAMES[d % 7] + (alt > 0 ? '#' : alt < 0 ? 'b' : '') + Math.floor(d / 7);

// bot: diatonic index of the bottom staff line; y: its pixel row in the SVG.
export const CLEFS = {
  treble: { bot: 30, y: 125, glyph: '\u{1D11E}' }, // bottom line E4
  bass: { bot: 18, y: 285, glyph: '\u{1D122}' }, // bottom line G2
};
// Up to 3 ledger lines are drawn; anything further is written with 8va / 15ma (treble) or 8vb / 15mb (bass).
const TREBLE_MAX = 45;
const BASS_MIN = 11;

// up/down = extra octaves: treble reaches C6 (+7 per step, max C8); bass reaches E2 (-7 per step, max A0).
export function clefRange(clef, up = 0, down = 0) {
  return clef === 'treble'
    ? { lo: 28, hi: Math.min(42 + 7 * up, PIANO_HI) }
    : { lo: Math.max(16 - 7 * down, PIANO_LO), hi: 28 };
}
export function activeRange(clefChoice, up, down) {
  const t = clefRange('treble', up, down);
  const b = clefRange('bass', up, down);
  if (clefChoice === 'treble') return t;
  if (clefChoice === 'bass') return b;
  return { lo: b.lo, hi: t.hi };
}

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const inPiano = (m) => m >= 21 && m <= 108;
// no E#, B#, Cb, Fb: every accidental lands on a black key
const altsFor = (d) => {
  const s = d % 7;
  const a = [];
  if (s !== 2 && s !== 6) a.push(1);
  if (s !== 0 && s !== 3) a.push(-1);
  return a.filter((x) => inPiano(midi(d, x)));
};

function withAlt(d, acc) {
  if (!acc || Math.random() < 0.5) return { d, alt: 0 };
  const opts = altsFor(d);
  return { d, alt: opts.length ? opts[rand(0, opts.length - 1)] : 0 };
}

// weighted pick for the "main" note; weights = {spelledName: weight}
function pickBase(lo, hi, acc, weights) {
  const cands = [];
  for (let d = lo; d <= hi; d++) {
    cands.push({ d, alt: 0, w: 1 });
    if (acc) altsFor(d).forEach((alt) => cands.push({ d, alt, w: 0.5 }));
  }
  cands.forEach((c) => (c.w *= weights?.[spell(c.d, c.alt)] ?? 1));
  let r = Math.random() * cands.reduce((s, c) => s + c.w, 0);
  for (const c of cands) if ((r -= c.w) <= 0) return { d: c.d, alt: c.alt };
  return { d: cands[0].d, alt: 0 };
}

function octaveShift(clef, ds) {
  if (clef === 'treble') {
    const over = Math.max(...ds) - TREBLE_MAX;
    return over > 0 ? Math.ceil(over / 7) : 0; // +1 = 8va, +2 = 15ma
  }
  const under = BASS_MIN - Math.min(...ds);
  return under > 0 ? -Math.ceil(under / 7) : 0; // -1 = 8vb
}

function build({ mode, clef: clefChoice, acc, up, down, weights }) {
  const clef = clefChoice === 'both' ? (Math.random() < 0.5 ? 'treble' : 'bass') : clefChoice;
  const { lo, hi } = clefRange(clef, up, down);
  let picked;
  if (mode === 'single') {
    picked = [pickBase(lo, hi, acc, weights)];
  } else if (mode === 'interval') {
    const diff = rand(1, Math.min(7, hi - lo)); // 2nd .. octave
    const base = pickBase(lo, hi - diff, acc, weights);
    picked = [base, withAlt(base.d + diff, acc)];
  } else {
    const base = pickBase(lo, Math.max(lo, hi - 4), acc, weights);
    const top = Math.min(hi, base.d + 9);
    const d2 = rand(base.d + 2, top - 2);
    const d3 = rand(d2 + 2, top);
    picked = [base, withAlt(d2, acc), withAlt(d3, acc)];
  }
  const notes = picked.map((n) => ({ ...n, m: midi(n.d, n.alt), name: spell(n.d, n.alt) }));
  return { clef, notes, mids: notes.map((n) => n.m), shift: octaveShift(clef, notes.map((n) => n.d)) };
}

export function generateQuestion(opts) {
  let q;
  for (let i = 0; i < 20; i++) {
    q = build(opts);
    if (new Set(q.mids).size === q.mids.length) break; // e.g. C# and Db would be the same key
  }
  return q;
}

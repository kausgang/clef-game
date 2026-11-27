// Notes are "diatonic indexes": d = octave * 7 + step (C=0 ... B=6). C4 = 28.
export const NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const CHROMA = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const midi = (d) => 12 * (Math.floor(d / 7) + 1) + SEMITONES[d % 7];
export const noteFromMidi = (m) => CHROMA[m % 12] + (Math.floor(m / 12) - 1);

// lo/hi: question range; bot: diatonic index of the staff's bottom line; y: its pixel row
export const CLEFS = {
  treble: { lo: 28, hi: 42, bot: 30, y: 110, glyph: '\u{1D11E}' }, // C4..C6, bottom line E4
  bass: { lo: 21, hi: 28, bot: 18, y: 250, glyph: '\u{1D122}' }, // C3..C4, bottom line G2
};

export const WHITE_KEYS = Array.from({ length: 22 }, (_, i) => 21 + i); // C3..C6

const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function generateQuestion(mode, clefChoice) {
  const clef = clefChoice === 'both' ? (Math.random() < 0.5 ? 'treble' : 'bass') : clefChoice;
  const { lo, hi } = CLEFS[clef];
  let ds;
  if (mode === 'single') {
    ds = [rand(lo, hi)];
  } else if (mode === 'interval') {
    const diff = rand(1, Math.min(7, hi - lo)); // 2nd .. octave
    const base = rand(lo, hi - diff);
    ds = [base, base + diff];
  } else {
    for (let i = 0; i < 60; i++) {
      ds = [rand(lo, hi), rand(lo, hi), rand(lo, hi)].sort((a, b) => a - b);
      if (ds[1] - ds[0] >= 2 && ds[2] - ds[1] >= 2) break;
    }
  }
  return { clef, ds, mids: ds.map(midi) };
}

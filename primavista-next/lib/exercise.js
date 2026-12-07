// Server side: builds exercises and serves the built-in pieces (port of the Spring Boot backend).
const SHARP = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"]
const FLAT = ["c", "db", "d", "eb", "e", "f", "gb", "g", "ab", "a", "bb", "b"]
const BLACK = new Set([1, 3, 6, 8, 10])
const OPEN = [64, 59, 55, 50, 45, 40] // sounding pitch of guitar strings 1..6
const key = (m, flats) => (flats ? FLAT : SHARP)[m % 12] + "/" + (Math.floor(m / 12) - 1)

// Tab position for a written pitch (guitar sounds an octave lower): lowest fret on the allowed string(s)
function pos(written, string) {
  const s = written - 12
  let bs = 0, bf = -1
  for (let i = 0; i < 6; i++) {
    if (string !== 0 && i + 1 !== string) continue
    const f = s - OPEN[i]
    if (f >= 0 && f <= 12 && (bf < 0 || f < bf)) { bs = i + 1; bf = f }
  }
  return bf < 0 && string !== 0 ? pos(written, 0) : [bs, bf]
}
const note = (midi, flats, beats, string) => { const [s, f] = pos(midi, string); return { midi, key: key(midi, flats), beats, string: s, fret: f } }

// Public-domain tunes: one string per bar of "midi:beats" tokens, plus a chord per bar. Add more here.
const CLASSICS = {
  "Ode to Joy (Beethoven)": { ts: "4/4", chords: ["C","C","C","G","C","G","C","G"], bars: [
    "64:1 64:1 65:1 67:1","67:1 65:1 64:1 62:1","60:1 60:1 62:1 64:1","64:1.5 62:.5 62:2",
    "64:1 64:1 65:1 67:1","67:1 65:1 64:1 62:1","60:1 60:1 62:1 64:1","62:1.5 60:.5 60:2"] },
  "Twinkle Twinkle (trad.)": { ts: "4/4", chords: ["C","F","F","G","C","C","C","G"], bars: [
    "60:1 60:1 67:1 67:1","69:1 69:1 67:2","65:1 65:1 64:1 64:1","62:1 62:1 60:2",
    "67:1 67:1 65:1 65:1","64:1 64:1 62:2","67:1 67:1 65:1 65:1","64:1 64:1 62:2"] },
  "Mary Had a Little Lamb (trad.)": { ts: "4/4", chords: ["C","C","G","C","C","C","G","C"], bars: [
    "64:1 62:1 60:1 62:1","64:1 64:1 64:2","62:1 62:1 62:2","64:1 67:1 67:2",
    "64:1 62:1 60:1 62:1","64:1 64:1 64:1 64:1","62:1 62:1 64:1 62:1","60:4"] },
  "Frere Jacques (trad.)": { ts: "4/4", chords: ["C","C","C","C","C","C","G","C"], bars: [
    "60:1 62:1 64:1 60:1","60:1 62:1 64:1 60:1","64:1 65:1 67:2","64:1 65:1 67:2",
    "67:.5 69:.5 67:.5 65:.5 64:1 60:1","67:.5 69:.5 67:.5 65:.5 64:1 60:1","60:1 55:1 60:2","60:1 55:1 60:2"] },
  "Au Clair de la Lune (trad.)": { ts: "4/4", chords: ["C","C","G","C","C","C","G","C"], bars: [
    "60:1 60:1 60:1 62:1","64:2 62:2","60:1 64:1 62:1 62:1","60:4",
    "60:1 60:1 60:1 62:1","64:2 62:2","60:1 64:1 62:1 62:1","60:4"] },
}
const TRIADS = { C: [0, 4, 7], F: [5, 9, 0], G: [7, 11, 2], Am: [9, 0, 4], D: [2, 6, 9], Dm: [2, 5, 9], Em: [4, 7, 11], Bm: [11, 2, 6] }

// Left-hand triad, always inside C3-B3 (midi 48-59) so it sits on the bass staff
function chord(name, flats) {
  const m = TRIADS[name].map((pc) => 48 + pc).sort((a, b) => a - b)
  return { name, midis: m, keys: m.map((x) => key(x, flats)) }
}

export const pieceNames = () => Object.keys(CLASSICS)

export function exercise(p) {
  const flats = p.accidentals === "flats"
  if (Object.hasOwn(CLASSICS, p.piece)) {
    const c = CLASSICS[p.piece]
    const bars = c.bars.map((b, i) => ({
      melody: b.split(" ").map((t) => { const [m, d] = t.split(":"); return note(+m, false, +d, 0) }),
      chord: chord(c.chords[i], false),
    }))
    return { title: p.piece, timeSignature: c.ts, bars }
  }
  // Pitch pool. Guitar: chosen string (or all), frets 0-12, written an octave above sounding pitch.
  const pool = new Set()
  if (p.instrument === "guitar") {
    for (let s = 0; s < 6; s++) if (p.string === 0 || p.string === s + 1) for (let f = 0; f <= 12; f++) pool.add(OPEN[s] + 12 + f)
  } else {
    const lo = Math.min(p.lowOct, p.highOct), hi = Math.max(p.lowOct, p.highOct)
    for (let m = (lo + 1) * 12; m < (hi + 2) * 12; m++) pool.add(m)
  }
  let notes = [...pool].sort((a, b) => a - b)
  if (p.accidentals === "none") notes = notes.filter((m) => !BLACK.has(m % 12))
  const [n, d] = p.ts.split("/").map(Number)
  const perBar = (n * 4) / d
  const names = ["C", "F", "G", "Am"], opts = [0.5, 1, 1, 2]
  const str = p.instrument === "guitar" ? p.string : 0
  let at = Math.floor(notes.length / 2)
  const bars = []
  for (let b = 0; b < p.bars; b++) {
    const melody = []
    let left = perBar
    while (left > 0) {
      const dur = Math.min(opts[Math.floor(Math.random() * opts.length)], left)
      at = Math.max(0, Math.min(notes.length - 1, at + Math.floor(Math.random() * 5) - 2)) // stepwise-ish walk
      melody.push(note(notes[at], flats, dur, str))
      left -= dur
    }
    bars.push({ melody, chord: chord(names[Math.floor(Math.random() * names.length)], flats) })
  }
  return { title: "Generated exercise", timeSignature: p.ts, bars }
}

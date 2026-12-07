// Music model. A bar is {rh:[event], lh:[event], chord?:{name}}; an event is {t, d, midis[], keys[], string?, fret?}
// (t = onset in quarter-note beats from the bar start, d = duration in beats). Generated exercises and the built-in
// pieces arrive from the server as {melody, chord} bars and are converted here.
export const CODE = { 4: "w", 3: "hd", 2: "h", 1.5: "qd", 1: "q", 0.75: "8d", 0.5: "8", 0.25: "16" }
const ALLOWED = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25]
export function parts(len) {
  const out = []
  for (const a of ALLOWED) while (len >= a - 1e-6) { out.push(a); len -= a }
  return out
}
const NAMES = ["c", "c#", "d", "d#", "e", "f", "f#", "g", "g#", "a", "a#", "b"]
export const keyOf = (m) => NAMES[m % 12] + "/" + (Math.floor(m / 12) - 1)
export const beatsPer = (ts) => { const [n, d] = ts.split("/"); return (n * 4) / d }

const OPEN = [64, 59, 55, 50, 45, 40] // sounding pitch of guitar strings 1..6
export function tabPos(written) {
  let s = 0, f = -1
  OPEN.forEach((o, i) => { const fr = written - 12 - o; if (fr >= 0 && fr <= 12 && (f < 0 || fr < f)) { s = i + 1; f = fr } })
  return { string: s || 1, fret: Math.max(0, f) }
}

function toHands(b, beats, view, piano) {
  let rh, lh, chord = b.chord
  if (b.rh) {
    rh = b.rh.map((e) => ({ ...e })); lh = (b.lh || []).map((e) => ({ ...e }))
  } else {
    let t = 0
    rh = b.melody.map((n) => { const e = { t, d: n.beats, midis: [n.midi], keys: [n.key], string: n.string, fret: n.fret }; t += n.beats; return e })
    const c = b.chord
    // left hand: one block chord for the bar, or (bass staff alone) the chord on every beat
    lh = view === "bass" ? Array.from({ length: beats }, (_, k) => ({ t: k, d: 1, midis: c.midis, keys: c.keys }))
                         : [{ t: 0, d: beats, midis: c.midis, keys: c.keys }]
  }
  if (!piano) rh = rh.map((e) => { // guitar: single notes with a tab position
    const m = Math.max(...e.midis)
    const p = e.string ? { string: e.string, fret: e.fret } : tabPos(m)
    return { ...e, midis: [m], keys: [keyOf(m)], ...p }
  })
  return { rh, lh, chord }
}

// Flattens bars into practice steps: everything that starts at the same moment (in the visible hands) is one step.
export function build(ex, view, instrument) {
  const piano = instrument === "piano"
  const showR = piano ? view !== "bass" : true, showL = piano && view !== "treble"
  const beats = beatsPer(ex.timeSignature)
  const steps = []
  const bars = ex.bars.map((raw, bi) => {
    const b = toHands(raw, beats, view, piano)
    const byT = new Map()
    const add = (hand) => b[hand].forEach((e) => { if (!byT.has(e.t)) byT.set(e.t, []); byT.get(e.t).push(e) })
    if (showR) add("rh")
    if (showL) add("lh")
    ;[...byT.keys()].sort((x, y) => x - y).forEach((t) => {
      const need = new Set()
      byT.get(t).forEach((e) => { e.midis.forEach((m) => need.add(m)); e.step = steps.length })
      steps.push({ need, bar: bi })
    })
    return b
  })
  return { bars, steps, beats }
}

// Minimal Standard MIDI File reader: notes, time signature, quantised to 16ths, split into hands.
export function parseMidi(buf, title) {
  const u = new Uint8Array(buf), v = new DataView(buf)
  const tag = (p) => String.fromCharCode(u[p], u[p + 1], u[p + 2], u[p + 3])
  if (tag(0) !== "MThd") throw new Error("not a MIDI file")
  const nTr = v.getUint16(10), ppq = v.getUint16(12)
  if (ppq & 0x8000) throw new Error("SMPTE timing is not supported")
  let p = 14, ts = null
  const notes = []
  for (let tr = 0; tr < nTr && p < u.length; tr++) {
    if (tag(p) !== "MTrk") break
    const end = p + 8 + v.getUint32(p + 4); p += 8
    let t = 0, run = 0
    const on = {}
    const vlq = () => { let d = 0, b; do { b = u[p++]; d = (d << 7) | (b & 127) } while (b & 128); return d }
    while (p < end) {
      t += vlq()
      let s
      if (u[p] & 128) { s = u[p++]; if (s < 0xf0) run = s } else s = run
      if (s === 0xff) {
        const type = u[p++], len = vlq()
        if (type === 0x58 && !ts) ts = [u[p], 2 ** u[p + 1]]
        p += len
      } else if (s === 0xf0 || s === 0xf7) { p += vlq() }
      else {
        const type = s & 0xf0, ch = s & 15
        const a = u[p++], b = type === 0xc0 || type === 0xd0 ? 0 : u[p++]
        const k = ch * 128 + a
        if (type === 0x90 && b > 0) { if (ch !== 9) on[k] = t }
        else if (type === 0x80 || type === 0x90) { if (on[k] !== undefined) { notes.push({ s: on[k], e: t, m: a, tr }); delete on[k] } }
      }
    }
    p = end
  }
  if (!notes.length) throw new Error("no notes found")
  ts = ts || [4, 4]
  const L = (ts[0] * 4) / ts[1]
  const trs = [...new Set(notes.map((n) => n.tr))]
  let isRight = (n) => n.m >= 60
  if (trs.length === 2) { // two note tracks: the higher one is the right hand
    const avg = (x) => { const a = notes.filter((n) => n.tr === x); return a.reduce((s, n) => s + n.m, 0) / a.length }
    const hi = avg(trs[0]) >= avg(trs[1]) ? trs[0] : trs[1]
    isRight = (n) => n.tr === hi
  }
  const q = (x) => Math.round((x / ppq) * 4) / 4
  const nb = Math.floor(Math.max(...notes.map((n) => q(n.s))) / L) + 1
  const bars = Array.from({ length: nb }, () => ({ rh: new Map(), lh: new Map() }))
  notes.forEach((n) => {
    const s = q(n.s), bi = Math.floor(s / L), t = s - bi * L
    const d = Math.min(Math.max(0.25, q(n.e) - s), L - t)
    const mp = bars[bi][isRight(n) ? "rh" : "lh"]
    const cur = mp.get(t) || { midis: new Set(), d }
    cur.midis.add(n.m); cur.d = Math.min(cur.d, d); mp.set(t, cur)
  })
  const fin = (mp) => {
    const ks = [...mp.keys()].sort((x, y) => x - y)
    return ks.map((t, i) => {
      const e = mp.get(t), d = Math.min(e.d, i + 1 < ks.length ? ks[i + 1] - t : Infinity)
      const midis = [...e.midis].sort((x, y) => x - y)
      return { t, d, midis, keys: midis.map(keyOf) }
    })
  }
  return { title, timeSignature: ts.join("/"), bars: bars.map((b) => ({ rh: fin(b.rh), lh: fin(b.lh) })) }
}

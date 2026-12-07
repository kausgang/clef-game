import { Renderer, Stave, TabStave, StaveNote, TabNote, GhostNote, Voice, Formatter, Accidental, Dot, StaveConnector, Annotation } from "vexflow"
import { CODE, parts } from "./music.js"

const ROW_W = 1080, LANE_H = 100, CLEF_W = 60
const paint = (n, c) => n.setStyle({ fillStyle: c, strokeStyle: c })
const dotted = (code) => code.includes("d")

function note(e, d, clef, color) {
  const code = CODE[d]
  const n = new StaveNote({ keys: e.keys, duration: code, clef })
  if (dotted(code)) Dot.buildAndAttach([n], { all: true })
  e.keys.forEach((k, i) => {
    const name = k.split("/")[0]
    if (name.includes("#")) n.addModifier(new Accidental("#"), i)
    else if (name.length > 1) n.addModifier(new Accidental("b"), i)
  })
  paint(n, color)
  return n
}
const rest = (d, clef) => {
  const code = CODE[d]
  const n = new StaveNote({ keys: [clef === "bass" ? "d/3" : "b/4"], duration: code + "r", clef })
  if (dotted(code)) Dot.buildAndAttach([n], { all: true })
  return n
}
const tab = (e, d, color) => {
  const n = new TabNote({ positions: [{ str: e.string || 1, fret: Math.max(0, e.fret ?? 0) }], duration: CODE[d] })
  paint(n, color)
  return n
}

// One hand/lane of one bar: events in order, gaps filled with rests.
function lane(evs, beats, mk, mkRest) {
  const out = []
  let cur = 0
  const fill = (len) => parts(len).forEach((d) => out.push({ n: mkRest(d) }))
  evs.forEach((e) => {
    if (e.t > cur + 1e-6) fill(e.t - cur)
    const d = parts(e.d)[0] || 0.25
    out.push({ n: mk(e, d), e })
    cur = e.t + d
  })
  if (cur < beats - 1e-6) fill(beats - cur)
  return out
}

// view: piano -> both | treble | bass ; guitar -> staff+tab | staff | tab
// Colours: green = played, blue = current, red = wrong key on the current step.
export function drawScore(el, { bars, ts, beats, instrument, view, step, wrong, onSeek }) {
  el.innerHTML = ""
  if (!bars.length) return
  const piano = instrument === "piano"
  const lanes = (piano ? [view !== "bass" && "treble", view !== "treble" && "bass"] : [view !== "tab" && "treble", view !== "staff" && "tab"]).filter(Boolean)
  const rowH = lanes.length * LANE_H + 50
  const evs = (b, l) => (l === "bass" ? b.lh : b.rh)
  const wOf = (b) => Math.max(190, 60 + 36 * Math.max(...lanes.map((l) => evs(b, l).length), 1))

  const rows = []
  let cur = [], used = 0
  bars.forEach((b, bi) => {
    let w = wOf(b) + (bi === 0 ? 30 : 0)
    if (cur.length && used + w + 0 > ROW_W) { rows.push(cur); cur = []; used = 0 }
    if (!cur.length) w = wOf(b) + CLEF_W + (bi === 0 ? 30 : 0)
    cur.push({ bi, w, first: !cur.length }); used += w
  })
  rows.push(cur)

  const r = new Renderer(el, Renderer.Backends.SVG)
  r.resize(ROW_W + 40, rows.length * rowH + 20)
  const ctx = r.getContext()
  const colorFor = (s) => (s < step ? "#1a8f3c" : s === step ? (wrong ? "#e11" : "#06c") : "#000")
  const clicks = []

  rows.forEach((row, ri) => {
    let x = 10
    row.forEach(({ bi, w, first }) => {
      const b = bars[bi]
      const staves = {}
      lanes.forEach((l, li) => {
        const y = 40 + ri * rowH + li * LANE_H
        const s = l === "tab" ? new TabStave(x, y, w) : new Stave(x, y, w)
        if (first) l === "tab" ? s.addTabGlyph() : s.addClef(l)
        if (bi === 0 && l !== "tab") s.addTimeSignature(ts)
        staves[l] = s
      })
      const sx = Math.max(...Object.values(staves).map((s) => s.getNoteStartX()))
      Object.values(staves).forEach((s) => { s.setNoteStartX(sx); s.setContext(ctx).draw() })
      if (staves.treble && staves.bass) {
        if (first) {
          new StaveConnector(staves.treble, staves.bass).setType("brace").setContext(ctx).draw()
          new StaveConnector(staves.treble, staves.bass).setType("singleLeft").setContext(ctx).draw()
        }
        new StaveConnector(staves.treble, staves.bass).setType("singleRight").setContext(ctx).draw()
      }
      const voices = []
      lanes.forEach((l) => {
        const items = l === "tab"
          ? lane(evs(b, l), beats, (e, d) => tab(e, d, colorFor(e.step)), (d) => new GhostNote({ duration: CODE[d] }))
          : lane(evs(b, l), beats, (e, d) => note(e, d, l, colorFor(e.step)), (d) => rest(d, l))
        voices.push({ v: new Voice({ num_beats: beats, beat_value: 4 }).setStrict(false).addTickables(items.map((i) => i.n)), s: staves[l], items })
      })
      const first1 = voices[0].items.find((i) => i.e && i.n instanceof StaveNote)
      if (b.chord?.name && first1) first1.n.addModifier(new Annotation(b.chord.name).setVerticalJustification(Annotation.VerticalJustify.TOP), 0)
      const f = new Formatter()
      voices.forEach(({ v }) => f.joinVoices([v]))
      f.format(voices.map(({ v }) => v), w - (sx - x) - 20)
      voices.forEach(({ v, s, items }) => {
        v.draw(ctx, s)
        items.forEach(({ n, e }) => { if (e && e.step != null) clicks.push([n, e.step]) })
      })
      x += w
    })
  })
  // clicking a note jumps the practice position to it
  clicks.forEach(([n, s]) => {
    const g = n.getSVGElement?.()
    if (g) { g.style.cursor = "pointer"; g.addEventListener("click", () => onSeek(s)) }
  })
}

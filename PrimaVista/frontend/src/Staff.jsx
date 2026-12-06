import { useEffect, useRef } from "react"
import { Renderer, Stave, TabStave, StaveNote, TabNote, Voice, Formatter, Accidental, Dot, StaveConnector, Annotation } from "vexflow"
import { bassLine } from "./music.js"

const DUR = { 0.5: "8", 1: "q", 1.5: "qd", 2: "h", 3: "hd", 4: "w" }
const PER_ROW = 4, BAR_W = 250, FIRST_EXTRA = 60, LANE_H = 100

const paint = (n, c) => n.setStyle({ fillStyle: c, strokeStyle: c })

function mk(keys, dur, clef, color) {
  const code = DUR[dur]
  const n = new StaveNote({ keys, duration: code.replace("d", ""), clef })
  if (code.includes("d")) Dot.buildAndAttach([n], { all: true })
  keys.forEach((k, i) => {
    const name = k.split("/")[0]
    if (name.includes("#")) n.addModifier(new Accidental("#"), i)
    else if (name.length > 1) n.addModifier(new Accidental("b"), i)
  })
  paint(n, color)
  return n
}

function mkTab(note, color) {
  const code = DUR[note.beats]
  const t = new TabNote({ positions: [{ str: note.string || 1, fret: Math.max(0, note.fret) }], duration: code.replace("d", "") })
  if (code.includes("d")) Dot.buildAndAttach([t], { all: true })
  paint(t, color)
  return t
}

// view: piano -> both | treble | bass ; guitar -> staff+tab | staff | tab
// stepOf[bar] = index of the bar's first step. Green = played, red = wrong key on current step, blue = current.
export default function Staff({ exercise, instrument, view, step, wrong, stepOf }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.innerHTML = ""
    if (!exercise) return
    const grand = instrument === "piano"
    const lanes = grand
      ? [view !== "bass" && "treble", view !== "treble" && "bass"]
      : [view !== "tab" && "treble", view !== "staff" && "tab"]
    const active = lanes.filter(Boolean)
    const rowH = active.length * LANE_H + 50
    const rows = Math.ceil(exercise.bars.length / PER_ROW)
    const r = new Renderer(el, Renderer.Backends.SVG)
    r.resize(PER_ROW * BAR_W + FIRST_EXTRA + 20, rows * rowH + 20)
    const ctx = r.getContext()
    const ts = exercise.timeSignature
    const [num, den] = ts.split("/")
    const beats = (num * 4) / den
    const colorFor = (s) => (s < step ? "#1a8f3c" : s === step && wrong ? "#e11" : s === step ? "#06c" : "#000")

    exercise.bars.forEach((bar, bi) => {
      const row = Math.floor(bi / PER_ROW), col = bi % PER_ROW
      const x = 10 + col * BAR_W + (col ? FIRST_EXTRA : 0)
      const w = BAR_W + (col ? 0 : FIRST_EXTRA)
      const staves = {}
      active.forEach((lane, li) => {
        const y = 40 + row * rowH + li * LANE_H
        const s = lane === "tab" ? new TabStave(x, y, w) : new Stave(x, y, w)
        if (col === 0) lane === "tab" ? s.addTabGlyph() : s.addClef(lane)
        if (bi === 0 && lane !== "tab") s.addTimeSignature(ts)
        staves[lane] = s
      })
      const sx = Math.max(...Object.values(staves).map((s) => s.getNoteStartX()))
      Object.values(staves).forEach((s) => { s.setNoteStartX(sx); s.setContext(ctx).draw() })
      if (staves.treble && staves.bass) {
        if (col === 0) {
          new StaveConnector(staves.treble, staves.bass).setType("brace").setContext(ctx).draw()
          new StaveConnector(staves.treble, staves.bass).setType("singleLeft").setContext(ctx).draw()
        }
        new StaveConnector(staves.treble, staves.bass).setType("singleRight").setContext(ctx).draw()
      }

      let labeled = false
      const label = (n) => {
        if (labeled) return
        labeled = true
        n.addModifier(new Annotation(bar.chord.name).setVerticalJustification(Annotation.VerticalJustify.TOP), 0)
      }
      const voices = []
      active.forEach((lane) => {
        let notes
        if (lane === "treble") notes = bar.melody.map((n, i) => mk([n.key], n.beats, "treble", colorFor(stepOf[bi] + i)))
        else if (lane === "tab") notes = bar.melody.map((n, i) => mkTab(n, colorFor(stepOf[bi] + i)))
        else if (view === "bass") notes = bassLine(bar, beats).map((n, i) => mk([n.key], 1, "bass", colorFor(stepOf[bi] + i)))
        else notes = [mk(bar.chord.keys, beats, "bass", colorFor(stepOf[bi]))]
        label(notes[0])
        const v = new Voice({ num_beats: beats, beat_value: 4 }).setStrict(false).addTickables(notes)
        voices.push([v, staves[lane]])
      })
      const f = new Formatter()
      voices.forEach(([v]) => f.joinVoices([v]))
      f.format(voices.map(([v]) => v), w - (sx - x) - 20)
      voices.forEach(([v, s]) => v.draw(ctx, s))
    })
  }, [exercise, instrument, view, step, wrong, stepOf])
  return <div ref={ref} style={{ background: "#fff", borderRadius: 8, overflowX: "auto", padding: 8 }} />
}

import { useEffect, useMemo, useRef, useState } from "react"
import Staff from "./Staff.jsx"
import { bassLine } from "./music.js"

const NOTE_NAMES = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"]
const STRINGS = ["All strings","1 (high E)","2 (B)","3 (G)","4 (D)","5 (A)","6 (low E)"]

export default function App() {
  const [opts, setOpts] = useState({ instrument: "piano", ts: "4/4", bars: 8, lowOct: 3, highOct: 5, accidentals: "none", string: 0, piece: "", view: "both" })
  const [pieces, setPieces] = useState([])
  const [ex, setEx] = useState(null)
  const [step, setStep] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [mistakes, setMistakes] = useState(0)
  const [midiState, setMidiState] = useState("not connected")
  const [lastKey, setLastKey] = useState("")
  const gotRef = useRef(new Set())
  const set = (k, v) => setOpts((o) => ({ ...o, [k]: v }))

  // A step = notes that must sound together: the melody note, plus the bar chord on beat 1 (piano only).
  const { steps, stepOf } = useMemo(() => {
    const steps = [], stepOf = []
    if (!ex) return { steps, stepOf }
    const [num, den] = ex.timeSignature.split("/")
    const beats = (num * 4) / den
    const piano = opts.instrument === "piano", v = opts.view
    ex.bars.forEach((b) => {
      stepOf.push(steps.length)
      if (piano && v === "bass") bassLine(b, beats).forEach((n) => steps.push(new Set([n.midi])))
      else b.melody.forEach((n, i) => {
        const need = new Set([n.midi])
        if (piano && v === "both" && i === 0) b.chord.midis.forEach((m) => need.add(m))
        steps.push(need)
      })
    })
    return { steps, stepOf }
  }, [ex, opts.instrument, opts.view])

  const load = async () => {
    const res = await fetch("/api/exercise?" + new URLSearchParams(opts))
    setEx(await res.json()); setStep(0); setWrong(false); setMistakes(0); gotRef.current = new Set()
  }
  useEffect(() => { fetch("/api/pieces").then((r) => r.json()).then(setPieces).catch(() => {}) }, [])
  useEffect(() => { load() }, [opts.instrument])
  useEffect(() => { setStep(0); setWrong(false); gotRef.current = new Set() }, [opts.view])

  const handler = useRef()
  handler.current = (midi) => {
    setLastKey(NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1))
    const need = steps[step]
    if (!need) return
    if (need.has(midi)) {
      gotRef.current.add(midi)
      if (gotRef.current.size === need.size) { gotRef.current = new Set(); setWrong(false); setStep((s) => s + 1) }
    } else { setWrong(true); setMistakes((m) => m + 1) }
  }

  const connect = async () => {
    if (!navigator.requestMIDIAccess) return setMidiState("Web MIDI unsupported - use Chrome or Edge")
    try {
      const access = await navigator.requestMIDIAccess()
      const hook = () => {
        const ins = [...access.inputs.values()]
        ins.forEach((i) => { i.onmidimessage = (e) => { const [st, n, v] = e.data; if ((st & 0xf0) === 0x90 && v > 0) handler.current(n) } })
        setMidiState(ins.length ? "connected: " + ins.map((i) => i.name).join(", ") : "no MIDI device found")
      }
      access.onstatechange = hook; hook()
    } catch { setMidiState("permission denied") }
  }

  const done = steps.length > 0 && step >= steps.length
  const sel = { padding: 4 }
  const Pick = ({ label, k, items, num }) => (
    <label>{label}<br />
      <select style={sel} value={opts[k]} onChange={(e) => set(k, num ? +e.target.value : e.target.value)}>
        {items.map((v) => <option key={v}>{v}</option>)}</select></label>
  )
  return (
    <div style={{ fontFamily: "system-ui", maxWidth: 1100, margin: "0 auto", padding: 16 }}>
      <h2>Sight Reading Trainer</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "end", marginBottom: 12 }}>
        <label>Instrument<br />
          <select style={sel} value={opts.instrument} onChange={(e) => setOpts((o) => ({ ...o, instrument: e.target.value, view: e.target.value === "piano" ? "both" : "staff+tab" }))}>
            <option value="piano">Piano (grand staff)</option><option value="guitar">Guitar (treble)</option></select></label>
        <label>Show<br /><select style={sel} value={opts.view} onChange={(e) => set("view", e.target.value)}>
          {(opts.instrument === "piano"
            ? [["both", "Both hands"], ["treble", "Right hand (treble)"], ["bass", "Left hand (bass)"]]
            : [["staff+tab", "Staff + tab"], ["staff", "Staff only"], ["tab", "Tab only"]]
          ).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <Pick label="Time" k="ts" items={["2/4", "3/4", "4/4"]} />
        <Pick label="Bars" k="bars" items={[5, 6, 7, 8, 9, 10]} num />
        <label>Accidentals<br />
          <select style={sel} value={opts.accidentals} onChange={(e) => set("accidentals", e.target.value)}>
            <option value="none">None</option><option value="sharps">Sharps</option><option value="flats">Flats</option></select></label>
        {opts.instrument === "piano" ? (<>
          <Pick label="Lowest octave" k="lowOct" items={[1, 2, 3, 4, 5, 6]} num />
          <Pick label="Highest octave" k="highOct" items={[2, 3, 4, 5, 6, 7]} num />
        </>) : (
          <label>String<br /><select style={sel} value={opts.string} onChange={(e) => set("string", +e.target.value)}>
            {STRINGS.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></label>
        )}
        <label>Source<br /><select style={sel} value={opts.piece} onChange={(e) => set("piece", e.target.value)}>
          <option value="">Generated</option>{pieces.map((p) => <option key={p}>{p}</option>)}</select></label>
        <button onClick={load}>New exercise</button>
        <button onClick={connect}>Connect MIDI</button>
      </div>
      <div style={{ fontSize: 13, color: "#555", marginBottom: 8 }}>
        MIDI: {midiState} {lastKey && `| last key: ${lastKey}`} | mistakes: {mistakes} | {done ? "Done!" : `step ${Math.min(step + 1, steps.length)} of ${steps.length}`}
      </div>
      <Staff exercise={ex} instrument={opts.instrument} view={opts.view} step={step} wrong={wrong} stepOf={stepOf} />
      <p style={{ fontSize: 13, color: "#555" }}>
        {ex?.title}. Piano: melody = right hand, chord on beat 1 = left hand; with only the bass staff shown, the chord is broken into one note per beat. Guitar: staff notes are shown as written and the tab shows string/fret; play the staff pitches on your piano.
      </p>
    </div>
  )
}

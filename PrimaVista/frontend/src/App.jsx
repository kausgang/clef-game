import { useEffect, useMemo, useRef, useState } from "react"
import Staff from "./Staff.jsx"
import { build, parseMidi } from "./music.js"

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
const STRINGS = ["All strings", "1 (high E)", "2 (B)", "3 (G)", "4 (D)", "5 (A)", "6 (low E)"]
const UPLOAD = "__upload__"

export default function App() {
  const [opts, setOpts] = useState({ instrument: "piano", ts: "4/4", bars: 8, lowOct: 3, highOct: 5, accidentals: "none", string: 0, piece: "", view: "both" })
  const [pieces, setPieces] = useState([])
  const [ex, setEx] = useState(null)
  const [up, setUp] = useState(null) // uploaded MIDI piece (all bars)
  const [from, setFrom] = useState(0) // first bar shown of an uploaded piece
  const [msg, setMsg] = useState("")
  const [step, setStep] = useState(0)
  const [wrong, setWrong] = useState(false)
  const [mistakes, setMistakes] = useState(0)
  const [midiState, setMidiState] = useState("not connected")
  const [lastKey, setLastKey] = useState("")
  const gotRef = useRef(new Set())
  const set = (k, v) => setOpts((o) => ({ ...o, [k]: v }))

  const shown = useMemo(
    () => (opts.piece === UPLOAD && up ? { title: up.title, timeSignature: up.timeSignature, bars: up.bars.slice(from, from + opts.bars) } : ex),
    [opts.piece, up, from, opts.bars, ex])
  const built = useMemo(() => (shown ? build(shown, opts.view, opts.instrument) : { bars: [], steps: [], beats: 4 }), [shown, opts.view, opts.instrument])
  const steps = built.steps

  const reset = () => { gotRef.current = new Set(); setStep(0); setWrong(false); setMistakes(0) }
  const load = async () => {
    if (opts.piece === UPLOAD) return reset()
    const res = await fetch("/api/exercise?" + new URLSearchParams(opts))
    setEx(await res.json()); reset()
  }
  useEffect(() => { fetch("/api/pieces").then((r) => r.json()).then(setPieces).catch(() => {}) }, [])
  useEffect(() => { load() }, [opts.instrument, opts.piece])
  useEffect(() => { reset() }, [opts.view, from, opts.bars, up])

  // jump to any step (clicking a note, Back, Restart bar, arrow keys)
  const seek = (n) => { gotRef.current = new Set(); setWrong(false); setStep(Math.max(0, Math.min(n, steps.length))) }
  const restartBar = () => {
    const b = steps[Math.min(step, steps.length - 1)]?.bar
    const i = steps.findIndex((s) => s.bar === b)
    seek(i < 0 ? 0 : i)
  }
  const keys = useRef()
  keys.current = (e) => { if (e.key === "ArrowLeft") seek(step - 1); if (e.key === "ArrowRight") seek(step + 1) }
  useEffect(() => {
    const f = (e) => { if (!["INPUT", "SELECT", "TEXTAREA"].includes(e.target.tagName)) keys.current(e) }
    window.addEventListener("keydown", f)
    return () => window.removeEventListener("keydown", f)
  }, [])

  const handler = useRef()
  handler.current = (midi) => {
    setLastKey(NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1))
    const need = steps[step]?.need
    if (!need) return
    if (need.has(midi)) {
      gotRef.current.add(midi)
      if (gotRef.current.size === need.size) { gotRef.current = new Set(); setWrong(false); setStep((s) => s + 1) }
    } else { setWrong(true); setMistakes((m) => m + 1) }
  }

  const connect = async () => {
    if (!navigator.requestMIDIAccess) return setMidiState("Web MIDI unsupported - use Chrome or Edge over https:// or localhost")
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

  const onFile = async (e) => {
    const f = e.target.files[0]
    e.target.value = ""
    if (!f) return
    if (/\.pdf$/i.test(f.name)) return setMsg("A sheet-music PDF is a picture, so the notes can't be read from it here. Convert it to a MIDI file first (see the README), then upload the .mid file.")
    try {
      const p = parseMidi(await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, ""))
      setUp(p); setFrom(0); set("piece", UPLOAD)
      setMsg(`Loaded "${p.title}": ${p.bars.length} bars in ${p.timeSignature}. Use the section buttons to move through it.`)
    } catch (err) { setMsg("Could not read that file: " + err.message) }
  }

  const done = steps.length > 0 && step >= steps.length
  const sel = { padding: 4 }
  const Pick = ({ label, k, items, num }) => (
    <label>{label}<br />
      <select style={sel} value={opts[k]} onChange={(e) => set(k, num ? +e.target.value : e.target.value)}>
        {items.map((v) => <option key={v}>{v}</option>)}</select></label>
  )
  const isUp = opts.piece === UPLOAD && up
  return (
    <div style={{ fontFamily: "system-ui", maxWidth: 1150, margin: "0 auto", padding: 16 }}>
      <h2>PrimaVista</h2>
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
          <option value="">Generated</option>
          {pieces.map((p) => <option key={p}>{p}</option>)}
          {up && <option value={UPLOAD}>My file: {up.title}</option>}</select></label>
        <label>Upload MIDI / PDF<br /><input type="file" accept=".mid,.midi,.pdf" onChange={onFile} /></label>
        <button onClick={load}>New exercise</button>
        <button onClick={connect}>Connect MIDI</button>
      </div>
      {msg && <div style={{ fontSize: 13, color: "#a50", marginBottom: 8 }}>{msg}</div>}
      {isUp && (
        <div style={{ fontSize: 13, marginBottom: 8 }}>
          Bars {from + 1}–{Math.min(from + opts.bars, up.bars.length)} of {up.bars.length}{" "}
          <button disabled={from === 0} onClick={() => setFrom(Math.max(0, from - opts.bars))}>◀ Previous section</button>{" "}
          <button disabled={from + opts.bars >= up.bars.length} onClick={() => setFrom(from + opts.bars)}>Next section ▶</button>
        </div>
      )}
      <div style={{ fontSize: 13, color: "#555", marginBottom: 8 }}>
        MIDI: {midiState} {lastKey && `| last key: ${lastKey}`} | mistakes: {mistakes} | {done ? "Done!" : `step ${Math.min(step + 1, steps.length)} of ${steps.length}`}{" "}
        <button onClick={() => seek(step - 1)} disabled={step === 0}>◀ Back</button>{" "}
        <button onClick={restartBar}>↺ Restart bar</button>
      </div>
      <Staff bars={built.bars} ts={shown?.timeSignature || "4/4"} beats={built.beats} instrument={opts.instrument} view={opts.view} step={step} wrong={wrong} onSeek={seek} />
      <p style={{ fontSize: 13, color: "#555" }}>
        {shown?.title}. Click any note to jump to it (or use the ← → keys). Piano: melody = right hand, chord = left hand; with only the bass staff shown you play the chord on every beat.
        Guitar: staff notes are shown as written and the tab shows string/fret; play the staff pitches on your piano.
      </p>
    </div>
  )
}

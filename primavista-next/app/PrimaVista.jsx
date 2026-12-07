"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import Staff from "./Staff"
import { build, parseMidi } from "../lib/music"

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
const STRINGS = ["All strings", "1 (high E)", "2 (B)", "3 (G)", "4 (D)", "5 (A)", "6 (low E)"]
const UPLOAD = "__upload__"

export default function PrimaVista() {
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
  const [theme, setTheme] = useState("light")
  useEffect(() => { setTheme(document.documentElement.dataset.theme || "light") }, [])
  const toggleTheme = () => {
    const t = theme === "dark" ? "light" : "dark"
    setTheme(t); document.documentElement.dataset.theme = t
    try { localStorage.setItem("pv-theme", t) } catch {}
  }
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
  const isUp = opts.piece === UPLOAD && up
  const connected = midiState.startsWith("connected")
  const pct = steps.length ? Math.round((Math.min(step, steps.length) / steps.length) * 100) : 0
  const pick = (label, k, items, num) => (
    <label className="field"><span>{label}</span>
      <select value={opts[k]} onChange={(e) => set(k, num ? +e.target.value : e.target.value)}>
        {items.map((v) => <option key={v}>{v}</option>)}</select></label>
  )
  return (
    <main className="wrap">
      <header className="top">
        <div><h1>PrimaVista</h1><p className="sub">Sight-reading practice for piano and guitar</p></div>
        <button className="btn ghost" onClick={toggleTheme} aria-label="Toggle dark mode">{theme === "dark" ? "☀ Light" : "🌙 Dark"}</button>
      </header>

      <section className="card">
        <div className="grid">
          <label className="field"><span>Instrument</span>
            <select value={opts.instrument} onChange={(e) => setOpts((o) => ({ ...o, instrument: e.target.value, view: e.target.value === "piano" ? "both" : "staff+tab" }))}>
              <option value="piano">Piano (grand staff)</option><option value="guitar">Guitar (treble)</option></select></label>
          <label className="field"><span>Show</span>
            <select value={opts.view} onChange={(e) => set("view", e.target.value)}>
              {(opts.instrument === "piano"
                ? [["both", "Both hands"], ["treble", "Right hand (treble)"], ["bass", "Left hand (bass)"]]
                : [["staff+tab", "Staff + tab"], ["staff", "Staff only"], ["tab", "Tab only"]]
              ).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          {pick("Time", "ts", ["2/4", "3/4", "4/4"])}
          {pick("Bars", "bars", [5, 6, 7, 8, 9, 10], true)}
          <label className="field"><span>Accidentals</span>
            <select value={opts.accidentals} onChange={(e) => set("accidentals", e.target.value)}>
              <option value="none">None</option><option value="sharps">Sharps</option><option value="flats">Flats</option></select></label>
          {opts.instrument === "piano" ? (<>
            {pick("Lowest octave", "lowOct", [1, 2, 3, 4, 5, 6], true)}
            {pick("Highest octave", "highOct", [2, 3, 4, 5, 6, 7], true)}
          </>) : (
            <label className="field"><span>String</span>
              <select value={opts.string} onChange={(e) => set("string", +e.target.value)}>
                {STRINGS.map((s, i) => <option key={s} value={i}>{s}</option>)}</select></label>
          )}
          <label className="field"><span>Source</span>
            <select value={opts.piece} onChange={(e) => set("piece", e.target.value)}>
              <option value="">Generated</option>
              {pieces.map((p) => <option key={p}>{p}</option>)}
              {up && <option value={UPLOAD}>My file: {up.title}</option>}</select></label>
        </div>
        <div className="actions">
          <button className="btn primary" onClick={load}>New exercise</button>
          <button className="btn" onClick={connect}>Connect MIDI</button>
          <label className="btn">Upload MIDI / PDF<input type="file" hidden accept=".mid,.midi,.pdf" onChange={onFile} /></label>
        </div>
      </section>

      {msg && <div className="notice">{msg}</div>}
      {isUp && (
        <div className="nav">
          <span>Bars {from + 1}–{Math.min(from + opts.bars, up.bars.length)} of {up.bars.length}</span>
          <button className="btn small" disabled={from === 0} onClick={() => setFrom(Math.max(0, from - opts.bars))}>◀ Previous section</button>
          <button className="btn small" disabled={from + opts.bars >= up.bars.length} onClick={() => setFrom(from + opts.bars)}>Next section ▶</button>
        </div>
      )}

      <div className="status">
        <span className="chip"><i className={"dot " + (connected ? "on" : "")} /> MIDI: {midiState}</span>
        {lastKey && <span className="chip">Last key: {lastKey}</span>}
        <span className="chip">Mistakes: {mistakes}</span>
        <span className="chip">{done ? "Done!" : `Step ${Math.min(step + 1, steps.length)} of ${steps.length}`}</span>
        <span className="spacer" />
        <button className="btn small" onClick={() => seek(step - 1)} disabled={step === 0}>◀ Back</button>
        <button className="btn small" onClick={restartBar}>↺ Restart bar</button>
      </div>
      <div className="bar"><i style={{ width: pct + "%" }} /></div>

      <Staff bars={built.bars} ts={shown?.timeSignature || "4/4"} beats={built.beats} instrument={opts.instrument} view={opts.view} step={step} wrong={wrong} onSeek={seek} />

      <p className="help">
        <b>{shown?.title}</b>. Click any note to jump to it (or use the ← → keys). Piano: melody = right hand, chord = left hand; with only the bass staff shown you play the chord on every beat.
        Guitar: staff notes are shown as written and the tab shows string/fret; play the staff pitches on your piano.
      </p>
    </main>
  )
}

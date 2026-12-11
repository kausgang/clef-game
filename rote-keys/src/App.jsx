import { useEffect, useMemo, useRef, useState } from 'react'
import { parseMidi, demoSong, totalBars, buildEvents, playNote, name, isBlack, step } from './music.js'

const S = 10, ML = 64, CW = 66
const COL = { R: '#2457d6', L: '#d9480f' }

function Staff({ events, cur, names, hand, onPick }) {
  const showT = hand !== 'L', showB = hand !== 'R'
  const yT = 50, yTb = yT + 4 * S
  const yB = showT ? yTb + 70 : yT, yBb = yB + 4 * S
  const bottom = showB ? yBb : yTb
  const xs = []; let x = ML, prev = null; const bars = []
  events.forEach(e => {
    if (prev !== null && e.bar !== prev) { x += 14; bars.push(x - 10) }
    xs.push(x + CW / 2); x += CW; prev = e.bar
  })
  const width = x + 20
  const maxStack = Math.max(1, ...events.map(e => e.notes.length))
  const height = bottom + 34 + maxStack * 15
  const lines = (top, key) => [0,1,2,3,4].map(i => <line key={key + i} x1={ML - 20} x2={width - 10} y1={top + i * S} y2={top + i * S} stroke="var(--ink)" strokeWidth="1" />)
  const staffOf = n => (showT && showB ? (n.hand === 'R' ? 'T' : 'B') : showT ? 'T' : 'B')
  const ypos = (n, st) => st === 'T' ? yTb - (step(n.midi) - 30) * S / 2 : yBb - (step(n.midi) - 18) * S / 2
  return (
    <svg className="staff" width={width} height={height} role="img" aria-label="Staff">
      {showT && lines(yT, 't')}{showB && lines(yB, 'b')}
      {showT && <text x="8" y={yTb + 4} fontSize="52" className="clef">𝄞</text>}
      {showB && <text x="8" y={yB + 32} fontSize="46" className="clef">𝄢</text>}
      {showT && showB && <line x1={ML - 20} x2={ML - 20} y1={yT} y2={yBb} stroke="var(--ink)" />}
      {bars.map((bx, i) => <g key={i}>{showT && <line x1={bx} x2={bx} y1={yT} y2={yTb} stroke="var(--ink)" />}{showB && <line x1={bx} x2={bx} y1={yB} y2={yBb} stroke="var(--ink)" />}</g>)}
      {events.map((e, i) => {
        const cx = xs[i], isCur = i === cur
        const placed = {}; const out = []
        ;['T', 'B'].forEach(st => {
          let last = null, lastDisp = false
          e.notes.filter(n => staffOf(n) === st).forEach(n => {
            const s = step(n.midi), disp = last !== null && s - last === 1 && !lastDisp
            last = s; lastDisp = disp
            const y = ypos(n, st), nx = cx + (disp ? 12 : 0)
            const bot = st === 'T' ? 30 : 18, top = bot + 8
            for (let l = bot - 2; l >= s; l -= 2) { const ly = st === 'T' ? yTb - (l - 30) * S / 2 : yBb - (l - 18) * S / 2; out.push(<line key={'lb' + n.midi + l} x1={nx - 11} x2={nx + 11} y1={ly} y2={ly} stroke="var(--ink)" />) }
            for (let l = top + 2; l <= s; l += 2) { const ly = st === 'T' ? yTb - (l - 30) * S / 2 : yBb - (l - 18) * S / 2; out.push(<line key={'lt' + n.midi + l} x1={nx - 11} x2={nx + 11} y1={ly} y2={ly} stroke="var(--ink)" />) }
            const c = COL[n.hand], hollow = e.dur >= 2
            out.push(<g key={n.midi}>
              {isBlack(n.midi) && <text x={nx - 17} y={y + 5} fontSize="15" fill={c}>♯</text>}
              <ellipse cx={nx} cy={y} rx="6.5" ry="4.8" transform={`rotate(-20 ${nx} ${y})`} fill={hollow ? 'var(--paper)' : c} stroke={c} strokeWidth="2" />
              {e.dur < 4 && <line x1={nx + 6} x2={nx + 6} y1={y} y2={y - 30} stroke={c} strokeWidth="1.5" />}
            </g>)
          })
        })
        return <g key={i} onClick={() => onPick(i)} style={{ cursor: 'pointer' }}>
          <rect x={cx - CW / 2 + 2} y="8" width={CW - 4} height={height - 14} rx="6" fill={isCur ? 'var(--hl)' : 'transparent'} />
          {out}
          {names && [...e.notes].reverse().map((n, k) => <text key={n.midi} x={cx} y={bottom + 28 + k * 15} textAnchor="middle" fontSize={isCur ? 14 : 12} fontWeight={isCur ? 700 : 500} fill={COL[n.hand]}>{name(n.midi)}</text>)}
        </g>
      })}
    </svg>
  )
}

function Piano({ lo, hi, cur, next, pressed, onKey }) {
  const W = 26, whites = []
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m)
  const wi = {}; whites.forEach((m, i) => { wi[m] = i })
  const fill = (m, black) => {
    if (pressed.has(m)) return cur.has(m) ? '#2f9e44' : '#e03131'
    if (cur.has(m)) return COL[cur.get(m)]
    if (next.has(m)) return black ? '#8a7a2a' : '#f3e08a'
    return black ? '#1b2430' : '#fff'
  }
  const label = m => (m % 12 === 0 || cur.has(m)) ? name(m) : null
  const blacks = []; for (let m = lo; m <= hi; m++) if (isBlack(m)) blacks.push(m)
  return (
    <svg className="piano" viewBox={`0 0 ${whites.length * W} 128`} role="group" aria-label="Piano">
      {whites.map(m => <g key={m} onMouseDown={() => onKey(m)} style={{ cursor: 'pointer' }}>
        <rect x={wi[m] * W} y="0" width={W} height="124" fill={fill(m)} stroke="#1b2430" rx="3" />
        {label(m) && <text x={wi[m] * W + W / 2} y="118" textAnchor="middle" fontSize="9" fill={cur.has(m) || pressed.has(m) ? '#fff' : '#5b6675'}>{name(m)}</text>}
      </g>)}
      {blacks.map(m => <g key={m} onMouseDown={() => onKey(m)} style={{ cursor: 'pointer' }}>
        <rect x={wi[m - 1] * W + W * 0.66} y="0" width={W * 0.64} height="76" fill={fill(m, true)} stroke="#000" rx="2" />
        {cur.has(m) && <text x={wi[m - 1] * W + W} y="68" textAnchor="middle" fontSize="8" fill="#fff">{name(m)}</text>}
      </g>)}
    </svg>
  )
}

export default function App() {
  const [song, setSong] = useState(demoSong)
  const [hand, setHand] = useState('R')
  const [split, setSplit] = useState('tracks')
  const [from, setFrom] = useState(1)
  const [to, setTo] = useState(2)
  const [cur, setCur] = useState(0)
  const [names, setNames] = useState(true)
  const [wait, setWait] = useState(false)
  const [loop, setLoop] = useState(true)
  const [bpm, setBpm] = useState(70)
  const [playing, setPlaying] = useState(false)
  const [pressed, setPressed] = useState(new Set())
  const [msg, setMsg] = useState('')
  const [midiIn, setMidiIn] = useState('')
  const nBars = useMemo(() => totalBars(song), [song])
  const events = useMemo(() => buildEvents(song, hand, split, from, to), [song, hand, split, from, to])
  useEffect(() => { setCur(0); stop() }, [song, hand, split, from, to])
  const curMap = useMemo(() => new Map((events[cur]?.notes || []).map(n => [n.midi, n.hand])), [events, cur])
  const nextSet = useMemo(() => new Set((events[cur + 1]?.notes || []).map(n => n.midi)), [events, cur])
  const all = events.flatMap(e => e.notes.map(n => n.midi))
  let lo = all.length ? Math.min(...all) : 48, hi = all.length ? Math.max(...all) : 72
  lo -= lo % 12; hi += 11 - (hi % 12); if (hi - lo < 23) hi = lo + 23

  const timer = useRef(), pt = useRef()
  const R = useRef(); R.current = { events, cur, bpm, loop, wait, curMap }
  function stop() { clearTimeout(timer.current); setPlaying(false) }
  function playEvent(i) { R.current.events[i]?.notes.forEach(n => playNote(n.midi, 0.8)) }
  function playFrom(i) {
    const { events: ev, bpm: b, loop: lp } = R.current
    if (!ev[i]) { if (lp && ev.length) i = 0; else return stop() }
    setCur(i); playEvent(i)
    const nxt = ev[i + 1]
    const beats = nxt ? nxt.start - ev[i].start : ev[i].dur
    timer.current = setTimeout(() => (i + 1 >= ev.length && !R.current.loop) ? stop() : playFrom(i + 1 >= ev.length ? 0 : i + 1), beats * 60000 / R.current.bpm)
  }
  const togglePlay = () => { if (playing) return stop(); if (!events.length) return; setPlaying(true); playFrom(cur) }
  const move = d => { stop(); setCur(c => Math.max(0, Math.min(R.current.events.length - 1, c + d))) }

  function press(m, sound) {
    if (sound) playNote(m)
    setPressed(p => new Set(p).add(m))
    clearTimeout(pt.current)
    pt.current = setTimeout(() => setPressed(new Set()), 1300)
  }
  useEffect(() => {
    if (!wait || !curMap.size) return
    if ([...curMap.keys()].every(m => pressed.has(m))) {
      const t = setTimeout(() => { setPressed(new Set()); setCur(c => Math.min(R.current.events.length - 1, c + 1)) }, 180)
      return () => clearTimeout(t)
    }
  }, [pressed, wait, curMap])

  async function connectMidi(manual) {
    if (!navigator.requestMIDIAccess) { if (manual) setMidiIn('This browser has no MIDI support. Use Chrome or Edge.'); return }
    try {
      const a = await navigator.requestMIDIAccess()
      const hook = () => {
        let c = 0
        a.inputs.forEach(i => { c++; i.onmidimessage = e => {
          const [s, n, v] = e.data, t = s & 0xf0
          if (t === 0x90 && v > 0) setPressed(p => new Set(p).add(n))
          else if (t === 0x80 || (t === 0x90 && v === 0)) setPressed(p => { const q = new Set(p); q.delete(n); return q })
        } })
        setMidiIn(c ? `${c} MIDI keyboard${c > 1 ? 's' : ''} connected` : (manual ? 'No MIDI keyboard found. Plug it in and press Connect again.' : ''))
      }
      hook(); a.onstatechange = hook
    } catch { if (manual) setMidiIn('MIDI access was blocked. Allow it in the site settings, then press Connect again.') }
  }
  useEffect(() => { connectMidi(false) }, [])

  useEffect(() => {
    const h = e => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return
      const k = e.key
      if (k === 'ArrowRight') { e.preventDefault(); move(1); playEvent(Math.min(R.current.events.length - 1, R.current.cur + 1)) }
      else if (k === 'ArrowLeft') { e.preventDefault(); move(-1); playEvent(Math.max(0, R.current.cur - 1)) }
      else if (k === 'Home') { e.preventDefault(); stop(); setCur(0) }
      else if (k === 'End') { e.preventDefault(); stop(); setCur(Math.max(0, R.current.events.length - 1)) }
      else if (k === ' ') { e.preventDefault(); e.target.blur?.(); playEvent(R.current.cur) }
      else if (k === 'p' || k === 'P') togglePlay()
      else if (k === 'n' || k === 'N') setNames(v => !v)
      else if (k === 'w' || k === 'W') setWait(v => !v)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })
  useEffect(() => { document.querySelector('.cur-anchor')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }) }, [cur, events])

  async function onFile(e) {
    const f = e.target.files[0]; if (!f) return
    setMsg('')
    if (/\.pdf$/i.test(f.name)) return setMsg('PDF scores are images of music, so reading the notes needs optical music recognition, which is not reliable in a browser. Convert the PDF to MIDI first (for example with MuseScore or Audiveris) and load the MIDI here.')
    try {
      const s = parseMidi(await f.arrayBuffer(), f.name)
      setSong(s); setBpm(s.bpm); setFrom(1); setTo(Math.min(2, totalBars(s))); setSplit(s.multiTrack ? 'tracks' : 'pitch')
    } catch (err) { setMsg(err.message || 'Could not read that file.') }
  }
  const setRange = (a, b) => { a = Math.max(1, Math.min(nBars, a || 1)); b = Math.max(a, Math.min(nBars, b || a)); setFrom(a); setTo(b) }
  const shift = d => { const w = to - from; const a = Math.max(1, Math.min(nBars - w, from + d)); setFrom(a); setTo(a + w) }
  const e = events[cur]

  return (
    <main>
      <header><h1>Rote Keys</h1><p>{song.title} · {nBars} bars · one hand, a few bars at a time</p></header>
      <section className="controls">
        <label className="file">Load MIDI<input type="file" accept=".mid,.midi,.pdf" onChange={onFile} /></label>
        <button onClick={() => { setSong(demoSong()); setBpm(80); setFrom(1); setTo(2); setSplit('tracks'); setMsg('') }}>Demo piece</button>
        <div className="seg" role="group" aria-label="Hand">
          {[['R', 'Right hand'], ['L', 'Left hand'], ['B', 'Both']].map(([k, t]) => <button key={k} className={hand === k ? 'on' : ''} onClick={() => setHand(k)}>{t}</button>)}
        </div>
        <label>Bars <input type="number" min="1" max={nBars} value={from} onChange={ev => setRange(+ev.target.value, Math.max(+ev.target.value, to))} /> to <input type="number" min="1" max={nBars} value={to} onChange={ev => setRange(from, +ev.target.value)} /></label>
        <button onClick={() => shift(-(to - from + 1))} aria-label="Previous bars">Prev bars</button>
        <button onClick={() => shift(to - from + 1)} aria-label="Next bars">Next bars</button>
        {song.multiTrack && <label>Hands from <select value={split} onChange={ev => setSplit(ev.target.value)}><option value="tracks">MIDI tracks</option><option value="pitch">Pitch (split at C4)</option></select></label>}
      </section>
      {msg && <p className="msg" role="alert">{msg}</p>}
      <section className="controls">
        <button className="primary" onClick={togglePlay}>{playing ? 'Stop' : 'Listen'} (P)</button>
        <label>Tempo <input type="range" min="30" max="160" value={bpm} onChange={ev => setBpm(+ev.target.value)} /> {bpm}</label>
        <label><input type="checkbox" checked={loop} onChange={ev => setLoop(ev.target.checked)} /> Loop</label>
        <label><input type="checkbox" checked={names} onChange={ev => setNames(ev.target.checked)} /> Note names (N)</label>
        <label><input type="checkbox" checked={wait} onChange={ev => setWait(ev.target.checked)} /> Wait for my notes (W)</label>
        <button onClick={() => connectMidi(true)}>Connect MIDI keyboard</button>
        {midiIn && <span className="tag" role="status">{midiIn}</span>}
      </section>
      <section className="sheet">
        {events.length ? <div className="scroll"><div style={{ position: 'relative', width: 'max-content' }}>
          <Staff events={events} cur={cur} names={names} hand={hand} onPick={i => { stop(); setCur(i); playEvent(i) }} />
          <span className="cur-anchor" style={{ position: 'absolute', left: anchorX(events, cur), top: 0 }} />
        </div></div> : <p className="empty">No notes for this hand in bars {from}–{to}. Try other bars or switch hands.</p>}
      </section>
      <p className="status">{e ? <>Step <b>{cur + 1}</b> of {events.length} · bar {e.bar} · <b>{e.notes.map(n => name(n.midi)).join(' + ')}</b></> : ''}</p>
      <Piano lo={lo} hi={hi} cur={curMap} next={nextSet} pressed={pressed} onKey={m => press(m, true)} />
      <footer>← → step through notes (and hear them) · Space replays the current notes · Home/End jump · click a column to jump · click piano keys or plug in a MIDI keyboard (Chrome/Edge) to play along. Right hand blue, left hand orange; hollow heads are long notes; faint yellow key is the next note.</footer>
    </main>
  )
}
function anchorX(events, cur) {
  let x = ML, prev = null, out = ML
  events.forEach((e, i) => { if (prev !== null && e.bar !== prev) x += 14; if (i === cur) out = x + CW / 2; x += CW; prev = e.bar })
  return out
}

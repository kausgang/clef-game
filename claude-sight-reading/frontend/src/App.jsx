import { useEffect, useRef, useState } from 'react';
import Staff from './components/Staff';
import Piano from './components/Piano';
import Seg from './components/Seg';
import StatsPanel from './components/StatsPanel';
import { generateQuestion, noteFromMidi } from './music';
import { play } from './audio';
import { logAttempt } from './api';

const HINTS = {
  single: 'Press the key for the note shown.',
  multi: 'Press every key in the chord, in any order.',
  interval: 'Press both keys of the interval.',
};

export default function App() {
  const [mode, setMode] = useState('single');
  const [clef, setClef] = useState('both');
  const [labels, setLabels] = useState(true);
  const [question, setQuestion] = useState(() => generateQuestion('single', 'both'));
  const [pressed, setPressed] = useState([]);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [state, setState] = useState(''); // '', 'wrong', 'good'
  const [flash, setFlash] = useState(0);
  const [refresh, setRefresh] = useState(0);

  // refs let the pointer handler read fresh values without re-binding
  const live = useRef({});
  live.current = { question, pressed, mode, clef };
  const streakRef = useRef(0);
  const locked = useRef(false);
  const t0 = useRef(performance.now());
  const sessionId = useRef(crypto.randomUUID?.() ?? String(Date.now()));

  const next = (m = live.current.mode, c = live.current.clef) => {
    locked.current = false;
    setPressed([]);
    setState('');
    setQuestion(generateQuestion(m, c));
    t0.current = performance.now();
  };

  useEffect(() => {
    next(mode, clef);
  }, [mode, clef]);

  const log = (target, pressedMidi, correct) =>
    logAttempt({
      sessionId: sessionId.current,
      mode: live.current.mode,
      clef: live.current.question.clef,
      targetNote: noteFromMidi(target),
      pressedNote: noteFromMidi(pressedMidi),
      correct,
      responseMs: Math.round(performance.now() - t0.current),
    });

  const press = (m) => {
    play(m);
    if (locked.current) return;
    const { question: q, pressed: p } = live.current;

    if (q.mids.includes(m)) {
      if (p.includes(m)) return;
      log(m, m, true);
      t0.current = performance.now();
      const np = [...p, m];
      const n = ++streakRef.current;
      setPressed(np);
      setState('');
      setStreak(n);
      setBest((b) => Math.max(b, n));
      if (np.length === q.mids.length) {
        locked.current = true;
        setState('good');
        setTimeout(() => {
          next();
          setRefresh((r) => r + 1);
        }, 700);
      }
    } else {
      // attribute the miss to the remaining target closest in pitch to the wrong key
      const remaining = q.mids.filter((x) => !p.includes(x));
      const intended = remaining.reduce((a, b) => (Math.abs(b - m) < Math.abs(a - m) ? b : a));
      log(intended, m, false);
      streakRef.current = 0;
      setStreak(0);
      setPressed([]);
      setState('wrong');
      setFlash(m);
      setTimeout(() => setFlash(0), 350);
    }
  };

  return (
    <div className="app">
      <h1>Sight Reading Trainer</h1>
      <div className="bar">
        <Seg value={mode} onChange={setMode} options={[['single', 'Single'], ['multi', 'Multiple'], ['interval', 'Interval']]} />
        <Seg value={clef} onChange={setClef} options={[['both', 'Both'], ['treble', 'Treble'], ['bass', 'Bass']]} />
        <label>
          <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} /> Note names
        </label>
        <div className="counters">
          <div className="stat"><b>{streak}</b><span>In a row</span></div>
          <div className="stat"><b>{best}</b><span>Best</span></div>
        </div>
      </div>
      <div className="card"><Staff question={question} pressed={pressed} state={state} /></div>
      <div className="card"><Piano onKey={press} labels={labels} pressed={pressed} flash={flash} /></div>
      <p className="hint">{HINTS[mode]}</p>
      <StatsPanel refreshKey={refresh} />
    </div>
  );
}

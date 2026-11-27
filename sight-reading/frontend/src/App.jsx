import { useCallback, useEffect, useRef, useState } from 'react';
import Staff from './components/Staff';
import Piano from './components/Piano';
import Seg from './components/Seg';
import StatsPanel from './components/StatsPanel';
import { activeRange, generateQuestion, noteFromMidi } from './music';
import { play } from './audio';
import { fetchStats, logAttempt, resetStats } from './api';

const DEFAULTS = { mode: 'single', clef: 'both', labels: true, acc: false, up: 0, down: 0, focus: false, sound: true };
const loadSettings = () => {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('sr-settings') || '{}') };
  } catch {
    return DEFAULTS;
  }
};

const HINTS = {
  single: 'Press the key for the note shown.',
  multi: 'Press every key in the chord, in any order.',
  interval: 'Press both keys of the interval.',
};
const UP = ['standard (to C6)', '+1 (to C7)', '+2 (to C8)'];
const DOWN = ['standard (to E2)', '+1 (to E1)', '+2 (to A0)'];

// notes you miss more often get picked more often (needs the backend's stats)
const weightsFrom = (stats) =>
  stats ? Object.fromEntries(stats.notes.filter((n) => n.attempts >= 2).map((n) => [n.note, 1 + 6 * (1 - n.accuracy / 100)])) : null;

export default function App() {
  const [s, setS] = useState(loadSettings);
  const set = (k) => (v) => setS((p) => ({ ...p, [k]: v }));
  const [question, setQuestion] = useState(null);
  const [pressed, setPressed] = useState([]);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [state, setState] = useState(''); // '', 'wrong', 'good'
  const [flash, setFlash] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const [stats, setStats] = useState(null);
  const [offline, setOffline] = useState(false);
  const [midiIn, setMidiIn] = useState([]);

  // refs = synchronous source of truth, so rapid MIDI chords never see stale state
  const sref = useRef(s);
  sref.current = s;
  const qRef = useRef(null);
  const pressedRef = useRef([]);
  const statsRef = useRef(null);
  const streakRef = useRef(0);
  const locked = useRef(false);
  const t0 = useRef(performance.now());
  const sessionId = useRef(crypto.randomUUID?.() ?? String(Date.now()));
  const pressRef = useRef(() => {});

  const setP = (arr) => {
    pressedRef.current = arr;
    setPressed(arr);
  };

  const next = () => {
    const st = sref.current;
    locked.current = false;
    setP([]);
    setState('');
    const q = generateQuestion({
      mode: st.mode, clef: st.clef, acc: st.acc, up: st.up, down: st.down,
      weights: st.focus ? weightsFrom(statsRef.current) : null,
    });
    qRef.current = q;
    setQuestion(q);
    t0.current = performance.now();
  };

  useEffect(() => {
    next();
  }, [s.mode, s.clef, s.acc, s.up, s.down]);

  useEffect(() => {
    try {
      localStorage.setItem('sr-settings', JSON.stringify(s));
    } catch {}
  }, [s]);

  const loadStats = useCallback(() => {
    fetchStats()
      .then(([summary, notes, confusions, daily]) => {
        const v = { summary, notes, confusions, daily };
        statsRef.current = v;
        setStats(v);
        setOffline(false);
      })
      .catch(() => setOffline(true));
  }, []);
  useEffect(() => {
    loadStats();
  }, [refresh]);

  const log = (target, pressedMidi, correct) =>
    logAttempt({
      sessionId: sessionId.current,
      mode: sref.current.mode,
      clef: qRef.current.clef,
      targetNote: target,
      pressedNote: noteFromMidi(pressedMidi),
      correct,
      responseMs: Math.round(performance.now() - t0.current),
    });

  const press = (m) => {
    if (sref.current.sound) play(m);
    const q = qRef.current;
    if (!q || locked.current) return;
    const p = pressedRef.current;

    if (q.mids.includes(m)) {
      if (p.includes(m)) return;
      log(q.notes.find((n) => n.m === m).name, m, true);
      t0.current = performance.now();
      const np = [...p, m];
      const n = ++streakRef.current;
      setP(np);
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
      // blame the remaining target closest in pitch to the wrong key
      const remaining = q.notes.filter((n) => !p.includes(n.m));
      const intended = remaining.reduce((a, b) => (Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a));
      log(intended.name, m, false);
      streakRef.current = 0;
      setStreak(0);
      setP([]);
      setState('wrong');
      setFlash(m);
      setTimeout(() => setFlash(0), 350);
    }
  };
  pressRef.current = press;

  // Web MIDI: play the answers on a real keyboard (Chrome/Edge; needs localhost or https)
  useEffect(() => {
    if (!navigator.requestMIDIAccess) return;
    let access;
    const onMsg = (e) => {
      const [status, note, vel] = e.data;
      if ((status & 0xf0) === 0x90 && vel > 0) pressRef.current(note);
    };
    const bind = () => {
      const names = [];
      access.inputs.forEach((i) => {
        i.onmidimessage = onMsg;
        names.push(i.name);
      });
      setMidiIn(names);
    };
    navigator.requestMIDIAccess().then((a) => {
      access = a;
      a.onstatechange = bind;
      bind();
    }).catch(() => {});
    return () => {
      if (access) {
        access.onstatechange = null;
        access.inputs.forEach((i) => (i.onmidimessage = null));
      }
    };
  }, []);

  const onReset = () => {
    if (window.confirm('Delete all saved attempts?')) resetStats().then(loadStats);
  };
  const r = activeRange(s.clef, s.up, s.down);
  const check = (k, label, title) => (
    <label title={title}>
      <input type="checkbox" checked={s[k]} onChange={(e) => set(k)(e.target.checked)} /> {label}
    </label>
  );

  return (
    <div className="app">
      <h1>Sight Reading Trainer</h1>
      <div className="bar">
        <Seg value={s.mode} onChange={set('mode')} options={[['single', 'Single'], ['multi', 'Multiple'], ['interval', 'Interval']]} />
        <Seg value={s.clef} onChange={set('clef')} options={[['both', 'Both'], ['treble', 'Treble'], ['bass', 'Bass']]} />
        <div className="counters">
          <div className="stat"><b>{streak}</b><span>In a row</span></div>
          <div className="stat"><b>{best}</b><span>Best</span></div>
        </div>
      </div>
      <div className="bar">
        {check('acc', 'Sharps & flats')}
        <label>Treble up
          <select value={s.up} onChange={(e) => set('up')(+e.target.value)}>
            {UP.map((t, i) => <option key={i} value={i}>{t}</option>)}
          </select>
        </label>
        <label>Bass down
          <select value={s.down} onChange={(e) => set('down')(+e.target.value)}>
            {DOWN.map((t, i) => <option key={i} value={i}>{t}</option>)}
          </select>
        </label>
      </div>
      <div className="bar">
        {check('labels', 'Note names')}
        {check('sound', 'Sound', 'Turn off when playing a MIDI keyboard that makes its own sound')}
        {check('focus', 'Focus on weak notes', 'Picks notes you miss most often (needs the backend)')}
        <span className="hint">{midiIn.length ? 'MIDI: ' + midiIn.join(', ') : 'No MIDI keyboard detected'}</span>
      </div>

      <div className="card">{question && <Staff question={question} pressed={pressed} state={state} />}</div>
      <div className="card"><Piano onKey={press} labels={s.labels} pressed={pressed} flash={flash} range={[r.lo, r.hi]} /></div>
      <p className="hint">
        {question?.shift ? '8va/15ma = sounds higher than written, 8vb/15mb = lower. Play the real pitch.' : HINTS[s.mode]}
      </p>
      <StatsPanel stats={stats} offline={offline} onReset={onReset} />
    </div>
  );
}

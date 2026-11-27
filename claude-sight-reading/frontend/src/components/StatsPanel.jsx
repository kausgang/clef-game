import { useCallback, useEffect, useState } from 'react';
import { fetchStats, resetStats } from '../api';

export default function StatsPanel({ refreshKey }) {
  const [data, setData] = useState(null);
  const [offline, setOffline] = useState(false);

  const load = useCallback(() => {
    fetchStats()
      .then(([summary, notes, confusions]) => {
        setData({ summary, notes, confusions });
        setOffline(false);
      })
      .catch(() => setOffline(true));
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const reset = () => {
    if (window.confirm('Delete all saved attempts?')) resetStats().then(load);
  };

  if (offline) return <div className="panel hint">Backend offline – answers are not being saved.</div>;
  if (!data) return null;
  const { summary, notes, confusions } = data;

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Your progress</h2>
        <span className="hint">
          {summary.attempts} presses · {summary.accuracy}% accurate · {summary.sessions} sessions
        </span>
        <button onClick={reset}>Reset</button>
      </div>

      <h3>Weakest notes</h3>
      {notes.length === 0 && <p className="hint">Play a few rounds to see which notes give you trouble.</p>}
      {notes.slice(0, 8).map((n) => (
        <div className="row" key={n.note}>
          <b>{n.note}</b>
          <div className="meter"><i style={{ width: n.accuracy + '%' }} /></div>
          <span>{n.accuracy}% ({n.correct}/{n.attempts}){n.avgMs != null && ` · ${(n.avgMs / 1000).toFixed(1)}s`}</span>
        </div>
      ))}

      {confusions.length > 0 && (
        <>
          <h3>Most common mix-ups</h3>
          <ul>
            {confusions.slice(0, 5).map((c) => (
              <li key={c.target + c.pressed}>{c.target} → pressed {c.pressed} ({c.count}×)</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

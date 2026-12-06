export default function StatsPanel({ stats, offline, onReset }) {
  if (offline) return <div className="panel hint">Backend offline – answers are not being saved.</div>;
  if (!stats) return null;
  const { summary, notes, confusions, daily } = stats;

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Your progress</h2>
        <span className="hint">
          {summary.attempts} presses · {summary.accuracy}% accurate · {summary.sessions} sessions
        </span>
        <button onClick={onReset}>Reset</button>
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

      {daily.length > 0 && (
        <>
          <h3>Recent days</h3>
          {daily.slice(0, 7).map((d) => (
            <div className="row" key={d.day}>
              <b className="day">{d.day.slice(5)}</b>
              <div className="meter"><i style={{ width: d.accuracy + '%' }} /></div>
              <span>{d.accuracy}% · {d.attempts} presses{d.avgMs != null && ` · ${(d.avgMs / 1000).toFixed(1)}s`}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

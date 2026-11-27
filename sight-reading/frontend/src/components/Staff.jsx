import { CLEFS } from '../music';

const FONT = '"Noto Music","Bravura Text","Apple Symbols","Segoe UI Symbol",serif';
const SHIFT_LABEL = { 1: '8va', 2: '15ma', 3: '22ma', '-1': '8vb', '-2': '15mb', '-3': '22mb' };

export default function Staff({ question, pressed, state }) {
  const { clef, notes, shift } = question;
  const c = CLEFS[clef];
  const y = (d) => c.y - (d - c.bot) * 5;

  // where each note is actually drawn (shifted by 8va/8vb when it would need too many ledger lines)
  const drawn = notes.map((n) => ({ ...n, dd: n.d - 7 * shift }));
  let lastAcc = -99;
  let col = 0;
  drawn.forEach((n, i) => {
    n.x = 340 + (i > 0 && n.dd - drawn[i - 1].dd === 1 ? 17 : 0); // adjacent seconds sit side by side
    if (n.alt) {
      col = n.dd - lastAcc < 6 ? col + 1 : 0; // stagger accidentals that are close together
      lastAcc = n.dd;
      n.ax = Math.min(n.x, 340) - 24 - col * 13;
    }
  });

  return (
    <svg viewBox="0 0 640 350" className={state}>
      {Object.entries(CLEFS).map(([name, cf]) => (
        <g key={name}>
          {[0, 1, 2, 3, 4].map((i) => (
            <line key={i} x1="50" x2="620" y1={cf.y - i * 10} y2={cf.y - i * 10} stroke="currentColor" strokeWidth="1.5" />
          ))}
          <text x="68" y={name === 'treble' ? cf.y + 14 : cf.y - 12} fontSize={name === 'treble' ? 78 : 56}
                fill="currentColor" fontFamily={FONT}>
            {cf.glyph}
          </text>
        </g>
      ))}
      <line x1="50" x2="50" y1="85" y2="285" stroke="currentColor" strokeWidth="2" />

      {shift !== 0 && (
        <g>
          <text x="340" y={shift > 0 ? y(45) - 18 : y(11) + 24} textAnchor="middle" fontSize="16" fontStyle="italic" fill="currentColor">
            {SHIFT_LABEL[shift]}
          </text>
          <line x1="366" x2="430" y1={shift > 0 ? y(45) - 22 : y(11) + 20} y2={shift > 0 ? y(45) - 22 : y(11) + 20}
                stroke="currentColor" strokeDasharray="4 3" />
        </g>
      )}

      {drawn.map((n, i) => {
        const col2 = pressed.includes(n.m) ? 'var(--ok)' : 'currentColor';
        const ledgers = [];
        for (let L = c.bot - 2; L >= n.dd; L -= 2) ledgers.push(L);
        for (let L = c.bot + 10; L <= n.dd; L += 2) ledgers.push(L);
        return (
          <g key={i}>
            {ledgers.map((L) => (
              <line key={L} x1={n.x - 16} x2={n.x + 16} y1={y(L)} y2={y(L)} stroke="currentColor" strokeWidth="1.5" />
            ))}
            {n.alt !== 0 && (
              <text x={n.ax} y={y(n.dd) + (n.alt > 0 ? 0 : 3)} textAnchor="middle" dominantBaseline="central"
                    fontSize="32" fontFamily="serif" fill={col2}>
                {n.alt > 0 ? '\u266F' : '\u266D'}
              </text>
            )}
            <ellipse cx={n.x} cy={y(n.dd)} rx="9" ry="6" transform={`rotate(-18 ${n.x} ${y(n.dd)})`}
                     fill="none" stroke={col2} strokeWidth="3.5" />
          </g>
        );
      })}
    </svg>
  );
}

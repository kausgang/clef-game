import { CLEFS } from '../music';

const FONT = '"Noto Music","Bravura Text","Apple Symbols","Segoe UI Symbol",serif';

export default function Staff({ question, pressed, state }) {
  const { clef, ds, mids } = question;
  const c = CLEFS[clef];
  const y = (d) => c.y - (d - c.bot) * 5;

  return (
    <svg viewBox="0 0 640 290" className={state}>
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
      <line x1="50" x2="50" y1="70" y2="250" stroke="currentColor" strokeWidth="2" />

      {ds.map((d, i) => {
        const x = 340 + (i > 0 && d - ds[i - 1] === 1 ? 17 : 0); // offset heads of adjacent seconds
        const ledgers = [];
        for (let L = c.bot - 2; L >= d; L -= 2) ledgers.push(L);
        for (let L = c.bot + 10; L <= d; L += 2) ledgers.push(L);
        return (
          <g key={i}>
            {ledgers.map((L) => (
              <line key={L} x1={x - 16} x2={x + 16} y1={y(L)} y2={y(L)} stroke="currentColor" strokeWidth="1.5" />
            ))}
            <ellipse cx={x} cy={y(d)} rx="9" ry="6" transform={`rotate(-18 ${x} ${y(d)})`} fill="none"
                     stroke={pressed.includes(mids[i]) ? 'var(--ok)' : 'currentColor'} strokeWidth="3.5" />
          </g>
        );
      })}
    </svg>
  );
}

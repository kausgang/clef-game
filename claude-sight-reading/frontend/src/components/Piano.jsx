import { NAMES, WHITE_KEYS, midi } from '../music';

const HAS_SHARP = [0, 1, 3, 4, 5]; // C D F G A

export default function Piano({ onKey, labels, pressed, flash }) {
  const down = (m) => (e) => {
    e.preventDefault();
    onKey(m);
  };
  return (
    <div className="piano">
      {WHITE_KEYS.map((d) => {
        const m = midi(d);
        return (
          <div key={d} className={'w' + (pressed.includes(m) ? ' ok' : '') + (flash === m ? ' bad' : '')} onPointerDown={down(m)}>
            {labels && <span>{NAMES[d % 7]}<sub>{Math.floor(d / 7)}</sub></span>}
          </div>
        );
      })}
      {WHITE_KEYS.map((d, i) => {
        if (!HAS_SHARP.includes(d % 7)) return null;
        const m = midi(d) + 1;
        return (
          <div key={'b' + d} className={'b' + (flash === m ? ' bad' : '')}
               style={{ left: `${((i + 1) * 100) / 22 - 1.45}%` }} onPointerDown={down(m)}>
            {labels && <span>{NAMES[d % 7]}&#9839;<sub>{Math.floor(d / 7)}</sub></span>}
          </div>
        );
      })}
    </div>
  );
}

import { useEffect, useRef } from 'react';
import { NAMES, PIANO_HI, PIANO_LO, WHITE_KEYS, midi } from '../music';

const KW = 36; // white key width in px
const HAS_SHARP = [0, 1, 3, 4, 5]; // C D F G A

// range = [lowD, highD] of the current question range; keys outside it are slightly dimmed
export default function Piano({ onKey, labels, pressed, flash, range }) {
  const scroller = useRef(null);
  const [lo, hi] = range;

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const center = (lo + hi) / 2 - PIANO_LO;
    el.scrollTo({ left: (center + 0.5) * KW - el.clientWidth / 2, behavior: 'smooth' });
  }, [lo, hi]);

  const shift = (octaves) => scroller.current?.scrollBy({ left: octaves * 7 * KW, behavior: 'smooth' });
  const dim = (m) => m < midi(lo) - 1 || m > midi(hi) + 1;

  return (
    <div>
      <div className="pianobar">
        <button onClick={() => shift(-1)}>&#9664; Lower</button>
        <span className="hint">A0 – C8 · scroll or use the buttons</span>
        <button onClick={() => shift(1)}>Higher &#9654;</button>
      </div>
      <div className="scroll" ref={scroller}>
        <div className="piano" style={{ width: WHITE_KEYS.length * KW }}>
          {WHITE_KEYS.map((d) => {
            const m = midi(d);
            const cls = 'w' + (pressed.includes(m) ? ' ok' : '') + (flash === m ? ' bad' : '') + (dim(m) ? ' dim' : '');
            return (
              <div key={d} className={cls} style={{ width: KW }} onClick={() => onKey(m)}>
                {labels ? (
                  <span>{NAMES[d % 7]}<sub>{Math.floor(d / 7)}</sub></span>
                ) : d % 7 === 0 ? (
                  <span className="mark">C<sub>{Math.floor(d / 7)}</sub></span> // octave landmark, like middle-C markers
                ) : null}
              </div>
            );
          })}
          {WHITE_KEYS.map((d, i) => {
            if (!HAS_SHARP.includes(d % 7) || d >= PIANO_HI) return null;
            const m = midi(d) + 1;
            const s = d % 7;
            return (
              <div key={'b' + d} className={'b' + (flash === m ? ' bad' : '') + (dim(m) ? ' dim' : '')}
                   style={{ left: (i + 1) * KW - KW * 0.3, width: KW * 0.6 }} onClick={() => onKey(m)}>
                {labels && <span>{NAMES[s]}&#9839;<br />{NAMES[(s + 1) % 7]}&#9837;</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

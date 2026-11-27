let ctx;

export function play(m) {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  const t = ctx.currentTime;
  const freq = 440 * Math.pow(2, (m - 69) / 12);
  const master = ctx.createGain();
  master.connect(ctx.destination);
  master.gain.setValueAtTime(0, t);
  master.gain.linearRampToValueAtTime(0.3, t + 0.01);
  master.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
  [[1, 'triangle', 1], [2, 'sine', 0.3]].forEach(([mult, type, level]) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq * mult;
    g.gain.value = level;
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 1.4);
  });
}

import { Midi } from '@tonejs/midi'
const N = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
const L = [0,0,1,1,2,3,3,4,4,5,5,6]
export const name = m => N[m % 12] + (Math.floor(m / 12) - 1)
export const isBlack = m => [1,3,6,8,10].includes(m % 12)
export const step = m => (Math.floor(m / 12) - 1) * 7 + L[m % 12]

export function parseMidi(buf, title) {
  const m = new Midi(buf)
  const tr = m.tracks.filter(t => t.notes.length)
  if (!tr.length) throw new Error('No notes found in this MIDI file.')
  const ts = m.header.timeSignatures[0]?.timeSignature || [4, 4]
  const ppq = m.header.ppq
  const mean = t => t.notes.reduce((a, n) => a + n.midi, 0) / t.notes.length
  const sorted = [...tr].sort((a, b) => mean(b) - mean(a))
  const notes = []
  tr.forEach(t => {
    const th = tr.length > 1 ? (sorted.indexOf(t) < tr.length / 2 ? 'R' : 'L') : null
    t.notes.forEach(n => notes.push({ midi: n.midi, start: n.ticks / ppq, dur: n.durationTicks / ppq, th }))
  })
  return { title, notes, bpb: ts[0] * 4 / ts[1], bpm: Math.round(m.header.tempos[0]?.bpm || 100), multiTrack: tr.length > 1 }
}

export function demoSong() {
  const E = 64, F = 65, G = 67, D = 62, C = 60
  const bar = [[E,1],[E,1],[F,1],[G,1],[G,1],[F,1],[E,1],[D,1],[C,1],[C,1],[D,1],[E,1]]
  const mel = [...bar, [E,1.5],[D,.5],[D,2], ...bar, [D,1.5],[C,.5],[C,2]]
  const lh = [[48,2],[55,2],[48,2],[55,2],[48,2],[55,2],[43,2],[43,2],[48,2],[55,2],[48,2],[55,2],[48,2],[55,2],[43,2],[48,2]]
  const notes = []
  let t = 0; mel.forEach(([midi, dur]) => { notes.push({ midi, start: t, dur, th: 'R' }); t += dur })
  t = 0; lh.forEach(([midi, dur]) => { notes.push({ midi, start: t, dur, th: 'L' }); t += dur })
  return { title: 'Ode to Joy (demo)', notes, bpb: 4, bpm: 80, multiTrack: true }
}

export const totalBars = s => Math.max(1, Math.ceil(Math.max(...s.notes.map(n => n.start + n.dur)) / s.bpb - 1e-6))

export function buildEvents(song, hand, split, from, to) {
  const map = new Map()
  song.notes.forEach(n => {
    const h = split === 'tracks' && n.th ? n.th : (n.midi >= 60 ? 'R' : 'L')
    if (hand !== 'B' && h !== hand) return
    const bar = Math.floor(n.start / song.bpb + 1e-6) + 1
    if (bar < from || bar > to) return
    const k = Math.round(n.start * 16)
    if (!map.has(k)) map.set(k, { start: n.start, dur: n.dur, bar, notes: [] })
    const e = map.get(k)
    e.dur = Math.min(e.dur, n.dur)
    e.notes.push({ midi: n.midi, hand: h })
  })
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([, e]) => {
    e.notes.sort((a, b) => a.midi - b.midi); return e
  })
}

let ctx
export function playNote(midi, dur = 0.7) {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
  o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12)
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05)
}

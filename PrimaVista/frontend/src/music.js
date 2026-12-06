// Left-hand "broken chord" used when only the bass staff is shown: one chord tone per beat.
const PAT = [0, 1, 2, 1]
export function bassLine(bar, beats) {
  const { midis, keys } = bar.chord
  return Array.from({ length: beats }, (_, k) => ({ midi: midis[PAT[k % 4]], key: keys[PAT[k % 4]], beats: 1 }))
}

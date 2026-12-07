import { exercise } from "../../../lib/exercise"

export const dynamic = "force-dynamic" // a new random exercise on every request

const int = (v, def, lo, hi) => { const n = parseInt(v, 10); return Number.isNaN(n) ? def : Math.max(lo, Math.min(hi, n)) }

export function GET(request) {
  const q = new URL(request.url).searchParams
  const pick = (k, allowed, def) => (allowed.includes(q.get(k)) ? q.get(k) : def)
  return Response.json(exercise({
    instrument: pick("instrument", ["piano", "guitar"], "piano"),
    ts: pick("ts", ["2/4", "3/4", "4/4"], "4/4"),
    bars: int(q.get("bars"), 8, 1, 16),
    lowOct: int(q.get("lowOct"), 4, 0, 7),
    highOct: int(q.get("highOct"), 5, 0, 7),
    accidentals: pick("accidentals", ["none", "sharps", "flats"], "none"),
    string: int(q.get("string"), 0, 0, 6),
    piece: q.get("piece") || "",
  }))
}

import { useEffect, useRef } from "react"
import { drawScore } from "./draw.js"

export default function Staff(props) {
  const ref = useRef()
  const seek = useRef()
  seek.current = props.onSeek
  const { bars, ts, beats, instrument, view, step, wrong } = props
  useEffect(() => {
    drawScore(ref.current, { bars, ts, beats, instrument, view, step, wrong, onSeek: (s) => seek.current(s) })
  }, [bars, ts, beats, instrument, view, step, wrong])
  return <div ref={ref} style={{ background: "#fff", borderRadius: 8, overflowX: "auto", padding: 8 }} />
}

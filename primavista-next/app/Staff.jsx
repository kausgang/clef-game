"use client"
import { useEffect, useRef } from "react"

// VexFlow is loaded in the browser only (it needs the DOM).
export default function Staff(props) {
  const ref = useRef()
  const seek = useRef()
  seek.current = props.onSeek
  const { bars, ts, beats, instrument, view, step, wrong } = props
  useEffect(() => {
    let live = true
    import("../lib/draw.js").then((m) => {
      if (live && ref.current) m.drawScore(ref.current, { bars, ts, beats, instrument, view, step, wrong, onSeek: (s) => seek.current(s) })
    })
    return () => { live = false }
  }, [bars, ts, beats, instrument, view, step, wrong])
  return <div ref={ref} className="score" />
}

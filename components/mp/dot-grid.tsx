"use client"

import { useEffect, useRef } from "react"

// A quiet dot grid behind the whole page. Dots grow and turn blue near the pointer, drift slightly as you scroll,
// and ripple very slowly when nothing is moving. Static for visitors who prefer reduced motion.
export function DotGrid() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const GAP = 34
    const R = 1.35
    const REACH = 170
    let w = 0
    let h = 0
    let dpr = 1
    let raf = 0
    let running = true
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 }

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.style.width = w + "px"
      canvas.style.height = h + "px"
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)
      // ease the pointer so dots follow it softly
      mouse.x += (mouse.tx - mouse.x) * 0.14
      mouse.y += (mouse.ty - mouse.y) * 0.14
      const off = (window.scrollY * 0.12) % GAP
      const cols = Math.ceil(w / GAP) + 2
      const rows = Math.ceil(h / GAP) + 2
      for (let j = -1; j < rows; j++) {
        for (let i = -1; i < cols; i++) {
          let x = i * GAP + GAP / 2
          let y = j * GAP + GAP / 2 - off
          const wave = reduce ? 0 : Math.sin(x * 0.012 + y * 0.009 + t * 0.0006)
          const dx = x - mouse.x
          const dy = y - mouse.y
          const d = Math.hypot(dx, dy)
          let k = d < REACH ? 1 - d / REACH : 0
          k = k * k * (3 - 2 * k)
          if (k > 0 && d > 0.1) {
            x += (dx / d) * k * 9
            y += (dy / d) * k * 9
          }
          const r = R + wave * 0.35 + k * 2.6
          const a = 0.2 + wave * 0.05 + k * 0.7
          ctx.fillStyle = k > 0.02 ? `rgba(163,201,168,${Math.min(a, 0.95)})` : `rgba(232,238,232,${a * 0.6})`
          ctx.beginPath()
          ctx.arc(x, y, Math.max(r, 0.6), 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const loop = (t: number) => {
      if (!running) return
      draw(t)
      raf = requestAnimationFrame(loop)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      mouse.tx = e.clientX
      mouse.ty = e.clientY
      if (mouse.x < -999) {
        mouse.x = e.clientX
        mouse.y = e.clientY
      }
    }
    const onLeave = () => {
      mouse.tx = mouse.ty = -9999
    }
    const onVis = () => {
      running = !document.hidden
      if (running && !reduce) raf = requestAnimationFrame(loop)
    }

    resize()
    window.addEventListener("resize", resize)
    if (reduce) {
      draw(0)
      return () => window.removeEventListener("resize", resize)
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    document.addEventListener("visibilitychange", onVis)
    raf = requestAnimationFrame(loop)
    return () => {
      running = false
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", resize)
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", onLeave)
      document.removeEventListener("visibilitychange", onVis)
    }
  }, [])

  return <canvas ref={ref} className="mp-dots" aria-hidden />
}

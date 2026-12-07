"use client"

import { useEffect, useRef } from "react"

// Glowing orb cursor with a short comet trail.
//  • normal: bright accent orb + fading trail
//  • links / buttons: the orb swells into a soft translucent ring
//  • text fields: thin vertical bar
//  • press: squeezes
// Everything is transform/opacity driven from one rAF loop (no React re-renders), and it only runs for real mice.

const INTERACTIVE = "a, button, [role='button'], summary, label[for], select, [data-tilt], [data-magnetic]"
const TEXT =
  "input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]), textarea, [contenteditable='true']"
const TRAIL = 7

export function CustomCursor() {
  const orbRef = useRef<HTMLDivElement>(null)
  const trailRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    // Touch phones have no cursor: skip everything
    if (navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const root = document.documentElement
    const orb = orbRef.current
    const dots = trailRefs.current
    if (!orb) return

    let tx = -100, ty = -100 // target (real pointer)
    let x = -100, y = -100 // orb position
    const pts = Array.from({ length: TRAIL }, () => ({ x: -100, y: -100 }))
    let mode: "orb" | "ring" | "bar" = "orb"
    let down = false
    let shown = false
    let frame = 0

    const apply = () => {
      const size = mode === "ring" ? 44 : mode === "bar" ? 3 : 12
      const h = mode === "bar" ? 24 : size
      orb.style.width = `${size}px`
      orb.style.height = `${h}px`
      orb.style.marginLeft = `${-size / 2}px`
      orb.style.marginTop = `${-h / 2}px`
      orb.style.borderRadius = mode === "bar" ? "2px" : "999px"
      orb.dataset.mode = mode
      orb.style.scale = down ? "0.8" : "1"
    }

    const loop = () => {
      const k = reduce ? 1 : mode === "ring" ? 0.28 : 0.4
      x += (tx - x) * k
      y += (ty - y) * k
      orb.style.transform = `translate3d(${x}px, ${y}px, 0)`
      // each trail dot follows the one before it
      let px = x, py = y
      for (let i = 0; i < TRAIL; i++) {
        const p = pts[i]
        p.x += (px - p.x) * 0.38
        p.y += (py - p.y) * 0.38
        const d = dots[i]
        if (d) d.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`
        px = p.x
        py = p.y
      }
      frame = requestAnimationFrame(loop)
    }

    const setShown = (v: boolean) => {
      if (shown === v) return
      shown = v
      const o = v ? "1" : "0"
      orb.style.opacity = o
      dots.forEach((d) => d && (d.style.opacity = v && !reduce && mode === "orb" ? "" : "0"))
      if (v) dots.forEach((d) => d && d.removeAttribute("data-off"))
    }

    const onMove = (e: MouseEvent) => {
      tx = e.clientX
      ty = e.clientY
      if (!shown) {
        x = tx
        y = ty
        pts.forEach((p) => ((p.x = tx), (p.y = ty)))
      }
      setShown(true)
      // Hide the system arrow only once a real mouse has moved (never on touch)
      root.classList.add("cc-on")
    }
    const onOver = (e: MouseEvent) => {
      const t = e.target as Element | null
      if (!t?.closest) return
      const next = t.closest(TEXT) ? "bar" : t.closest(INTERACTIVE) ? "ring" : "orb"
      if (next === mode) return
      mode = next
      apply()
      dots.forEach((d) => d && (d.style.visibility = mode === "orb" ? "visible" : "hidden"))
    }
    const onDown = () => ((down = true), apply())
    const onUp = () => ((down = false), apply())
    const onLeave = () => setShown(false)
    const onEnter = () => setShown(true)

    apply()
    window.addEventListener("mousemove", onMove, { passive: true })
    window.addEventListener("mousedown", onDown)
    window.addEventListener("mouseup", onUp)
    document.addEventListener("mouseover", onOver, { passive: true })
    document.addEventListener("mouseleave", onLeave)
    document.addEventListener("mouseenter", onEnter)
    frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mousedown", onDown)
      window.removeEventListener("mouseup", onUp)
      document.removeEventListener("mouseover", onOver)
      document.removeEventListener("mouseleave", onLeave)
      document.removeEventListener("mouseenter", onEnter)
      root.classList.remove("cc-on")
    }
  }, [])

  // Don't render on touch devices
  if (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) return null

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9999]">
      {Array.from({ length: TRAIL }, (_, i) => {
        const s = 10 - i * 1.1
        return (
          <div
            key={i}
            ref={(el) => {
              trailRefs.current[i] = el
            }}
            className="fixed left-0 top-0 rounded-full"
            style={{
              width: s,
              height: s,
              marginLeft: -s / 2,
              marginTop: -s / 2,
              opacity: 0,
              background: "var(--site-accent)",
              // fainter and fainter along the tail
              filter: `opacity(${0.5 - i * 0.065})`,
              willChange: "transform",
            }}
          />
        )
      })}
      <div
        ref={orbRef}
        className="fixed left-0 top-0"
        style={{
          width: 12,
          height: 12,
          marginLeft: -6,
          marginTop: -6,
          borderRadius: 999,
          opacity: 0,
          background: "var(--site-accent)",
          boxShadow: "0 0 14px 2px color-mix(in srgb, var(--site-accent) 75%, transparent)",
          transition:
            "width .2s cubic-bezier(.2,.8,.2,1), height .2s cubic-bezier(.2,.8,.2,1), margin .2s cubic-bezier(.2,.8,.2,1), border-radius .2s, background-color .2s, box-shadow .2s, opacity .2s, scale .12s",
          willChange: "transform",
        }}
      />
      <style>{`
        [data-mode="ring"]{background:color-mix(in srgb,var(--site-accent) 14%,transparent)!important;box-shadow:inset 0 0 0 1.5px var(--site-accent),0 0 22px color-mix(in srgb,var(--site-accent) 45%,transparent)!important;backdrop-filter:blur(1px)}
        [data-mode="bar"]{box-shadow:0 0 8px color-mix(in srgb,var(--site-accent) 70%,transparent)!important}
      `}</style>
    </div>
  )
}

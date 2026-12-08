"use client"

import { useEffect, useRef } from "react"

// Two-image hero: the dark Vagabond artwork is the base; a second, bright image is revealed inside a soft circle that
// follows the cursor. Swap REVEAL_IMG to change the hidden image (e.g. "/eren.webp", "/profile.jpg").
// Cost: the circle is moved with transforms only (static soft mask), so it never repaints the full hero.

const REVEAL_IMG = "/luffy.webp"
const R = 190 // reveal radius (px)

export function HeroReveal() {
  const root = useRef<HTMLDivElement>(null)
  const circle = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return
    const el = root.current, c = circle.current, rg = ring.current, im = inner.current
    if (!el || !c || !rg || !im) return
    const sec = el.closest("section")
    if (!sec) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let tx = -999, ty = -999, x = -999, y = -999
    let on = false
    let raf = 0
    let first = true

    const size = () => {
      const r = el.getBoundingClientRect()
      im.style.width = `${r.width}px`
      im.style.height = `${r.height}px`
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(el)

    const paint = () => {
      c.style.transform = `translate3d(${x - R}px, ${y - R}px, 0)`
      rg.style.transform = `translate3d(${x - R}px, ${y - R}px, 0)`
      im.style.transform = `translate3d(${R - x}px, ${R - y}px, 0)`
    }
    const tick = () => {
      raf = 0
      const k = reduce ? 1 : 0.16
      x += (tx - x) * k
      y += (ty - y) * k
      paint()
      if (on && (Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3)) raf = requestAnimationFrame(tick)
    }
    const setOn = (v: boolean) => {
      if (on === v) return
      on = v
      c.style.opacity = rg.style.opacity = v ? "1" : "0"
      c.style.scale = rg.style.scale = v ? "1" : "0.6"
    }
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      if (!inside) return setOn(false)
      tx = e.clientX - r.left
      ty = e.clientY - r.top
      if (first || !on) {
        x = tx
        y = ty
        first = false
        paint()
      }
      setOn(true)
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const off = () => setOn(false)
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", off)
    window.addEventListener("blur", off)
    return () => {
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", off)
      window.removeEventListener("blur", off)
      ro.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        ref={circle}
        className="absolute left-0 top-0 overflow-hidden rounded-full"
        style={{
          width: R * 2,
          height: R * 2,
          opacity: 0,
          scale: "0.6",
          transition: "opacity .35s ease, scale .45s cubic-bezier(.2,.8,.2,1)",
          willChange: "transform",
          WebkitMaskImage: "radial-gradient(circle, #000 52%, transparent 70%)",
          maskImage: "radial-gradient(circle, #000 52%, transparent 70%)",
        }}
      >
        <div
          ref={inner}
          className="absolute left-0 top-0"
          style={{
            backgroundImage: `linear-gradient(rgba(0,0,0,.22), rgba(0,0,0,.22)), url('${REVEAL_IMG}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            willChange: "transform",
          }}
        />
      </div>
      <div
        ref={ring}
        className="absolute left-0 top-0 rounded-full"
        style={{
          width: R * 2,
          height: R * 2,
          opacity: 0,
          scale: "0.6",
          transition: "opacity .35s ease, scale .45s cubic-bezier(.2,.8,.2,1)",
          willChange: "transform",
          // faint crimson edge glow right at the reveal's rim
          background: "radial-gradient(circle, transparent 56%, rgba(205,32,38,.28) 62%, transparent 70%)",
        }}
      />
    </div>
  )
}

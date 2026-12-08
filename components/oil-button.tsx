"use client"

import { useEffect, useRef } from "react"
import { motion } from "framer-motion"

// Hero link button with a liquid edge: when the cursor comes near its side, a goo "string" stretches out of the
// button toward it (three blobs chasing each other, merged by an SVG goo filter) and snaps back when it leaves.
// Layers: [goo layer: pill + 3 blobs, filtered] ← under → [the real <a>, opaque glossy oil-slick button].
// Mouse devices only; skipped for reduced motion.

const RANGE = 120 // px: how close the cursor must be to the button for the string to reach out
const MAX_PULL = 54 // px: furthest the string tip travels from the edge

export function OilButton({ href, children }: { href: string; children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null)
  const blobs = useRef<(HTMLSpanElement | null)[]>([])
  const goo = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const el = wrap.current
    if (!el) return

    // per-blob targets, relative to the button centre; blob i sits fraction F[i] of the way from the edge out to the tip
    const F = [1, 0.7, 0.42, 0.16]
    const edge = { x: 0, y: 0, ux: 0, uy: 0, reach: 0 }
    const pos = F.map(() => ({ x: 0, y: 0 }))
    let raf = 0

    const tick = () => {
      raf = 0
      let busy = false
      pos.forEach((p, i) => {
        const gx = edge.x + edge.ux * edge.reach * F[i]
        const gy = edge.y + edge.uy * edge.reach * F[i]
        // the tip is springy, the base follows tightly → the string trails and stretches
        const k = [0.2, 0.26, 0.34, 0.45][i]
        p.x += (gx - p.x) * k
        p.y += (gy - p.y) * k
        if (Math.abs(gx - p.x) > 0.2 || Math.abs(gy - p.y) > 0.2) busy = true
        const bl = blobs.current[i]
        if (bl) bl.style.transform = `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)`
      })
      // the goo layer only exists while the string is out — idle, it is hidden so no edge/fringe is ever painted
      const active = busy || edge.reach > 0.5
      if (goo.current) goo.current.style.visibility = active ? "visible" : "hidden"
      if (busy) raf = requestAnimationFrame(tick)
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2
      // nearest point on the button's rectangle to the cursor
      const nx = Math.max(r.left, Math.min(e.clientX, r.right))
      const ny = Math.max(r.top, Math.min(e.clientY, r.bottom))
      const dist = Math.hypot(e.clientX - nx, e.clientY - ny)
      if (dist > RANGE) {
        edge.x = edge.y = edge.ux = edge.uy = edge.reach = 0
      } else {
        const strength = 1 - dist / RANGE
        edge.x = nx - cx
        edge.y = ny - cy
        edge.ux = dist > 0.5 ? (e.clientX - nx) / dist : 0
        edge.uy = dist > 0.5 ? (e.clientY - ny) / dist : 0
        edge.reach = Math.min(dist, MAX_PULL) * (0.5 + 0.5 * strength)
      }
      kick()
    }
    const onLeave = () => {
      edge.x = edge.y = edge.ux = edge.uy = edge.reach = 0
      kick()
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("blur", onLeave)
    return () => {
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("blur", onLeave)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <motion.div
      ref={wrap}
      data-magnetic
      data-oil
      className="oil-wrap relative inline-block"
      whileHover={{ scale: 1.06, y: -2 }}
      whileTap={{ scale: 0.95 }}
    >
      {/* SVG goo filter (defined once per button, tiny) */}
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <defs>
          <filter id="oil-goo" x="-60%" y="-120%" width="220%" height="340%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b" />
            <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -7" />
          </filter>
        </defs>
      </svg>
      <span aria-hidden="true" ref={goo} className="oil-goo pointer-events-none absolute inset-0" style={{ filter: "url(#oil-goo)", visibility: "hidden" }}>
        <span className="oil-pill absolute inset-[3px] rounded-full" />
        {[20, 24, 26, 26].map((s, i) => (
          <span
            key={i}
            ref={(n) => {
              blobs.current[i] = n
            }}
            className="oil-blob absolute rounded-full"
            style={{ width: s, height: s, left: `calc(50% - ${s / 2}px)`, top: `calc(50% - ${s / 2}px)`, willChange: "transform" }}
          />
        ))}
      </span>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="oil-btn relative z-10 flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-medium text-white"
      >
        {children}
      </a>
    </motion.div>
  )
}

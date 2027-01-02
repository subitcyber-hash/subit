"use client"

import { useEffect, useRef } from "react"

// Vanta.js "Net": a slowly drifting web of copper points that leans toward the pointer. Hero only, mouse devices only,
// loaded on demand so it never weighs down the first paint, and left out entirely for reduced motion.
export function VantaNet() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ok = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches
    if (!ok) return
    let effect: { destroy: () => void } | null = null
    let dead = false
    Promise.all([import("three"), import("vanta/dist/vanta.net.min")]).then(([THREE, mod]) => {
      if (dead || !ref.current) return
      const NET = (mod as unknown as { default: (o: object) => { destroy: () => void } }).default
      effect = NET({
        el: ref.current,
        THREE,
        mouseControls: true,
        touchControls: false,
        gyroControls: false,
        minHeight: 200,
        minWidth: 200,
        scale: 1,
        scaleMobile: 1,
        color: 0xcf9b6f, // BRAND.copper
        backgroundAlpha: 0,
        points: 6,
        maxDistance: 24,
        spacing: 26,
        showDots: true,
      })
    })
    return () => {
      dead = true
      effect?.destroy()
    }
  }, [])

  return <div ref={ref} className="mp-vanta" aria-hidden />
}

"use client"

import { useEffect } from "react"

// Cards get a soft accent-coloured light that follows the cursor (set as CSS variables on the card;
// the look itself is in globals.css). Desktop/mouse only; costs nothing while the mouse is still.
export function Spotlight() {
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return
    let raf = 0
    let ev: PointerEvent | null = null
    const apply = () => {
      raf = 0
      if (!ev) return
      const card = (ev.target as HTMLElement | null)?.closest?.(".glass, .glass-light") as HTMLElement | null
      if (!card) return
      const r = card.getBoundingClientRect()
      card.style.setProperty("--mx", `${(ev.clientX - r.left).toFixed(0)}px`)
      card.style.setProperty("--my", `${(ev.clientY - r.top).toFixed(0)}px`)
    }
    const onMove = (e: PointerEvent) => {
      ev = e
      if (!raf) raf = requestAnimationFrame(apply)
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => {
      window.removeEventListener("pointermove", onMove)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])
  return null
}

"use client"

import { useEffect } from "react"

// Two hover effects, wired by data attributes so any element can opt in:
//   data-tilt      → the element leans toward the cursor in 3D (give its parent `perspective`), glides back on leave
//   data-magnetic  → the element is gently pulled toward the cursor
// Both use the individual CSS properties `rotate` / `translate`, so they stack with framer-motion's own
// transform (scale/lift on hover) instead of fighting it. Mouse devices only; skipped for reduced motion.
const TILT_MAX = 7 // degrees
const PULL = 9 // px

export function HoverFx() {
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let active: HTMLElement | null = null
    let raf = 0
    let ev: PointerEvent | null = null

    const reset = (el: HTMLElement | null) => {
      if (!el) return
      el.style.rotate = ""
      el.style.translate = ""
      el.style.removeProperty("--hx")
    }

    const apply = () => {
      raf = 0
      if (!ev) return
      const t = (ev.target as HTMLElement | null)?.closest?.("[data-tilt],[data-magnetic]") as HTMLElement | null
      if (t !== active) {
        reset(active)
        active = t
      }
      if (!t) return
      const r = t.getBoundingClientRect()
      const px = (ev.clientX - r.left) / r.width - 0.5 // -0.5 … 0.5
      const py = (ev.clientY - r.top) / r.height - 0.5
      if (t.hasAttribute("data-tilt")) {
        const deg = Math.min(1, Math.hypot(px, py) * 2) * TILT_MAX
        // rotate about an axis in the card plane perpendicular to the cursor offset → edge nearest the cursor dips
        t.style.rotate = `${(-py).toFixed(3)} ${px.toFixed(3)} 0 ${deg.toFixed(2)}deg`
      } else {
        t.style.translate = `${(px * PULL * 2).toFixed(1)}px ${(py * PULL * 2).toFixed(1)}px`
      }
    }

    // data-oil: a liquid sheen that starts waking up as the cursor nears the element's edge and follows it across.
    const OIL_RANGE = 70 // px around the element
    const oil = () => {
      if (!ev) return
      document.querySelectorAll<HTMLElement>("[data-oil]").forEach((el) => {
        const r = el.getBoundingClientRect()
        const dx = Math.max(r.left - ev!.clientX, 0, ev!.clientX - r.right)
        const dy = Math.max(r.top - ev!.clientY, 0, ev!.clientY - r.bottom)
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / OIL_RANGE)
        el.style.setProperty("--ox", `${(ev!.clientX - r.left).toFixed(0)}px`)
        el.style.setProperty("--oy", `${(ev!.clientY - r.top).toFixed(0)}px`)
        el.style.setProperty("--oa", near.toFixed(3))
      })
    }
    const oilOff = () => document.querySelectorAll<HTMLElement>("[data-oil]").forEach((el) => el.style.setProperty("--oa", "0"))

    const onMove = (e: PointerEvent) => {
      ev = e
      if (!raf) raf = requestAnimationFrame(() => { apply(); oil() })
    }
    const onLeave = () => {
      oilOff()
      ev = null
      reset(active)
      active = null
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("blur", onLeave)
    return () => {
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("blur", onLeave)
      if (raf) cancelAnimationFrame(raf)
      reset(active)
    }
  }, [])
  return null
}

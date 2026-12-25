"use client"

import { useEffect } from "react"
import type { RefObject } from "react"

// Scroll-scrubbed sections. `onProgress(p)` gets 0..1 for how far the user has scrolled through the element:
//  - "pin":  the element is taller than the screen and holds a sticky child; p runs while it is pinned.
//  - "pass": p runs from the element entering the bottom of the screen to leaving the top.
// Layout is measured once (and on resize / page-height changes), never inside the scroll handler, and the callback
// is expected to write only transform / opacity / clip-path directly on elements (no React state per frame).
export function useScrub(
  ref: RefObject<HTMLElement | null>,
  onProgress: (p: number) => void,
  opts: { mode?: "pin" | "pass"; measure?: (el: HTMLElement) => void } = {},
) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const mode = opts.mode ?? "pin"
    let top = 0
    let h = 0
    let vh = window.innerHeight
    let raf = 0
    let last = -1

    const measure = () => {
      opts.measure?.(el)
      vh = window.innerHeight
      top = el.getBoundingClientRect().top + window.scrollY
      h = el.offsetHeight
      last = -1
      update()
    }
    const update = () => {
      raf = 0
      const y = window.scrollY
      const raw = mode === "pin" ? (y - top) / Math.max(1, h - vh) : (y + vh - top) / (h + vh)
      const p = Math.min(1, Math.max(0, raw))
      const r = Math.round(p * 10000) / 10000
      if (r === last) return
      last = r
      onProgress(r)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }

    measure()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", measure)
    window.addEventListener("subit:loaded", measure)
    window.addEventListener("load", measure)
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", measure)
      window.removeEventListener("subit:loaded", measure)
      window.removeEventListener("load", measure)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
export const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3)

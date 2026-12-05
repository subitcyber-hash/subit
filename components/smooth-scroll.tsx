"use client"

import { useEffect } from "react"

// Buttery "inertia" scrolling for mouse wheels and trackpads: wheel input moves a target position and the
// page glides toward it. Everything else (keyboard, scrollbar drag, #anchor links, touch) stays native, and
// scrollable boxes inside the page (terminal, playlist) keep their own scrolling.
// Off for touch devices and for visitors who prefer reduced motion.
const EASE_MS = 140 // lower = snappier, higher = floatier

function innerScroller(el: EventTarget | null, dy: number): boolean {
  let n = el as HTMLElement | null
  while (n && n !== document.body && n !== document.documentElement) {
    if (n.nodeType === 1) {
      const cs = getComputedStyle(n)
      if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 1) {
        const atTop = n.scrollTop <= 0
        const atBottom = n.scrollTop + n.clientHeight >= n.scrollHeight - 1
        if ((dy < 0 && !atTop) || (dy > 0 && !atBottom)) return true
      }
      if (n.tagName === "TEXTAREA" || n.tagName === "SELECT") return true
    }
    n = n.parentElement
  }
  return false
}

export function SmoothScroll() {
  useEffect(() => {
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const maxY = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
    let target = window.scrollY
    let current = window.scrollY
    let lastSet = window.scrollY
    let raf = 0
    let last = 0

    const frame = (now: number) => {
      const dt = Math.min(48, now - (last || now))
      last = now
      const k = 1 - Math.exp(-dt / EASE_MS)
      current += (target - current) * k
      if (Math.abs(target - current) < 0.4) current = target
      lastSet = Math.round(current * 2) / 2
      window.scrollTo({ top: lastSet, behavior: "instant" as ScrollBehavior })
      if (current !== target) raf = requestAnimationFrame(frame)
      else {
        raf = 0
        last = 0
      }
    }

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return // pinch-zoom / browser zoom
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return // horizontal gestures stay native
      const unit = e.deltaMode === 1 ? 36 : e.deltaMode === 2 ? window.innerHeight : 1
      const dy = e.deltaY * unit
      if (innerScroller(e.target, dy)) return
      e.preventDefault()
      if (!raf) {
        target = current = window.scrollY // pick up from wherever the page really is
      }
      target = Math.min(maxY(), Math.max(0, target + dy))
      if (!raf) raf = requestAnimationFrame(frame)
    }

    // Scrolled by something else (keyboard, scrollbar, anchor link)? Follow it instead of fighting it.
    const onScroll = () => {
      if (Math.abs(window.scrollY - lastSet) > 1.5) {
        cancelAnimationFrame(raf)
        raf = 0
        last = 0
        target = current = lastSet = window.scrollY
      }
    }

    window.addEventListener("wheel", onWheel, { passive: false })
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      window.removeEventListener("wheel", onWheel)
      window.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])
  return null
}

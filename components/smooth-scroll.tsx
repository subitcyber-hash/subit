"use client"

import { useEffect } from "react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"

// Lenis smooth scroll. It runs on top of native scrolling, so sticky, find-in-page, keyboard scrolling and
// the other scroll-linked effects (hero zoom, three.js scene, section reveals) keep working unchanged.
// - Touch devices keep native scrolling (Lenis only smooths wheel / trackpad input).
// - Reduced-motion visitors get no smoothing (Lenis respects it by default).
// - Held (stopped) while the loading screen is up, then started when `subit:loaded` fires.
// - Scrollable boxes inside the page (terminal, playlist, textarea) keep their own scrolling.
// - `window.__lenis` lets other components (e.g. the terminal's `goto`) scroll through Lenis.
declare global {
  interface Window {
    __lenis?: Lenis
  }
}

export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.085,
      wheelMultiplier: 1,
      anchors: true,
      allowNestedScroll: true,
    })
    window.__lenis = lenis

    const loaded = !!document.documentElement.dataset.loaded
    if (!loaded) lenis.stop()
    const start = () => lenis.start()
    window.addEventListener("subit:loaded", start, { once: true })

    return () => {
      window.removeEventListener("subit:loaded", start)
      lenis.destroy()
      if (window.__lenis === lenis) delete window.__lenis
    }
  }, [])
  return null
}

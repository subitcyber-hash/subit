"use client"

import { useEffect, useRef, type ReactNode } from "react"

// Wraps Socials → Terminal → Contact → Footer in the same light, hairline look as the "Let's build something loud" panel
// (styles: .lp-zone in globals.css). While the zone is under the navbar, the navbar / music pill use their dark-on-light style.
export function LightZone({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let top = 0
    let raf = 0
    const measure = () => {
      top = el.getBoundingClientRect().top + window.scrollY
      update()
    }
    // Only ever turns the style ON from here. Turning it off when scrolling back up is owned by the ENTER SUBIT section
    // (it sets the attribute on every scroll step), so the two never fight.
    const update = () => {
      raf = 0
      if (window.scrollY + 60 >= top) document.documentElement.setAttribute("data-lp", "")
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("load", measure)
    return () => {
      ro.disconnect()
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("load", measure)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div ref={ref} className="lp-zone">
      {children}
    </div>
  )
}

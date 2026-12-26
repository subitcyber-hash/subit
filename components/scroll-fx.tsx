"use client"

import { useEffect, useState } from "react"

// GSAP ScrollTrigger layer, synced to Lenis (ScrollTrigger.update on every Lenis scroll event):
//  1. a side "section rail" — dots that light up for the section you are in; click one to glide there
//  2. depth: the cloud sky drifts up and slowly zooms as you scroll the page (compositor transform only, scrubbed)
// Loads gsap lazily after the loader opens, and skips the motion for reduced-motion visitors (the rail still works).
const SECTIONS = [
  { id: "home", label: "Home" },
  { id: "what", label: "What I make" },
  { id: "about", label: "About" },
  { id: "projects", label: "Work" },
  { id: "socials", label: "Socials" },
  { id: "contact", label: "Contact" },
]

export function ScrollFx() {
  const [active, setActive] = useState("home")
  const [shown, setShown] = useState(false)

  useEffect(() => {
    let dead = false
    let cleanup = () => {}

    const boot = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      if (dead) return
      gsap.registerPlugin(ScrollTrigger)
      ScrollTrigger.config({ ignoreMobileResize: true })
      setShown(true)

      // Lenis is created by <SmoothScroll/>; wait briefly for it, then keep ScrollTrigger in step with it.
      let off: (() => void) | undefined
      let tries = 0
      const hook = () => {
        if (dead) return
        const lenis = window.__lenis
        if (lenis) {
          lenis.on("scroll", ScrollTrigger.update)
          off = () => lenis.off("scroll", ScrollTrigger.update)
        } else if (tries++ < 60) requestAnimationFrame(hook)
      }
      hook()

      // "Work" covers the whole lenis-style run: showcase, ENTER SUBIT and the light panel (the last .ls-wrap).
      const lsWraps = document.querySelectorAll<HTMLElement>(".ls-wrap")
      const triggers: ScrollTrigger[] = SECTIONS.map(({ id }) =>
        ScrollTrigger.create({
          trigger: `#${id}`,
          endTrigger: id === "projects" && lsWraps.length ? lsWraps[lsWraps.length - 1] : `#${id}`,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (self) => self.isActive && setActive(id),
        }),
      )

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const sky = document.querySelector<HTMLElement>(".site-clouds")
      let tween: gsap.core.Tween | undefined
      if (sky && !reduce) {
        tween = gsap.fromTo(
          sky,
          { yPercent: 0, scale: 1.12, transformOrigin: "50% 50%" },
          {
            yPercent: -5,
            scale: 1.3,
            ease: "none",
            scrollTrigger: { trigger: document.body, start: 0, end: "max", scrub: 1 },
          },
        )
      }
      ScrollTrigger.refresh()

      cleanup = () => {
        off?.()
        triggers.forEach((t) => t.kill())
        tween?.scrollTrigger?.kill()
        tween?.kill()
        if (sky) gsap.set(sky, { clearProps: "all" })
      }
    }

    const go = () => void boot()
    if (document.documentElement.dataset.loaded === "1") go()
    else window.addEventListener("subit:loaded", go, { once: true })
    const safety = window.setTimeout(() => {
      if (!document.documentElement.dataset.loaded) go()
    }, 9000)

    return () => {
      dead = true
      window.clearTimeout(safety)
      window.removeEventListener("subit:loaded", go)
      cleanup()
    }
  }, [])

  const jump = (id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    if (window.__lenis) window.__lenis.scrollTo(el, { duration: 1.4 })
    else el.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <nav className="scroll-rail" data-shown={shown ? "1" : "0"} aria-label="Sections">
      {SECTIONS.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          className="scroll-rail-dot"
          data-active={active === id ? "1" : "0"}
          aria-label={label}
          aria-current={active === id ? "true" : undefined}
          onClick={() => jump(id)}
        >
          <span className="scroll-rail-label">{label}</span>
        </button>
      ))}
    </nav>
  )
}

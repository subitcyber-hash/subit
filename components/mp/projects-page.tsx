"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { useGSAP } from "@gsap/react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"
import "@fontsource-variable/syne"
import "@fontsource-variable/instrument-sans"
import "./mp.css"
import Aurora from "./reactbits/Aurora"
import { SiteParticles } from "./site-particles"
import { PathTrail } from "./path-trail"
import { AURORA_STOPS, BRAND } from "./tokens"
import { PROJECTS } from "./projects-data"
import { CodeSnippet } from "./code-snippet"

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)
ScrollTrigger.config({ ignoreMobileResize: true })

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

export function ProjectsPage() {
  const root = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const [reduceMotion, setReduceMotion] = useState(false)

  useEffect(() => {
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    const lenis = new Lenis({ autoRaf: true, lerp: 0.09 })
    lenisRef.current = lenis
    lenis.on("scroll", ScrollTrigger.update)
    return () => {
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  const go = (e: React.MouseEvent, id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    e.preventDefault()
    lenisRef.current?.scrollTo(target, { offset: -70 })
  }

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const mm = gsap.matchMedia()

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // page load: the title rises out of its mask line by line, then the intro settles in
        SplitText.create(".pj-title", {
          type: "lines",
          mask: "lines",
          maskClass: "pj-mask",
          autoSplit: true,
          onSplit: (self) => {
            el.classList.remove("pj-pre")
            return gsap
              .timeline({ defaults: { ease: "power4.out" }, delay: 0.1 })
              .from(self.lines, { yPercent: 110, duration: 1.2, stagger: 0.12 })
              .from(".pj-in", { y: 22, opacity: 0, duration: 0.9, stagger: 0.09 }, "-=0.8")
          },
        })

        // reading progress, frosted nav and hide-on-scroll-down, same as the home page
        gsap.to(".mp-progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.2 } })
        const nav = el.querySelector(".mp-nav")
        ScrollTrigger.create({ start: 0, end: "max", onUpdate: (self) => nav?.classList.toggle("is-hidden", self.direction === 1 && self.scroll() > 160) })
        ScrollTrigger.create({ start: 40, end: "max", onToggle: (self) => nav?.classList.toggle("is-solid", self.isActive) })

        // index rows: the rule draws across, then the row text arrives
        gsap.utils.toArray<HTMLElement>(".pj-row").forEach((row) => {
          gsap.fromTo(row, { "--draw": 0 }, { "--draw": 1, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: row, start: "top 92%", once: true } })
          gsap.from(row.querySelectorAll(".pj-row-in > *"), { y: 26, opacity: 0, duration: 0.9, stagger: 0.07, ease: "power3.out", scrollTrigger: { trigger: row, start: "top 92%", once: true } })
        })

        // each case: the frame opens from a small window to full width as it scrolls in, the shot inside slows down
        gsap.utils.toArray<HTMLElement>(".pj-case").forEach((c) => {
          const media = c.querySelector(".pj-media")
          const frame = c.querySelector(".mp-frame")
          const img = c.querySelector(".mp-shot img")
          const head = c.querySelectorAll(".pj-case-head > *")
          if (media) gsap.fromTo(media, { clipPath: "inset(16% 12% 8% 12% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 28px)", ease: "none", scrollTrigger: { trigger: media, start: "top 92%", end: "top 30%", scrub: true } })
          if (frame) gsap.fromTo(frame, { scale: 1.12 }, { scale: 1, ease: "none", scrollTrigger: { trigger: media, start: "top 92%", end: "top 30%", scrub: true } })
          if (img) gsap.fromTo(img, { yPercent: 6 }, { yPercent: -10, ease: "none", scrollTrigger: { trigger: media, start: "top bottom", end: "bottom top", scrub: true } })
          gsap.from(head, { y: 40, opacity: 0, duration: 1, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: c, start: "top 78%", once: true } })
          gsap.from(c.querySelectorAll(".pj-case-body > *"), { y: 30, opacity: 0, duration: 0.9, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: c.querySelector(".pj-case-body"), start: "top 88%", once: true } })
        })

        gsap.from(".pj-end > *", { y: 36, opacity: 0, duration: 1, stagger: 0.1, ease: "power3.out", scrollTrigger: { trigger: ".pj-end", start: "top 80%", once: true } })
      })

      // desktop with a mouse: hovering an index row floats a preview of that site beside the cursor
      mm.add("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", () => {
        const peek = el.querySelector<HTMLElement>(".pj-peek")
        if (!peek) return
        gsap.set(peek, { xPercent: -50, yPercent: -50, scale: 0.85, opacity: 0 })
        const qx = gsap.quickTo(peek, "x", { duration: 0.5, ease: "power3.out" })
        const qy = gsap.quickTo(peek, "y", { duration: 0.5, ease: "power3.out" })
        const rot = gsap.quickTo(peek, "rotation", { duration: 0.6, ease: "power3.out" })
        let lastX = 0
        const move = (e: PointerEvent) => {
          qx(e.clientX + 24)
          qy(e.clientY)
          rot(gsap.utils.clamp(-8, 8, (e.clientX - lastX) * 0.4))
          lastX = e.clientX
        }
        const rows = gsap.utils.toArray<HTMLElement>(".pj-row a")
        const shots = gsap.utils.toArray<HTMLElement>(".pj-peek img")
        const enters: Array<() => void> = []
        const leaves: Array<() => void> = []
        rows.forEach((row, i) => {
          const enter = () => {
            if (!shots[i]) return
            gsap.set(shots, { autoAlpha: 0 })
            gsap.set(shots[i], { autoAlpha: 1 })
            gsap.to(peek, { opacity: 1, scale: 1, duration: 0.45, ease: "power3.out", overwrite: "auto" })
          }
          const leave = () => gsap.to(peek, { opacity: 0, scale: 0.85, rotation: 0, duration: 0.35, ease: "power3.in", overwrite: "auto" })
          enters.push(enter)
          leaves.push(leave)
          row.addEventListener("pointerenter", enter)
          row.addEventListener("pointerleave", leave)
        })
        window.addEventListener("pointermove", move)
        return () => {
          window.removeEventListener("pointermove", move)
          rows.forEach((row, i) => {
            row.removeEventListener("pointerenter", enters[i])
            row.removeEventListener("pointerleave", leaves[i])
          })
        }
      })

      mm.add("(prefers-reduced-motion: reduce)", () => {
        el.classList.remove("pj-pre")
      })

      document.fonts?.ready.then(() => ScrollTrigger.refresh())
      return () => mm.revert()
    },
    { scope: root }
  )

  return (
    <div ref={root} className="mp pj pj-pre">
      <style>{`html, body { background: ${BRAND.obsidian}; }`}</style>
      <div className="mp-aurora" aria-hidden>
        <Aurora colorStops={AURORA_STOPS} amplitude={0.9} blend={0.6} speed={0.5} height={0.5} glow={0.5} opacity={0.6} dpr={1} mouseInteraction={false} paused={reduceMotion} />
      </div>
      <SiteParticles paused={reduceMotion} />
      <PathTrail />
      <div className="mp-progress" aria-hidden />

      <header className="mp-nav">
        <div className="mp-nav-in">
          <Link href="/" className="mp-logo" aria-label="Subit, back to the home page">
            Subit
          </Link>
          <nav className="mp-links" aria-label="Main">
            <Link href="/">Home</Link>
            <Link href="/#work">Work</Link>
            <Link href="/#contact">Contact</Link>
          </nav>
        </div>
      </header>

      <main id="top">
        <header className="mp-wrap pj-head">
          <h1 className="pj-title">Selected projects</h1>
          <p className="pj-lede pj-in">Every site I have designed and built, with what each one is for and what I made. Open any of them to see it live.</p>
        </header>

        <section className="mp-wrap pj-index" aria-label="Project index">
          <ul>
            {PROJECTS.map((p) => (
              <li key={p.title} className="pj-row">
                <a href={`#${slug(p.title)}`} onClick={(e) => go(e, slug(p.title))}>
                  <span className="pj-row-in">
                    <span className="pj-row-title">{p.title}</span>
                    <span className="pj-row-kind">{p.kind}</span>
                    <span className="pj-row-meta">{p.meta.join(", ")}</span>
                    <span className="pj-row-arrow" aria-hidden>
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
          <div className="pj-peek" aria-hidden>
            {PROJECTS.map((p) => (p.image ? <img key={p.title} src={p.image} alt="" /> : <span key={p.title} />))}
          </div>
        </section>

        {PROJECTS.map((p) => (
          <section key={p.title} id={slug(p.title)} className="pj-case" aria-labelledby={`${slug(p.title)}-t`}>
            <div className="mp-wrap">
              <div className="pj-case-head">
                <h2 id={`${slug(p.title)}-t`} className="pj-case-title">{p.title}</h2>
                <p className="pj-case-kind">{p.kind}</p>
              </div>
              <div className="pj-media">
                <div className="mp-frame">
                  <div className="mp-frame-bar">
                    <i /><i /><i />
                    <em>{p.url}</em>
                  </div>
                  {p.image ? (
                    <div className="mp-shot" style={{ ["--ar" as string]: p.ar }}>
                      <img src={p.image} alt={p.alt} loading="lazy" />
                    </div>
                  ) : (
                    <CodeSnippet />
                  )}
                </div>
              </div>
              <div className="pj-case-body">
                <p className="mp-p-desc">{p.description}</p>
                <div>
                  <div className="mp-p-meta">
                    {p.meta.map((m) => (
                      <span key={m}>{m}</span>
                    ))}
                  </div>
                  <a className="mp-p-link" href={p.href} target="_blank" rel="noopener noreferrer">
                    {p.cta}
                  </a>
                </div>
              </div>
            </div>
          </section>
        ))}

        <section className="mp-wrap pj-end" aria-labelledby="pj-end-title">
          <h2 id="pj-end-title" className="mp-h2">Have a website in mind?</h2>
          <p className="mp-note">Tell me what it needs to do and who it is for. I reply by email.</p>
          <Link className="mp-btn" href="/#contact">Start a conversation</Link>
        </section>
      </main>

      <footer className="mp-wrap mp-foot">
        <span>© {new Date().getFullYear()} Subit</span>
        <Link href="/">Back to home</Link>
      </footer>
    </div>
  )
}

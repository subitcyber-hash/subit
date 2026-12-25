"use client"

import { useState, useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { Instagram, ChevronDown } from "lucide-react"
import { OilButton } from "@/components/oil-button"
import SwarmCursor from "@/components/swarm-cursor"
import { LiveStrip } from "@/components/live-strip"

const IG_URL = "https://instagram.com/subynxz" // main account

// Reduced to 6 particles

export function Hero() {
  const [mounted, setMounted] = useState(false)
  const [isMobile, setIsMobile] = useState(true) // assume phone until measured
  // The cinematic loader announces when its reveal opens; the hero's entrance animations replay from there.
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setMounted(true)
    setIsMobile(window.matchMedia("(max-width: 767px)").matches)
    if (document.documentElement.dataset.loaded === "1") {
      setReady(true)
      return
    }
    const on = () => setReady(true)
    window.addEventListener("subit:loaded", on, { once: true })
    // safety net: never leave the hero hidden if the loader event is missed
    const t = window.setTimeout(on, 9000)
    return () => {
      window.removeEventListener("subit:loaded", on)
      window.clearTimeout(t)
    }
  }, [])

  // The swarm takes on the site accent color when it rushes / on click, and follows accent changes.
  const [accent, setAccent] = useState("#A5D8FF")
  useEffect(() => {
    const read = () => {
      const v = getComputedStyle(document.documentElement).getPropertyValue("--site-accent").trim()
      if (v) setAccent(v)
    }
    read()
    const on = () => requestAnimationFrame(read)
    window.addEventListener("subit:accent-change", on)
    return () => window.removeEventListener("subit:accent-change", on)
  }, [])

  // Scroll-linked zoom: the artwork slowly pushes in and fades to dark as you scroll down, melting into the next section.
  // Direct transform/opacity writes on two layers, once per frame, only while the hero is on screen.
  const sectionRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const sec = sectionRef.current
    if (!sec || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const art = sec.querySelector<HTMLElement>("[data-hero-art]")
    const dark = sec.querySelector<HTMLElement>("[data-hero-dark]")
    if (!art || !dark) return
    let raf = 0
    let visible = true
    const update = () => {
      raf = 0
      const h = sec.offsetHeight || 1
      const p = Math.max(0, Math.min(1, window.scrollY / h))
      art.style.transform = `translate3d(0, ${(p * 70).toFixed(1)}px, 0) scale(${(1.1 + p * 0.4).toFixed(3)})`
      dark.style.opacity = (p * 0.75).toFixed(3)
    }
    const onScroll = () => {
      if (visible && !raf) raf = requestAnimationFrame(update)
    }
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible) onScroll()
    })
    io.observe(sec)
    window.addEventListener("scroll", onScroll, { passive: true })
    update()
    return () => {
      window.removeEventListener("scroll", onScroll)
      io.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section ref={sectionRef} id="home" className="relative flex min-h-screen items-center justify-center overflow-hidden">

      {/* ── Background ── */}
      <div className="absolute inset-0">

        {/* Artwork: a 1920px copy (the 5464px original was heavy to decode), no live blur filter (expensive) —
            darkening is done by the overlay below. moves this layer with the mouse (transform only). */}
        <div
          data-hero-art
          className="absolute inset-0"
          style={{
            backgroundImage: "url('/hero-bg-1920.webp')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            transform: "scale(1.1)",
            willChange: "transform",
          }}
        />

        <div className="absolute inset-0 bg-black/62" />
        {/* darkens as you scroll away (see the scroll effect above) */}
        <div data-hero-dark className="absolute inset-0 bg-black" style={{ opacity: 0 }} />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />


        {/* 2 static glow orbs instead of 4 animated — massive perf win */}
        <div
          className="absolute -left-60 -top-60 h-[500px] w-[500px] rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)" }}
        />
        <div
          className="absolute -bottom-60 -right-60 h-[600px] w-[600px] rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(59,130,246,0.10) 0%, transparent 70%)" }}
        />
        {/* One subtle center pulse — only 1 animated orb */}
        <motion.div
          className="absolute left-1/2 top-1/2 h-[400px] w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
          style={{ background: "radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)", willChange: "transform, opacity" }}
          animate={isMobile ? { scale: 1, opacity: 0.5 } : { scale: [1, 1.3, 1], opacity: [0.3, 0.7, 0.3] }}
          transition={isMobile ? { duration: 0 } : { duration: 8, repeat: Infinity, ease: "easeInOut" }}
        />


      </div>

      {/* Bottom fade — blends the hero into the About section */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-2/5 bg-gradient-to-b from-transparent via-background/70 to-background"
      />

      {/* cinematic frame: corner brackets + vertical Japanese caption (decoration only) */}
      <div className="hero-frame pointer-events-none absolute inset-6 z-[6] hidden sm:block" aria-hidden="true">
        <i className="hf-c hf-tl" /><i className="hf-c hf-tr" /><i className="hf-c hf-bl" /><i className="hf-c hf-br" />
        <span className="hf-side hf-left">放浪 · WANDERER</span>
        <span className="hf-side hf-right">SUBIT · 2026</span>
      </div>

      {/* ── Swarm: a particle swarm follows the cursor behind the whole hero; it pours around the buttons ── */}
      <SwarmCursor
        key={ready ? "swarm-in" : "swarm-pre"}
        className="relative z-10 w-full"
        style={{ height: "auto" }}
        count={isMobile ? 320 : 800}
        size={isMobile ? 2.2 : 2.6}
        spread={isMobile ? 70 : 100}
        swirl={0.6}
        clickEffect="burst"
        color="#ffffff"
        accentColor={accent}
        idle="roam"
      >
      <div className="relative flex min-h-screen w-full items-center justify-center">
      {/* ── Main Content ── */}
      {/* No-JS: never leave the hero hidden */}
      <noscript>
        <style>{`.hero-pre{visibility:visible!important}`}</style>
      </noscript>
      {/* Hidden (but in the HTML, for SEO) while the loader is up; the key change then mounts it fresh so its
          entrance animations play ONCE, exactly when the loader opens — not once behind the loader and again after. */}
      <div
        key={ready ? "in" : "pre"}
        className={`${ready ? "" : "hero-pre "}relative z-10 mx-auto max-w-7xl px-6 text-center`}
        style={{ visibility: ready ? "visible" : "hidden" }}
      >

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mb-6 flex justify-center"
        >
          <span className="glass-light rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-[0.2em] text-white/60">
            Coding · Web Design · Video Editing · Graphic Design
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="mb-10 text-7xl font-bold tracking-tighter text-foreground sm:text-8xl md:text-9xl"
          style={{ textShadow: "0 0 60px rgba(255,255,255,0.25)" }}
        >
          <span className="ink"><span className="ink-t">𝔖𝔘𝔅ℑ𝔗</span></span>
        </motion.h1>


        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-wrap items-center justify-center gap-4"
        >
          {/* Instagram (main account) */}
          <OilButton href={IG_URL}>
            <Instagram size={18} className="relative z-10" />
            <span className="relative z-10">Instagram</span>
          </OilButton>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 1.0 }}
          className="mt-6 flex justify-center"
        >
          <LiveStrip />
        </motion.div>
      </div>

      {/* Scroll */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
        className="absolute bottom-10 left-1/2 -translate-x-1/2"
      >
        <motion.a
          href="#about"
          className="flex flex-col items-center gap-2 text-white/40 transition-colors hover:text-white/70"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          <span className="text-xs uppercase tracking-widest">Scroll</span>
          <ChevronDown size={20} />
        </motion.a>
      </motion.div>
      </div>
      </SwarmCursor>
    </section>
  )
}
"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { Instagram, ChevronDown } from "lucide-react"
import { OilButton } from "@/components/oil-button"
import { Hero3D } from "@/components/hero-3d"
import { useTypingAnimation } from "@/hooks/use-typing"

const IG_URL = "https://instagram.com/subynxz" // main account

// Reduced to 6 particles

// Isolated so the 10x/sec typing updates re-render only this span, not the whole hero
function TypingText() {
  const typedText = useTypingAnimation()
  return (
    <>
      {typedText}<span className="animate-pulse">|</span>
    </>
  )
}

// Greets the visitor by THEIR local time. Computed after mount so server/client HTML match;
// the space is reserved (fixed height) so nothing jumps when it appears.
function greetingFor(hour: number) {
  if (hour >= 5 && hour < 12) return { text: "Good morning", emoji: "☀️" }
  if (hour >= 12 && hour < 17) return { text: "Good afternoon", emoji: "🌤️" }
  if (hour >= 17 && hour < 21) return { text: "Good evening", emoji: "🌇" }
  return { text: "Good night", emoji: "🌙" }
}

function Greeting() {
  const [g, setG] = useState<{ text: string; emoji: string } | null>(null)
  useEffect(() => {
    const update = () => setG(greetingFor(new Date().getHours()))
    update()
    const id = window.setInterval(update, 60_000) // keeps up if the tab stays open past a boundary
    return () => window.clearInterval(id)
  }, [])
  return (
    <div className="mb-2 h-6 text-sm font-medium tracking-wide text-site-accent" aria-live="off">
      {g && (
        <motion.span initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.4 }} className="inline-block">
          {g.text}, welcome <span aria-hidden>{g.emoji}</span>
        </motion.span>
      )}
    </div>
  )
}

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

  return (
    <section id="home" className="relative flex min-h-screen items-center justify-center overflow-hidden">

      {/* ── Background ── */}
      <div className="absolute inset-0">

        {/* Static image — always shown */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: "url('/hero-bg.webp')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            filter: "blur(3px) brightness(0.5) contrast(1.05)",
            // 3D depth: the artwork tilts and slides against the mouse (--px/--py come from <Hero3D />)
            transform:
              "perspective(1400px) rotateY(calc(var(--px, 0) * 2.2deg)) rotateX(calc(var(--py, 0) * -1.6deg)) translate3d(calc(var(--px, 0) * -16px), calc(var(--py, 0) * -10px), 0) scale(1.14)",
            willChange: "transform",
          }}
        />

        {/* Video — no drift animation, just static */}
        {mounted && ready && !isMobile && (
        <div className="absolute inset-0 hidden sm:block">
          <video
            autoPlay loop muted playsInline preload="none"
            className="h-full w-full object-cover"
            style={{ filter: "blur(3px) brightness(0.35)" }}
          >
            <source src="/hero-bg.mp4" type="video/mp4" />
          </video>
        </div>
        )}

        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80" />

        {/* 3D background: perspective grid room + floating wireframe solids, swings with the mouse */}
        <Hero3D />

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

      {/* ── Main Content ── */}
      <div key={ready ? "in" : "pre"} className="relative z-10 mx-auto max-w-7xl px-6 text-center">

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
          className="mb-6 text-7xl font-bold tracking-tighter text-foreground sm:text-8xl md:text-9xl"
          style={{ textShadow: "0 0 60px rgba(255,255,255,0.25)" }}
        >
          𝔖𝔘𝔅ℑ𝔗
        </motion.h1>

        <Greeting />
        <p className="mb-10 text-lg text-white/50">
          <TypingText />
        </p>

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
    </section>
  )
}
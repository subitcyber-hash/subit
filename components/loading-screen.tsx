"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { AnimatePresence, animate, motion } from "framer-motion"

// Cinematic page loader (home page only):
//   1. image cards cycle one after another (clip-path wipe + settle), with counter, label and progress
//   2. the last card is the SUBIT wordmark
//   3. exit: the whole loader fades + scales away (opacity/transform only, so it stays on the GPU and never lags)
// It announces itself to the rest of the page with the `subit:loaded` event + <html data-loaded> so the hero's
// entrance animations start exactly when the reveal opens. Skippable. Reduced motion → quick fade.

const CARDS = [
  { src: "/profile.jpg", label: "Creator", pos: "50% 25%" },
  { src: "/luffy.webp", label: "Anime", pos: "50% 40%" },
  { src: "/eren.webp", label: "Art", pos: "50% 35%" },
  { src: "/hero-bg-1920.webp", label: "Good vibes", pos: "50% 40%" },
]
const TOTAL = CARDS.length + 1 // + wordmark card
const STEP = 520 // ms each card stays
const REVEAL = 0.8 // s for the exit fade
const EASE = [0.76, 0, 0.24, 1] as const

const pad = (n: number) => String(n).padStart(2, "0")

function announceLoaded() {
  document.documentElement.dataset.loaded = "1"
  window.dispatchEvent(new Event("subit:loaded"))
}

export function LoadingScreen() {
  const pathname = usePathname()
  const [phase, setPhase] = useState<"cards" | "reveal" | "done">("cards")
  const [idx, setIdx] = useState(0)
  const pctRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [reduced, setReduced] = useState(false)
  const pageReady = useRef(false)

  const reveal = useCallback(
    (fast = false) => {
      setPhase((p) => (p === "cards" ? "reveal" : p))
      window.setTimeout(announceLoaded, fast ? 120 : 380)
      const el = rootRef.current
      if (!el) return setPhase("done")
      el.animate(
        [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0, transform: "scale(1.06)" },
        ],
        { duration: (fast ? 0.5 : REVEAL) * 1000, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" },
      ).onfinish = () => setPhase("done")
    },
    [],
  )

  // lock scroll while the loader is up
  useEffect(() => {
    if (pathname !== "/" || phase === "done") return
    const el = document.documentElement
    const prev = el.style.overflow
    el.style.overflow = "hidden"
    return () => {
      el.style.overflow = prev
    }
  }, [pathname, phase])

  useEffect(() => {
    if (pathname !== "/") return
    const rm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    setReduced(rm)

    // warm the images so cards never pop in
    CARDS.forEach((c) => {
      const im = new window.Image()
      im.src = c.src
    })
    const markReady = () => (pageReady.current = true)
    if (document.readyState === "complete") markReady()
    else window.addEventListener("load", markReady, { once: true })

    if (rm) {
      const t = window.setTimeout(() => {
        announceLoaded()
        setPhase("done")
      }, 450)
      return () => window.clearTimeout(t)
    }

    const total = STEP * TOTAL
    const prog = animate(0, 100, { duration: total / 1000, ease: "easeInOut", onUpdate: (v) => {
        if (pctRef.current) pctRef.current.textContent = `${Math.round(v)}%`
        if (barRef.current) barRef.current.style.transform = `scaleX(${v / 100})`
      },
    })
    let i = 0
    const tick = window.setInterval(() => {
      i++
      if (i < TOTAL) return setIdx(i)
      // all cards shown → wait (max 2.5s) for the page itself, then reveal
      window.clearInterval(tick)
      const started = Date.now()
      const wait = window.setInterval(() => {
        if (pageReady.current || Date.now() - started > 2500) {
          window.clearInterval(wait)
          reveal()
        }
      }, 80)
    }, STEP)

    return () => {
      prog.stop()
      window.clearInterval(tick)
    }
  }, [pathname, reveal])

  // Esc / Enter / Space skips
  useEffect(() => {
    if (pathname !== "/" || phase !== "cards") return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") reveal(true)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [pathname, phase, reveal])

  if (pathname !== "/" || phase === "done") return null

  if (reduced) {
    return (
      <motion.div className="fixed inset-0 z-[999] bg-black" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.45, delay: 0.1 }} aria-hidden />
    )
  }

  const last = idx === TOTAL - 1
  const label = last ? "Subit" : CARDS[idx].label

  return (
    <>
      {/* without JavaScript the loader would never leave */}
      <noscript>
        <style>{`.cl-root{display:none!important}`}</style>
      </noscript>
      <div
        ref={rootRef}
        className="cl-root fixed inset-0 z-[999] overflow-hidden bg-black text-white"
        style={{ willChange: "opacity, transform" }}
        role="status"
        aria-label="Loading"
      >
        {/* soft accent glow behind the cards */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[70vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--site-accent) 20%, transparent), transparent 68%)" }}
        />

        {/* top bar */}
        <motion.div
          className="absolute inset-x-0 top-0 flex items-center justify-between px-6 py-6 sm:px-10"
          animate={{ opacity: phase === "reveal" ? 0 : 1 }}
          transition={{ duration: 0.3 }}
        >
          <span className="text-xs font-medium uppercase tracking-[0.5em] text-white/70">Subit</span>
          <button
            type="button"
            data-nosfx
            onClick={() => reveal(true)}
            className="rounded-full border border-white/15 px-4 py-1.5 text-[11px] uppercase tracking-[0.25em] text-white/50 transition-colors hover:border-white/40 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Skip
          </button>
        </motion.div>

        {/* card stack */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative aspect-[4/5] w-[min(64vw,290px)]" style={{ perspective: 1000 }}>
            <AnimatePresence initial>
              <motion.div
                key={idx}
                className="absolute inset-0 overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 "
                initial={{ clipPath: "inset(100% 0% 0% 0%)", y: 40, rotate: idx % 2 ? 3 : -3 }}
                animate={{ clipPath: "inset(0% 0% 0% 0%)", y: 0, rotate: 0, transition: { duration: 0.55, ease: EASE } }}
                exit={{ opacity: 0, scale: 0.92, y: -40, transition: { duration: 0.35, ease: "easeIn" } }}
              >
                {last ? (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-neutral-900 to-black">
                    <motion.span
                      className="text-6xl font-bold tracking-tighter text-white sm:text-7xl"
                      style={{ textShadow: "0 0 50px color-mix(in srgb, var(--site-accent) 55%, transparent)" }}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.8, delay: 0.25, ease: EASE }}
                    >
                      𝔖𝔘𝔅ℑ𝔗
                    </motion.span>
                    <motion.span
                      className="mt-4 text-[10px] uppercase tracking-[0.5em] text-white/50"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.6 }}
                    >
                      subit.site
                    </motion.span>
                  </div>
                ) : (
                  <>
                    <motion.img
                      src={CARDS[idx].src}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover"
                      style={{ objectPosition: CARDS[idx].pos, willChange: "transform" }}
                      initial={{ scale: 1.35 }}
                      animate={{ scale: 1.02 }}
                      transition={{ duration: STEP / 1000 + 0.6, ease: "easeOut" }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                    <span className="absolute left-4 top-3 text-5xl font-bold leading-none tracking-tighter text-white/90 sm:text-6xl">
                      {pad(idx + 1)}
                    </span>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* bottom bar: label · counter · percent */}
        <motion.div
          className="absolute inset-x-0 bottom-0 px-6 pb-8 sm:px-10"
          animate={{ opacity: phase === "reveal" ? 0 : 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="mb-4 flex items-end justify-between text-xs uppercase tracking-[0.3em] text-white/60">
            <div className="flex items-baseline gap-4">
              <span className="tabular-nums text-white/90">
                {pad(idx + 1)} <span className="text-white/30">/ {pad(TOTAL)}</span>
              </span>
              <span className="relative inline-block h-4 w-28 overflow-hidden align-bottom">
                <AnimatePresence mode="popLayout">
                  <motion.span
                    key={label}
                    className="absolute left-0 top-0 whitespace-nowrap text-site-accent"
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "-100%" }}
                    transition={{ duration: 0.4, ease: EASE }}
                  >
                    {label}
                  </motion.span>
                </AnimatePresence>
              </span>
            </div>
            <span ref={pctRef} className="tabular-nums text-white/90">0%</span>
          </div>
          <div className="h-px w-full overflow-hidden bg-white/10">
            <div ref={barRef} className="h-full origin-left bg-site-accent" style={{ transform: "scaleX(0)", willChange: "transform" }} />
          </div>
        </motion.div>
      </div>
    </>
  )
}

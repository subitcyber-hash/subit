"use client"

import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { Gamepad2, Palette, Trophy, Shield, Video, Smartphone, Layout, Code2, Layers } from "lucide-react"
import Image from "next/image"
import { BIRTH_DATE } from "@/lib/age"
import { clamp01, useScrub } from "@/lib/use-scrub"

// ABOUT — redesigned to match the rest of the page (Anton display type, hairlines, cloud sky showing through):
//  1. a pinned statement whose words light up one by one as you scroll
//  2. the details: flip photo, big-number stats, bio, tools and favourites as clean hairline rows

const STATEMENT =
  "Hey, I'm Subit. I'm just a guy trying to figure life out, build cool things, and become someone I'm proud of. Into technology, web design, and exploring what the internet has to offer."
const WORDS = STATEMENT.split(" ")
const ACCENT_WORD = 2 // "Subit."

const stats = [
  { label: "Born", value: "2008" },
  { label: "Birthday", value: "May 27" },
  { label: "Class", value: "HSC" },
]

const favourites = [
  { icon: Gamepad2, label: "Favorite games", value: "COD · Minecraft · Elden Ring" },
  { icon: Palette, label: "Favorite colors", value: "Black · White · Blue" },
  { icon: Trophy, label: "Football team", value: "Argentina" },
  { icon: Shield, label: "Football club", value: "Barcelona" },
]

const tools = [
  { icon: Video, label: "CapCut" },
  { icon: Smartphone, label: "Alight Motion" },
  { icon: Layout, label: "Canva" },
  { icon: Code2, label: "VS Code" },
  { icon: Layers, label: "Next.js" },
]

const CSS = `
.ab-display{font-family:var(--font-anton),Impact,"Arial Narrow",sans-serif;text-transform:uppercase;font-weight:400}
.ab-eyebrow{font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted-foreground)}
.ab-hair{border-color:color-mix(in srgb,var(--foreground) 20%,transparent)}

/* 1. pinned statement */
.ab-intro{position:relative}
.ab-stick{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden;display:flex;flex-direction:column;justify-content:center;padding:0 6vw}
.ab-top{position:absolute;left:6vw;right:6vw;top:calc(50% - min(31vh,300px) - 44px);display:flex;justify-content:space-between}
.ab-statement{font-size:clamp(30px,4.7vw,80px);line-height:1.04;letter-spacing:.004em;max-width:19em;margin:0;color:var(--foreground)}
.ab-w{display:inline-block;margin-right:.26em;opacity:.16;will-change:opacity}
.ab-w[data-accent="1"]{color:var(--site-accent)}
.ab-bar{position:absolute;left:6vw;bottom:7vh;display:flex;align-items:center;gap:14px;font-family:var(--font-mono),monospace;font-size:13px;color:var(--muted-foreground)}
.ab-bar i{display:block;width:120px;height:2px;background:color-mix(in srgb,var(--foreground) 15%,transparent);position:relative;overflow:hidden}
.ab-bar i b{position:absolute;inset:0;background:var(--site-accent);transform-origin:left;transform:scaleX(0)}

/* 2. details */
.ab-detail{max-width:1280px;margin:0 auto;padding:10vh 6vw 14vh;display:grid;grid-template-columns:5fr 7fr;gap:clamp(32px,5vw,84px);align-items:start}
.ab-photo{position:sticky;top:12vh}
.ab-frame{border:1px solid color-mix(in srgb,var(--foreground) 22%,transparent);border-radius:22px;padding:10px;background:color-mix(in srgb,var(--foreground) 4%,transparent)}
.ab-cap{display:flex;justify-content:space-between;margin-top:14px}
.ab-head{font-size:clamp(40px,5.4vw,92px);line-height:.92;margin:10px 0 clamp(22px,3vw,40px);color:var(--foreground)}
.ab-stats{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid;border-left:1px solid}
.ab-stat{border-right:1px solid;border-bottom:1px solid;padding:clamp(16px,2vw,30px)}
.ab-stat b{display:block;font-family:var(--font-anton),Impact,sans-serif;font-weight:400;text-transform:uppercase;font-size:clamp(38px,4.6vw,78px);line-height:1;color:var(--foreground)}
.ab-stat b small{font-family:var(--font-mono),monospace;font-size:.22em;letter-spacing:.02em;color:var(--site-accent);margin-left:2px}
.ab-stat span{display:block;margin-top:10px}
.ab-bio{margin:clamp(26px,3vw,44px) 0;display:grid;gap:16px;font-size:clamp(16px,1.3vw,20px);line-height:1.7;color:color-mix(in srgb,var(--foreground) 80%,transparent);max-width:60ch}
.ab-bio strong{color:var(--foreground);font-weight:700}
.ab-sub{margin:clamp(26px,3vw,40px) 0 12px}
.ab-tags{display:flex;flex-wrap:wrap;gap:8px}
.ab-tag{display:inline-flex;align-items:center;gap:8px;border:1px solid color-mix(in srgb,var(--foreground) 30%,transparent);border-radius:99px;padding:7px 15px;font-size:13px;color:var(--foreground);background:color-mix(in srgb,var(--foreground) 6%,transparent);transition:border-color .3s,transform .3s}
.ab-tag:hover{border-color:var(--site-accent);transform:translateY(-2px)}
.ab-tag svg{color:var(--site-accent)}
.ab-fav{display:flex;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid}
.ab-fav:first-child{border-top:1px solid}
.ab-fav svg{color:var(--site-accent);flex:none}
.ab-fav em{font-style:normal;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted-foreground);flex:none;width:11em}
.ab-fav span{margin-left:auto;text-align:right;font-weight:600;color:var(--foreground)}
@media (max-width:860px){
  .ab-detail{grid-template-columns:1fr}
  .ab-photo{position:relative;top:auto;max-width:460px}
  .ab-statement{font-size:8.4vw}
  .ab-top{top:calc(50% - 31vh - 20px)}
  .ab-fav{flex-wrap:wrap;gap:6px 14px}
  .ab-fav em{width:auto}
  .ab-fav span{margin-left:0;text-align:left;width:100%}
}
@media (prefers-reduced-motion:reduce){
  .ab-stick{position:relative;height:auto;padding:12vh 6vw}
  .ab-top{position:static;margin-bottom:24px}
  .ab-w{opacity:1}
  .ab-bar{display:none}
}
`

// ── flip photo ──────────────────────────────────────────
const FLIP_FACES = [
  { src: "/luffy.webp", alt: "Luffy" },
  { src: "/eren.webp", alt: "Eren" },
]

function FlipCard() {
  const [flipped, setFlipped] = useState(false)
  return (
    <motion.button
      type="button"
      aria-label="Flip profile card"
      aria-pressed={flipped}
      onClick={() => setFlipped((f) => !f)}
      className="relative block aspect-[4/5] w-full cursor-pointer rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-site-accent/60"
      style={{ perspective: "1200px", WebkitTapHighlightColor: "transparent" }}
    >
      <motion.div
        className="relative h-full w-full"
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        style={{ transformStyle: "preserve-3d", willChange: "transform" }}
      >
        {FLIP_FACES.map((face, i) => (
          <div
            key={face.src}
            className="absolute inset-0 rounded-2xl"
            style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: i === 1 ? "rotateY(180deg)" : undefined }}
          >
            <Image src={face.src} alt={face.alt} fill sizes="(min-width: 860px) 480px, 100vw" className="rounded-2xl object-cover object-center" draggable={false} />
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-black/45 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-white/15 bg-black/55 px-3.5 py-1.5">
              <span className="text-[10px] uppercase tracking-widest text-white/80">Tap to flip</span>
            </div>
          </div>
        ))}
      </motion.div>
    </motion.button>
  )
}

// live age, big: whole years in display type, the running decimals beside it (DOM text updated directly, only while visible)
function AgeBig() {
  const root = useRef<HTMLElement>(null)
  const whole = useRef<HTMLSpanElement>(null)
  const dec = useRef<HTMLElement>(null)
  const get = () => ((Date.now() - BIRTH_DATE.getTime()) / (1000 * 60 * 60 * 24 * 365.25)).toFixed(9).split(".")
  const [w0, d0] = get()
  useEffect(() => {
    const el = root.current
    if (!el) return
    let id: ReturnType<typeof setInterval> | null = null
    const tick = () => {
      const [w, d] = get()
      if (whole.current) whole.current.textContent = w
      if (dec.current) dec.current.textContent = `.${d}`
    }
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) {
        tick()
        if (id === null) id = setInterval(tick, 100)
      } else if (id !== null) {
        clearInterval(id)
        id = null
      }
    })
    io.observe(el)
    return () => {
      if (id !== null) clearInterval(id)
      io.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <b ref={root as React.RefObject<HTMLElement>}>
      <span ref={whole} suppressHydrationWarning>{w0}</span>
      <small ref={dec} suppressHydrationWarning>.{d0}</small>
    </b>
  )
}

const rise = {
  initial: { opacity: 0, y: 34 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
}

export function About() {
  const wrap = useRef<HTMLDivElement>(null)
  const words = useRef<(HTMLSpanElement | null)[]>([])
  const bar = useRef<HTMLElement>(null)
  const last = useRef<number[]>([])

  useScrub(wrap, (p) => {
    const lit = clamp01(p / 0.82) * WORDS.length // all words are lit at 82%, then the screen holds
    words.current.forEach((el, i) => {
      if (!el) return
      const k = clamp01(lit - i)
      const v = Math.round((0.16 + 0.84 * k) * 100) / 100
      if (last.current[i] !== v) {
        last.current[i] = v
        el.style.opacity = String(v)
      }
    })
    if (bar.current) bar.current.style.transform = `scaleX(${p})`
  })

  return (
    <section id="about" className="relative">
      <style>{CSS}</style>

      {/* 1 — statement */}
      <div ref={wrap} className="ab-intro" style={{ height: "300vh" }}>
        <div className="ab-stick">
          <div className="ab-top ab-eyebrow" aria-hidden="true">
            <span>(About me)</span>
            <span>Barishal, BD</span>
          </div>
          <h2 className="ab-display ab-statement" aria-label={STATEMENT}>
            {WORDS.map((w, i) => (
              <span
                key={i}
                aria-hidden="true"
                ref={(el) => {
                  words.current[i] = el
                }}
                className="ab-w"
                data-accent={i === ACCENT_WORD ? "1" : "0"}
              >
                {w}
              </span>
            ))}
          </h2>
          <div className="ab-bar" aria-hidden="true">
            <span>Scroll</span>
            <i><b ref={bar as React.RefObject<HTMLElement>} /></i>
          </div>
        </div>
      </div>

      {/* 2 — details */}
      <div className="ab-detail">
        <motion.div className="ab-photo" {...rise}>
          <div className="ab-frame">
            <FlipCard />
          </div>
          <div className="ab-cap ab-eyebrow">
            <span>Subit</span>
            <span>2026</span>
          </div>
        </motion.div>

        <div>
          <motion.div {...rise}>
            <span className="ab-eyebrow">The details</span>
            <h3 className="ab-display ab-head">A little more<br />about me</h3>
          </motion.div>

          <motion.div className="ab-stats ab-hair" {...rise}>
            <div className="ab-stat ab-hair">
              <AgeBig />
              <span className="ab-eyebrow">Years old</span>
            </div>
            {stats.map((s) => (
              <div key={s.label} className="ab-stat ab-hair">
                <b>{s.value}</b>
                <span className="ab-eyebrow">{s.label}</span>
              </div>
            ))}
          </motion.div>

          <motion.div className="ab-bio" {...rise}>
            <p>
              Outside of that, I&apos;m usually listening to music, watching anime, or spending hours exploring things that catch my
              interest. I like creating things that reflect my own taste, whether it&apos;s a website, a new idea, or something
              completely random that I decided to try. I can be curious about pretty much anything, and I enjoy learning things at my
              own pace.
            </p>
            <p>
              I don&apos;t have everything figured out yet, and honestly, I don&apos;t think I need to. I&apos;m just here to grow,
              create, make memories, and see where life takes me.
            </p>
            <p>
              <strong>Just me, my little world, and a lot left to figure out.</strong>
            </p>
          </motion.div>

          <motion.div {...rise}>
            <p className="ab-eyebrow ab-sub">Tools I use</p>
            <div className="ab-tags">
              {tools.map((t) => (
                <span key={t.label} className="ab-tag">
                  <t.icon size={14} />
                  {t.label}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div {...rise}>
            <p className="ab-eyebrow ab-sub">Favourites</p>
            <div>
              {favourites.map((f) => (
                <div key={f.label} className="ab-fav ab-hair">
                  <f.icon size={18} />
                  <em>{f.label}</em>
                  <span>{f.value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

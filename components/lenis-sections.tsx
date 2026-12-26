"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { clamp01, ease, useScrub } from "@/lib/use-scrub"

const CSS = `
.ls-display{font-family:var(--font-anton),Impact,"Arial Narrow",sans-serif;text-transform:uppercase;line-height:.88;letter-spacing:.005em;font-weight:400}
.ls-wide{font-weight:800;text-transform:uppercase;letter-spacing:.06em}
.ls-wrap{position:relative}
.ls-stick{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden}
.ls-eyebrow{font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted-foreground)}

/* ---- 1. pinned "what I make" ---- */
.ls-what{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:32px;height:100%;padding:0 6vw}
.ls-what-title{font-size:clamp(64px,11vw,190px);color:var(--foreground)}
.ls-what-right{display:flex;flex-direction:column;gap:clamp(8px,2vh,22px)}
.ls-drum-wrap{position:relative;height:clamp(250px,40vh,390px);perspective:900px}
.ls-drum{position:absolute;inset:0;transform-style:preserve-3d;will-change:transform}
.ls-drum-item{position:absolute;left:0;right:0;top:50%;height:clamp(54px,8vh,88px);margin-top:calc(clamp(54px,8vh,88px) / -2);display:flex;align-items:center;gap:clamp(14px,1.6vw,26px);backface-visibility:hidden;will-change:transform,opacity;white-space:nowrap}
.ls-drum-num{font-family:var(--font-mono),monospace;font-size:13px;letter-spacing:.12em;color:var(--muted-foreground);width:2.4em}
.ls-drum-item h3{font-size:clamp(34px,5vw,84px);margin:0;line-height:1;color:var(--foreground)}
.ls-drum-item[data-on="1"] h3{color:var(--site-accent)}
.ls-drum-item[data-on="1"] .ls-drum-num{color:var(--site-accent)}
.ls-info-wrap{position:relative;margin-top:clamp(16px,6vh,60px);min-height:clamp(130px,19vh,190px);padding-left:calc(2.4em * 13px / 13 + clamp(14px,1.6vw,26px) + 14px)}
.ls-info{position:absolute;left:calc(13px * 2.4 + clamp(14px,1.6vw,26px));right:0;top:0;opacity:0;transform:translateY(12px);transition:opacity .45s ease,transform .45s cubic-bezier(.2,.8,.2,1);pointer-events:none}
.ls-info[data-on="1"]{opacity:1;transform:none;pointer-events:auto}
.ls-info p{font-size:clamp(15px,1.3vw,20px);line-height:1.6;color:color-mix(in srgb,var(--foreground) 82%,transparent);max-width:520px;margin:0 0 16px}
.ls-tags{display:flex;flex-wrap:wrap;gap:8px}
.ls-tag{border:1px solid color-mix(in srgb,var(--foreground) 30%,transparent);border-radius:99px;padding:6px 14px;font-size:12px;color:var(--foreground);background:color-mix(in srgb,var(--foreground) 6%,transparent)}
.ls-count{position:absolute;left:6vw;bottom:7vh;display:flex;align-items:center;gap:14px;font-family:var(--font-mono),monospace;font-size:13px;color:var(--muted-foreground)}
.ls-count i{display:block;width:120px;height:2px;background:color-mix(in srgb,var(--foreground) 15%,transparent);position:relative;overflow:hidden}
.ls-count i b{position:absolute;inset:0;background:var(--site-accent);transform-origin:left;transform:scaleX(0)}
@media (max-width:760px){.ls-what{grid-template-columns:1fr;align-content:center;gap:20px;padding:0 24px}.ls-what-title{font-size:17vw}.ls-drum-wrap{height:210px;clip-path:inset(0)}.ls-drum-item h3{font-size:34px}.ls-info-wrap{padding-left:0}.ls-info{left:0}.ls-count{left:24px}}

/* ---- 2. horizontal showcase ---- */
.ls-showcase-head{position:absolute;left:6vw;top:calc(50% - 38vh - 8px);z-index:2}
.ls-track{display:flex;gap:2.4vw;align-items:center;height:100%;padding:0 6vw;will-change:transform;width:max-content}
.ls-card{position:relative;flex:none;width:min(72vw,820px);color:inherit;text-decoration:none;display:block}
.ls-card-img{height:min(50vh,460px);border-radius:14px;overflow:hidden;position:relative;background:#111;border:1px solid color-mix(in srgb,var(--foreground) 14%,transparent)}
.ls-card-img i{position:absolute;inset:0;background-size:cover;background-position:center top;transition:transform .8s cubic-bezier(.16,1,.3,1)}
.ls-card:hover .ls-card-img i{transform:scale(1.05)}
.ls-card-img em{position:absolute;left:14px;top:14px;font-style:normal;font-size:11px;letter-spacing:.16em;text-transform:uppercase;background:var(--site-accent);color:#0a0a0a;padding:4px 10px;border-radius:4px;font-weight:700}
.ls-card-cap{display:flex;justify-content:space-between;align-items:baseline;margin-top:14px;gap:12px}
.ls-card-cap b{font-size:20px;color:var(--foreground)}
.ls-card-cap span{font-size:14px;color:var(--muted-foreground)}
.ls-more{flex:none;width:min(60vw,520px);padding:0 2vw}
.ls-more h3{font-size:clamp(40px,5vw,84px);color:var(--foreground);margin:0 0 22px}
.ls-pill{display:inline-flex;align-items:center;gap:10px;background:var(--site-accent);color:#0a0a0a;font-weight:800;font-size:13px;letter-spacing:.12em;text-transform:uppercase;padding:16px 26px;border-radius:12px;text-decoration:none;transition:transform .25s}
.ls-pill:hover{transform:translateY(-3px)}
@media (max-width:760px){.ls-card{width:82vw}.ls-showcase-head{left:24px}.ls-track{padding:0 24px}}

/* ---- 3. giant scaling text ---- */
.ls-giant{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%}
.ls-giant span{display:block;line-height:.95;font-size:clamp(90px,24vw,420px);color:color-mix(in srgb,var(--foreground) 42%,transparent);white-space:nowrap}

/* ---- 4. expanding light panel ---- */
.ls-panel-stick{background:transparent}
.ls-panel{position:absolute;inset:0;background:#ececec;color:#0b0b0b}
.ls-panel-inner{position:absolute;inset:0;padding:0 6vw}
.ls-panel h2{position:absolute;right:6vw;top:15vh;text-align:right;font-size:clamp(30px,5.2vw,86px);color:#0b0b0b;margin:0;will-change:transform,opacity}
.ls-panel h2 span{display:block;color:#8a8a8a}
.ls-panel-note{position:absolute;right:6vw;top:calc(15vh + clamp(60px,10vw,170px));max-width:340px;text-align:right;margin:0;font-size:clamp(14px,1.2vw,17px);line-height:1.5;color:#444}
.ls-big{position:absolute;left:50%;bottom:-6vw;transform:translateX(-50%);font-size:clamp(160px,32vw,560px);color:rgba(0,0,0,.05);white-space:nowrap;pointer-events:none;line-height:.8}
.ls-num{position:absolute;left:6vw;top:calc(50% - 26vh);width:min(34vw,420px);height:min(52vh,440px);border:1px solid #0b0b0b;background:#ececec;padding:22px;display:flex;flex-direction:column;justify-content:space-between;will-change:transform,opacity}
.ls-num strong{font-family:var(--font-anton),Impact,sans-serif;font-weight:400;font-size:clamp(54px,7vw,110px);line-height:.9;color:color-mix(in srgb,var(--site-accent) 55%,#0b0b0b)}
.ls-num p{margin:0;font-size:clamp(15px,1.5vw,22px);font-weight:800;text-transform:uppercase;line-height:1.15;color:#0b0b0b}
@media (max-width:760px){.ls-num{left:24px;width:76vw;height:30vh;top:calc(50% - 8vh);padding:16px}.ls-panel-note{display:none}.ls-panel h2{right:24px;top:12vh}}

@media (prefers-reduced-motion:reduce){
  .ls-wrap{height:auto!important}
  .ls-stick{position:relative;height:auto;min-height:60vh;overflow:visible;padding:60px 0}
  .ls-what{height:auto}
  .ls-drum-wrap{height:auto;perspective:none}
  .ls-drum{position:static;transform:none!important}
  .ls-drum-item{position:static;margin:0 0 6px;transform:none!important;opacity:1!important}
  .ls-info-wrap{min-height:0;padding:0}
  .ls-info{position:static;opacity:1;transform:none;margin-bottom:22px;left:auto}
  .ls-count{display:none}
  .ls-track{flex-wrap:wrap;width:auto;transform:none!important;padding-top:90px}
  .ls-showcase-head{top:20px}
  .ls-giant,.ls-giant span{transform:none!important;opacity:1!important}
  .ls-panel{position:relative;clip-path:none!important;min-height:90vh}
  .ls-num{position:relative;left:auto;top:auto;margin:20px 6vw;transform:none!important;opacity:1!important}
  .ls-panel h2{position:relative;right:auto;top:auto;padding:40px 6vw 0}
}
`

/* ------------------------------------------------------------------ 1. WHAT I MAKE (pinned text) */
const WHAT = [
  { t: "Coding", p: "Fast, clean websites coded from scratch with Next.js, React and Tailwind. No templates, no bloat.", tags: ["Next.js", "React", "Tailwind"] },
  { t: "Web Design", p: "Clean, modern and animated websites and landing pages, like VEXORA and NOIRÉ, designed to feel good to use.", tags: ["UI Design", "Responsive", "Animations"] },
  { t: "Video Editing", p: "Short-form video edits and motion graphics made with CapCut and Alight Motion.", tags: ["CapCut", "Alight Motion", "Motion"] },
  { t: "Graphic Design", p: "Anime and aesthetic artwork, posters and graphics designed in Canva.", tags: ["Anime", "Aesthetic", "Canva"] },
]

const STEP = 40 // degrees between neighbours on the drum
const RADIUS = 250 // px

export function WhatSection() {
  const wrap = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLElement>(null)
  const drum = useRef<HTMLDivElement>(null)
  const items = useRef<(HTMLDivElement | null)[]>([])
  const [active, setActive] = useState(0)
  const cur = useRef(0)

  useScrub(wrap, (p) => {
    // The list is a drum that turns one notch per scroll step: it rests on each word for a moment, then rolls to the next.
    const raw = p * (WHAT.length - 1)
    const base = Math.min(WHAT.length - 2, Math.floor(raw))
    const f = raw - base
    const pos = base + ease((f - 0.22) / 0.56) // plateau at both ends of every step
    if (drum.current) drum.current.style.transform = `translateZ(-${RADIUS}px) rotateX(${(pos * STEP).toFixed(2)}deg)`
    items.current.forEach((el, i) => {
      if (!el) return
      const d = Math.abs(i - pos)
      el.style.opacity = String(Math.max(0, 1 - d * 0.72).toFixed(3))
    })
    const i = Math.round(pos)
    if (i !== cur.current) {
      cur.current = i
      setActive(i)
    }
    if (bar.current) bar.current.style.transform = `scaleX(${p})`
  })

  return (
    <section id="what" ref={wrap} className="ls-wrap" style={{ height: `${WHAT.length * 85 + 100}vh` }} aria-label="What I make">
      <style>{CSS}</style>
      <div className="ls-stick">
        <div className="ls-what">
          <h2 className="ls-display ls-what-title">
            What
            <br />I
            <br />make
          </h2>
          <div className="ls-what-right">
            <div className="ls-drum-wrap" aria-hidden="true">
              <div ref={drum} className="ls-drum" style={{ transform: `translateZ(-${RADIUS}px) rotateX(0deg)` }}>
                {WHAT.map((w, i) => (
                  <div
                    key={w.t}
                    ref={(el) => {
                      items.current[i] = el
                    }}
                    className="ls-drum-item"
                    data-on={i === active ? "1" : "0"}
                    style={{ transform: `rotateX(${-i * STEP}deg) translateZ(${RADIUS}px)`, opacity: i === 0 ? 1 : Math.max(0, 1 - i * 0.72) }}
                  >
                    <span className="ls-drum-num">0{i + 1}</span>
                    <h3 className="ls-display">{w.t}</h3>
                  </div>
                ))}
              </div>
            </div>
            <div className="ls-info-wrap">
              {WHAT.map((w, i) => (
                <div key={w.t} className="ls-info" data-on={i === active ? "1" : "0"}>
                  <p>{w.p}</p>
                  <div className="ls-tags">
                    {w.tags.map((t) => (
                      <span key={t} className="ls-tag">{t}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="ls-count" aria-hidden="true">
          <span>0{active + 1}</span>
          <i><b ref={bar as React.RefObject<HTMLElement>} /></i>
          <span>0{WHAT.length}</span>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 2. SELECTED WORK (horizontal) */
const WORKS = [
  { title: "VEXORA", kind: "Gaming news site", href: "https://vexora.subit.site/", img: "/vexora-site.webp", tag: "Featured" },
  { title: "NOIRÉ", kind: "Restaurant website", href: "https://noire.subit.site/", img: "/noire-preview.webp" },
  { title: "subit.site", kind: "Personal portfolio", href: "https://github.com/subitcyber-hash/subit", img: "/hero-bg-1920.webp" },
]

export function ShowcaseSection() {
  const wrap = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const dist = useRef(0)

  useScrub(
    wrap,
    (p) => {
      if (track.current) track.current.style.transform = `translate3d(${-p * dist.current}px,0,0)`
    },
    {
      measure: (el) => {
        const t = track.current
        if (!t) return
        dist.current = Math.max(0, t.scrollWidth - window.innerWidth)
        el.style.height = `${window.innerHeight + dist.current}px`
      },
    },
  )

  return (
    <section id="projects" ref={wrap} className="ls-wrap" style={{ height: "260vh" }} aria-label="Selected work">
      <div className="ls-stick">
        <div className="ls-showcase-head">
          <span className="ls-eyebrow">Selected work</span>
        </div>
        <div ref={track} className="ls-track">
          {WORKS.map((w) => (
            <a key={w.title} href={w.href} target="_blank" rel="noopener noreferrer" className="ls-card">
              <div className="ls-card-img">
                <i style={{ backgroundImage: `url(${w.img})` }} />
                {w.tag && <em>{w.tag}</em>}
              </div>
              <div className="ls-card-cap">
                <b>{w.title}</b>
                <span>{w.kind}</span>
              </div>
            </a>
          ))}
          <div className="ls-more">
            <span className="ls-eyebrow">Want to see more?</span>
            <h3 className="ls-display" style={{ marginTop: 14 }}>
              The full
              <br />
              portfolio
            </h3>
            <Link href="/portfolio" className="ls-pill">
              Open portfolio <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 3. ENTER SUBIT (giant scaling text) */
export function EnterSection() {
  const wrap = useRef<HTMLDivElement>(null)
  const g = useRef<HTMLDivElement>(null)
  const a = useRef<HTMLSpanElement>(null)
  const b = useRef<HTMLSpanElement>(null)
  const t = useRef<HTMLElement>(null)
  const zoom = useRef(36) // final magnification: the stem of the "T" ends up bigger than the screen

  useScrub(
    wrap,
    (p) => {
      // phase 1 (0 → .4): the two words slide in and meet.
      // phase 2 (.4 → 1): the camera dives INTO the "T". The T turns light as it grows, until its stem fills the whole
      // screen — and that light fill IS the next section's panel (no separate panel appears).
      const e = ease(p / 0.4)
      const z = clamp01((p - 0.4) / 0.6)
      const zi = z * z * (0.3 + 0.7 * z) // ease-in: slow start, then rushing in
      if (a.current) a.current.style.transform = `translate3d(${(1 - e) * -38}vw,0,0) scale(${0.7 + e * 0.3})`
      if (b.current) b.current.style.transform = `translate3d(${(1 - e) * 38}vw,0,0) scale(${0.7 + e * 0.3})`
      if (g.current) g.current.style.transform = `scale(${Math.exp(Math.log(zoom.current) * zi).toFixed(3)})`
      if (t.current) {
        const k = ease((z - 0.15) / 0.6)
        t.current.style.color = `rgba(236,236,236,${(0.42 + 0.58 * k).toFixed(3)})`
      }
      // once the T has gone light, the navbar / music pill switch to their dark-on-light style (written on every step so
      // it also corrects the state after scrolling back up out of the light zone)
      document.documentElement.toggleAttribute("data-lp", z > 0.62)
    },
    {
      // origin of the dive = inside the T's stem (measured once; offsets ignore transforms)
      measure: () => {
        const gg = g.current, bb = b.current, tt = t.current
        if (!gg || !bb || !tt) return
        const ox = bb.offsetLeft + tt.offsetLeft + tt.offsetWidth / 2
        const oy = bb.offsetTop + tt.offsetTop + tt.offsetHeight * 0.6
        gg.style.transformOrigin = `${ox}px ${oy}px`
        // conservative stem width ≈ 26% of the letter's width → scale until that covers the viewport, plus margin
        zoom.current = Math.max(12, (window.innerWidth * 1.7) / Math.max(8, tt.offsetWidth * 0.26))
      },
    },
  )

  return (
    <section ref={wrap} className="ls-wrap" style={{ height: "330vh" }} aria-hidden="true">
      <div className="ls-stick">
        <div ref={g} className="ls-giant ls-display">
          <span ref={a} style={{ transform: "translate3d(-38vw,0,0) scale(.7)" }}>Enter</span>
          <span ref={b} style={{ transform: "translate3d(38vw,0,0) scale(.7)", position: "relative" }}>
            Subi<i ref={t} style={{ fontStyle: "normal" }}>t</i>
          </span>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ 4. LIGHT PANEL expands, cards stack */
const CARDS = [
  { n: "01", t: "One fast site, built from scratch" },
  { n: "02", t: "Motion that moves people" },
  { n: "03", t: "Design with taste" },
]

export function LightPanelSection() {
  const wrap = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])

  useScrub(wrap, (p) => {
    // while the light panel fills the screen, tell the navbar / music pill to switch to a dark-on-light style
    // (the panel is already full-screen when this section starts — the T of ENTER SUBIT filled it; the navbar's dark-on-light
    //  style stays on through the whole light zone below, see LightZone)
    if (head.current) {
      const h = ease((p - 0.05) / 0.2)
      head.current.style.opacity = String(h)
      head.current.style.transform = `translate3d(0,${(1 - h) * 40}px,0)`
    }
    cards.current.forEach((c, i) => {
      if (!c) return
      const s = 0.22 + i * 0.2
      const k = ease((p - s) / 0.2)
      c.style.opacity = String(Math.min(1, k * 4)) // fully opaque almost at once, so stacked cards never show through each other
      const narrow = window.innerWidth <= 760
      c.style.transform = `translate3d(${i * (narrow ? 3 : 4.5)}vw,${(1 - k) * 90 + i * (narrow ? 8 : 2.5)}vh,0)`
    })
  })

  return (
    <section ref={wrap} className="ls-wrap" style={{ height: "380vh" }} aria-label="Why work with me">
      <div className="ls-stick ls-panel-stick">
        <div className="ls-panel">
          <div className="ls-panel-inner">
            <span className="ls-big ls-display" aria-hidden="true">Subit</span>
            <h2 ref={head} className="ls-display" style={{ opacity: 0 }}>
              Let&apos;s build
              <span>something loud</span>
            </h2>
            <p className="ls-panel-note">Coding, web design, video editing and graphic design, all in one place. Tell me what you have in mind.</p>
            {CARDS.map((c, i) => (
              <div key={c.n} ref={(el) => { cards.current[i] = el }} className="ls-num" style={{ opacity: 0, zIndex: i + 1 }}>
                <strong>{c.n}</strong>
                <p>{c.t}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

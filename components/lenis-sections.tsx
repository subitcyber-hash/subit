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
.ls-what-list{position:relative;height:340px}
.ls-what-item{position:absolute;inset:0;opacity:0;transform:translateY(24px);transition:opacity .5s ease,transform .5s ease;pointer-events:none}
.ls-what-item[data-on="1"]{opacity:1;transform:none;pointer-events:auto}
.ls-what-item h3{font-size:clamp(22px,2.6vw,38px);color:var(--site-accent);margin:0 0 14px;line-height:1.05}
.ls-what-item p{font-size:clamp(15px,1.25vw,19px);line-height:1.6;color:var(--muted-foreground);max-width:480px;margin:0 0 18px}
.ls-tags{display:flex;flex-wrap:wrap;gap:8px}
.ls-tag{border:1px solid color-mix(in srgb,var(--foreground) 22%,transparent);border-radius:99px;padding:5px 13px;font-size:12px;color:var(--foreground)}
.ls-count{position:absolute;left:6vw;bottom:7vh;display:flex;align-items:center;gap:14px;font-family:var(--font-mono),monospace;font-size:13px;color:var(--muted-foreground)}
.ls-count i{display:block;width:120px;height:2px;background:color-mix(in srgb,var(--foreground) 15%,transparent);position:relative;overflow:hidden}
.ls-count i b{position:absolute;inset:0;background:var(--site-accent);transform-origin:left;transform:scaleX(0)}
@media (max-width:760px){.ls-what{grid-template-columns:1fr;align-content:center;gap:20px;padding:0 24px}.ls-what-title{font-size:22vw}.ls-what-list{height:300px}.ls-count{left:24px}}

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
.ls-giant{display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%}
.ls-giant span{display:block;line-height:.95;font-size:clamp(90px,24vw,420px);color:color-mix(in srgb,var(--foreground) 42%,transparent);will-change:transform,opacity;white-space:nowrap}

/* ---- 4. expanding light panel ---- */
.ls-panel-stick{background:transparent}
.ls-panel{position:absolute;inset:0;background:#ececec;color:#0b0b0b;will-change:clip-path;clip-path:inset(0 40% 0 40%)}
.ls-panel-inner{position:absolute;inset:0;padding:0 6vw}
.ls-panel h2{position:absolute;right:6vw;top:15vh;text-align:right;font-size:clamp(30px,5.2vw,86px);color:#0b0b0b;margin:0;will-change:transform,opacity}
.ls-panel h2 span{display:block;color:#8a8a8a}
.ls-panel-note{position:absolute;right:6vw;top:calc(15vh + clamp(60px,10vw,170px));max-width:340px;text-align:right;margin:0;font-size:clamp(14px,1.2vw,17px);line-height:1.5;color:#444}
.ls-big{position:absolute;left:50%;bottom:-6vw;transform:translateX(-50%);font-size:clamp(160px,32vw,560px);color:rgba(0,0,0,.05);white-space:nowrap;pointer-events:none;line-height:.8}
.ls-num{position:absolute;left:6vw;top:calc(50% - 26vh);width:min(34vw,420px);height:min(52vh,440px);border:1px solid #0b0b0b;background:#ececec;padding:22px;display:flex;flex-direction:column;justify-content:space-between;will-change:transform,opacity}
.ls-num strong{font-family:var(--font-anton),Impact,sans-serif;font-weight:400;font-size:clamp(54px,7vw,110px);line-height:.9;color:color-mix(in srgb,var(--site-accent) 55%,#0b0b0b)}
.ls-num p{margin:0;font-size:clamp(15px,1.5vw,22px);font-weight:800;text-transform:uppercase;line-height:1.15;color:#0b0b0b}
@media (max-width:760px){.ls-num{left:24px;width:76vw;height:36vh;top:calc(50% - 4vh)}.ls-panel-note{display:none}.ls-panel h2{right:24px;top:12vh}}

@media (prefers-reduced-motion:reduce){
  .ls-wrap{height:auto!important}
  .ls-stick{position:relative;height:auto;min-height:60vh;overflow:visible;padding:60px 0}
  .ls-what{height:auto}
  .ls-what-list{height:auto}
  .ls-what-item{position:static;opacity:1;transform:none;margin-bottom:28px}
  .ls-count{display:none}
  .ls-track{flex-wrap:wrap;width:auto;transform:none!important;padding-top:90px}
  .ls-showcase-head{top:20px}
  .ls-giant span{transform:none!important;opacity:1!important}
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

export function WhatSection() {
  const wrap = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLElement>(null)
  const [active, setActive] = useState(0)
  const cur = useRef(0)

  useScrub(wrap, (p) => {
    const i = Math.min(WHAT.length - 1, Math.floor(p * WHAT.length))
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
          <div className="ls-what-list">
            {WHAT.map((w, i) => (
              <div key={w.t} className="ls-what-item" data-on={i === active ? "1" : "0"} aria-hidden={i !== active}>
                <span className="ls-eyebrow">0{i + 1} / 0{WHAT.length}</span>
                <h3 className="ls-wide" style={{ marginTop: 12 }}>{w.t}</h3>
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
  const a = useRef<HTMLSpanElement>(null)
  const b = useRef<HTMLSpanElement>(null)

  useScrub(wrap, (p) => {
    const e = ease(p / 0.75)
    const out = clamp01((p - 0.75) / 0.25)
    const op = String(1 - out)
    if (a.current) {
      a.current.style.transform = `translate3d(${(1 - e) * -38}vw,0,0) scale(${0.7 + e * 0.3 + out * 0.08})`
      a.current.style.opacity = op
    }
    if (b.current) {
      b.current.style.transform = `translate3d(${(1 - e) * 38}vw,0,0) scale(${0.7 + e * 0.3 + out * 0.08})`
      b.current.style.opacity = op
    }
  })

  return (
    <section ref={wrap} className="ls-wrap" style={{ height: "230vh" }} aria-hidden="true">
      <div className="ls-stick">
        <div className="ls-giant ls-display">
          <span ref={a} style={{ transform: "translate3d(-38vw,0,0) scale(.7)" }}>Enter</span>
          <span ref={b} style={{ transform: "translate3d(38vw,0,0) scale(.7)" }}>Subit</span>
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
  const panel = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const cards = useRef<(HTMLDivElement | null)[]>([])

  useScrub(wrap, (p) => {
    // while the light panel fills the screen, tell the navbar / music pill to switch to a dark-on-light style
    document.documentElement.toggleAttribute("data-lp", p > 0.12 && p < 0.985)
    const e = ease(p / 0.3)
    const side = (1 - e) * 40
    if (panel.current) panel.current.style.clipPath = `inset(0 ${side}% 0 ${side}%)`
    if (head.current) {
      const h = ease((p - 0.25) / 0.2)
      head.current.style.opacity = String(h)
      head.current.style.transform = `translate3d(0,${(1 - h) * 40}px,0)`
    }
    cards.current.forEach((c, i) => {
      if (!c) return
      const s = 0.4 + i * 0.17
      const k = ease((p - s) / 0.2)
      c.style.opacity = String(k)
      c.style.transform = `translate3d(${i * 4.5}vw,${(1 - k) * 90 + i * 2.5}vh,0)`
    })
  })

  return (
    <section ref={wrap} className="ls-wrap" style={{ height: "420vh" }} aria-label="Why work with me">
      <div className="ls-stick ls-panel-stick">
        <div ref={panel} className="ls-panel">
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

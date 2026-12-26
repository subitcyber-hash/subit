"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { motion } from "framer-motion"
import { Instagram, ArrowUpRight, ArrowDown } from "lucide-react"
import { OilButton } from "@/components/oil-button"
import { LiveStrip } from "@/components/live-strip"
import { ageYears } from "@/lib/age"

const IG_URL = "https://instagram.com/subynxz" // main account
const SKILLS = ["Coding", "Web Design", "Video Editing", "Graphic Design"]
const CHIPS = [
  { t: "Next.js", cls: "hr-chip-a" },
  { t: "Motion", cls: "hr-chip-b" },
  { t: "Design", cls: "hr-chip-c" },
]

// Portfolio-style hero: asymmetric editorial layout — big blackletter name + skills list + short intro + CTAs on the left,
// framed portrait with floating tags and a rotating "available" badge on the right, live strip + scroll cue along the bottom.
const CSS = `
.hr{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-height:100vh;min-height:100svh;padding:clamp(92px,12.5vh,124px) 6vw 28px;overflow:clip}
.hr-top{display:flex;align-items:center;justify-content:space-between;gap:16px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted-foreground)}
.hr-status{display:inline-flex;align-items:center;gap:10px;border:1px solid color-mix(in srgb,var(--foreground) 22%,transparent);border-radius:99px;padding:8px 16px;background:color-mix(in srgb,var(--foreground) 5%,transparent);color:var(--foreground)}
.hr-dot{width:8px;height:8px;border-radius:50%;background:#34d399;box-shadow:0 0 0 0 rgba(52,211,153,.6);animation:hr-ping 2s ease-out infinite}
@keyframes hr-ping{70%{box-shadow:0 0 0 10px rgba(52,211,153,0)}100%{box-shadow:0 0 0 0 rgba(52,211,153,0)}}
.hr-main{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);align-items:center;gap:clamp(24px,4vw,72px);padding:clamp(6px,1.6vh,22px) 0}
.hr-eyebrow{font-family:var(--font-mono),monospace;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:var(--site-accent);margin:0 0 6px}
.hr-name{margin:0;line-height:.86;font-size:clamp(100px,14.5vw,250px);color:var(--foreground);margin-left:-.03em;text-shadow:0 0 70px color-mix(in srgb,var(--site-accent) 22%,transparent)}
.hr-skills{display:flex;flex-wrap:wrap;gap:6px 14px;margin:clamp(14px,3vh,28px) 0 0;padding:0;list-style:none;font-family:var(--font-anton),Impact,sans-serif;text-transform:uppercase;font-size:clamp(22px,2.9vw,46px);line-height:1.05}
.hr-skills li{display:flex;align-items:center;gap:14px;color:var(--foreground)}
.hr-skills li+li::before{content:"/";color:var(--site-accent);font-size:.8em}
.hr-skills a{color:inherit;text-decoration:none;transition:color .3s}
.hr-skills a:hover{color:var(--site-accent)}
.hr-intro{max-width:46ch;margin:clamp(14px,3vh,26px) 0 0;font-size:clamp(15px,1.25vw,19px);line-height:1.65;color:color-mix(in srgb,var(--foreground) 78%,transparent)}
.hr-cta{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:clamp(18px,3.4vh,32px)}
.hr-btn{display:inline-flex;align-items:center;gap:8px;border-radius:99px;padding:14px 24px;font-weight:600;font-size:15px;text-decoration:none;transition:transform .3s cubic-bezier(.2,.8,.2,1),background .3s,color .3s,border-color .3s}
.hr-btn-main{background:var(--foreground);color:var(--background)}
.hr-btn-main:hover{transform:translateY(-3px);background:var(--site-accent);color:#0b0b0b}
.hr-btn-ghost{border:1px solid color-mix(in srgb,var(--foreground) 35%,transparent);color:var(--foreground)}
.hr-btn-ghost:hover{transform:translateY(-3px);border-color:var(--site-accent);color:var(--site-accent)}
.hr-btn svg{transition:transform .3s}
.hr-btn:hover svg{transform:translate(3px,-3px)}

.hr-art{position:relative;justify-self:center;width:min(100%,400px)}
.hr-frame{position:relative;aspect-ratio:4/5;border-radius:28px;overflow:hidden;border:1px solid color-mix(in srgb,var(--foreground) 24%,transparent);background:#0b0b0b;transform:rotate(2.2deg);box-shadow:0 40px 80px -30px rgba(0,0,0,.7),0 0 0 8px color-mix(in srgb,var(--foreground) 4%,transparent);transition:transform .6s cubic-bezier(.2,.8,.2,1)}
.hr-art:hover .hr-frame{transform:rotate(0deg) scale(1.015)}
.hr-frame::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 55%,rgba(0,0,0,.55));pointer-events:none}
.hr-cap{position:absolute;left:18px;right:18px;bottom:16px;z-index:2;display:flex;justify-content:space-between;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,255,255,.85)}
.hr-chip{position:absolute;z-index:3;border:1px solid color-mix(in srgb,var(--foreground) 30%,transparent);background:rgba(10,10,12,.72);backdrop-filter:blur(8px);color:#fff;border-radius:99px;padding:8px 16px;font-size:13px;font-weight:600;white-space:nowrap;animation:hr-float 6s ease-in-out infinite}
.hr-chip-a{left:-9%;top:22%}
.hr-chip-b{right:-7%;top:46%;animation-delay:-2s}
.hr-chip-c{left:-4%;bottom:14%;animation-delay:-4s}
@keyframes hr-float{50%{transform:translateY(-10px)}}
.hr-badge{position:absolute;z-index:4;right:-4%;top:-7%;width:clamp(96px,9vw,132px);aspect-ratio:1;display:grid;place-items:center;border-radius:50%;background:var(--site-accent);color:#0b0b0b}
.hr-badge svg.ring{position:absolute;inset:0;width:100%;height:100%;animation:hr-spin 16s linear infinite}
.hr-badge text{font-size:9.5px;font-weight:700;fill:#0b0b0b;text-transform:uppercase}
@keyframes hr-spin{to{transform:rotate(360deg)}}

.hr-bottom{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px}
.hr-bottom>:first-child{justify-self:start}
.hr-scroll{display:inline-flex;align-items:center;gap:10px;font-size:12px;letter-spacing:.22em;text-transform:uppercase;color:var(--muted-foreground);text-decoration:none;transition:color .3s}
.hr-scroll:hover{color:var(--foreground)}
.hr-scroll svg{animation:hr-bob 2s ease-in-out infinite}
@keyframes hr-bob{50%{transform:translateY(5px)}}

@media (max-width:900px){
  .hr{padding-top:104px}
  .hr-main{grid-template-columns:1fr;gap:34px}
  .hr-art{order:-1;width:min(64%,300px);justify-self:start;margin-left:4px}
  .hr-chip-a{display:none}.hr-chip-b{display:none}.hr-chip-c{left:-14%;bottom:10%}
  .hr-badge{right:-20%;top:-8%}
  .hr-top .hr-loc{display:none}
  .hr-bottom{display:flex;flex-direction:column;align-items:flex-start}
  .hr-scroll{display:none}
}
@media (prefers-reduced-motion:reduce){.hr-chip,.hr-badge svg.ring,.hr-scroll svg,.hr-dot{animation:none}.hr-frame{transform:none}}
`

const up = (delay: number) => ({
  initial: { opacity: 0, y: 30 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
})

export function Hero() {
  // The cinematic loader announces when its reveal opens; the entrance animations play from there (once).
  const [ready, setReady] = useState(false)

  useEffect(() => {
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
    <section id="home" className="hr">
      <style>{CSS}</style>
      {/* No-JS: never leave the hero hidden */}
      <noscript>
        <style>{`.hero-pre{visibility:visible!important}`}</style>
      </noscript>
      {/* Hidden (but in the HTML, for SEO) while the loader is up; the key change then mounts it fresh so its
          entrance animations play ONCE, exactly when the loader opens. */}
      <div
        key={ready ? "in" : "pre"}
        className={`${ready ? "" : "hero-pre "}contents`}
        style={{ visibility: ready ? "visible" : "hidden" }}
      >
        <motion.div className="hr-top" {...up(0.05)}>
          <span className="hr-status">
            <i className="hr-dot" />
            Available for work
          </span>
          <span className="hr-loc">Portfolio · Barishal, BD · 2026</span>
        </motion.div>

        <div className="hr-main">
          <div>
            <motion.p className="hr-eyebrow" {...up(0.15)}>
              Creative developer &amp; designer
            </motion.p>
            <motion.h1 className="font-wordmark hr-name" {...up(0.25)}>
              <span className="ink"><span className="ink-t">SUBIT</span></span>
            </motion.h1>
            <motion.ul className="hr-skills" {...up(0.4)}>
              {SKILLS.map((s) => (
                <li key={s}>
                  <a href="#what">{s}</a>
                </li>
              ))}
            </motion.ul>
            <motion.p className="hr-intro" {...up(0.5)}>
              I&apos;m a {ageYears()}-year-old creator from Barishal. I build fast, clean websites, edit videos and design visuals, with
              a lot of care for the small details.
            </motion.p>
            <motion.div className="hr-cta" {...up(0.6)}>
              <a href="#projects" className="hr-btn hr-btn-main">
                View my work <ArrowUpRight size={17} />
              </a>
              <a href="#contact" className="hr-btn hr-btn-ghost">
                Contact me
              </a>
              <OilButton href={IG_URL}>
                <Instagram size={18} className="relative z-10" />
                <span className="relative z-10">Instagram</span>
              </OilButton>
            </motion.div>
          </div>

          <motion.div className="hr-art" {...up(0.35)}>
            <div className="hr-frame">
              <Image
                src="/profile.jpg"
                alt="Portrait of Subit"
                fill
                priority
                sizes="(max-width: 900px) 64vw, 460px"
                className="object-cover"
                draggable={false}
              />
              <div className="hr-cap">
                <span>Subit</span>
                <span>Barishal</span>
              </div>
            </div>
            {CHIPS.map((c) => (
              <span key={c.t} className={`hr-chip ${c.cls}`}>
                {c.t}
              </span>
            ))}
            <div className="hr-badge" aria-hidden="true">
              <svg className="ring" viewBox="0 0 100 100">
                <defs>
                  <path id="hr-circ" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
                </defs>
                <text>
                  <textPath href="#hr-circ" textLength="228" lengthAdjust="spacing">Available for work • Open to projects •</textPath>
                </text>
              </svg>
              <ArrowUpRight size={30} strokeWidth={2.4} />
            </div>
          </motion.div>
        </div>

        <motion.div className="hr-bottom" {...up(0.8)}>
          <LiveStrip />
          <a href="#what" className="hr-scroll">
            Scroll <ArrowDown size={16} />
          </a>
          <span aria-hidden="true" />
        </motion.div>
      </div>
    </section>
  )
}

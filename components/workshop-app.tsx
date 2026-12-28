"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { ArrowUpRight, X, Gamepad2, Palette, Trophy, Shield, Video, Smartphone, Layout, Code2, Layers } from "lucide-react"
import { WorkshopScene } from "@/components/workshop-scene"
import { MoodToggle } from "@/components/mood-toggle"
import { Socials } from "@/components/socials"
import { Terminal } from "@/components/terminal"
import { Contact } from "@/components/contact"
import { ageYears } from "@/lib/age"

// The whole site is one workshop. `focus` is which part of the room the camera is at ("home" = the wide view);
// every former section is now a panel that opens beside its station.
type Focus = "home" | "favorites" | "coding" | "webdesign" | "video" | "graphic" | "about" | "work" | "socials" | "terminal" | "contact"
const SKILLS: Focus[] = ["coding", "webdesign", "video", "graphic"]
const isFocus = (k: string): k is Focus =>
  ["home", "favorites", "coding", "webdesign", "video", "graphic", "about", "work", "socials", "terminal", "contact"].includes(k)
// old section anchors still work as deep links
const LEGACY: Record<string, Focus> = { what: "coding", projects: "work", home: "home" }

const WHAT = [
  { k: "coding" as const, t: "Coding", p: "Fast, clean websites coded from scratch with Next.js, React and Tailwind. No templates, no bloat.", tags: ["Next.js", "React", "Tailwind"] },
  { k: "webdesign" as const, t: "Web Design", p: "Clean, modern and animated websites and landing pages, like VEXORA and NOIRÉ, designed to feel good to use.", tags: ["UI Design", "Responsive", "Animations"] },
  { k: "video" as const, t: "Video Editing", p: "Short-form video edits and motion graphics made with CapCut and Alight Motion.", tags: ["CapCut", "Alight Motion", "Motion"] },
  { k: "graphic" as const, t: "Graphic Design", p: "Anime and aesthetic artwork, posters and graphics designed in Canva.", tags: ["Anime", "Aesthetic", "Canva"] },
]

const WORKS = [
  { title: "VEXORA", kind: "Gaming news site", href: "https://vexora.subit.site/", img: "/vexora-site.webp", tag: "Featured" },
  { title: "NOIRÉ", kind: "Restaurant website", href: "https://noire.subit.site/", img: "/noire-preview.webp" },
  { title: "subit.site", kind: "Personal portfolio", href: "https://github.com/subitcyber-hash/subit", img: "/hero-bg-1920.webp" },
]

const STATEMENT =
  "Hey, I'm Subit. I'm just a guy trying to figure life out, build cool things, and become someone I'm proud of. Into technology, web design, and exploring what the internet has to offer."
const stats = [
  { label: "Born", value: "2008" },
  { label: "Birthday", value: "May 27" },
  { label: "Class", value: "HSC" },
]
const tools = [
  { icon: Video, label: "CapCut" },
  { icon: Smartphone, label: "Alight Motion" },
  { icon: Layout, label: "Canva" },
  { icon: Code2, label: "VS Code" },
  { icon: Layers, label: "Next.js" },
]
const favourites = [
  { icon: Gamepad2, label: "Favorite games", value: "COD · Minecraft · Elden Ring" },
  { icon: Palette, label: "Favorite colors", value: "Black · White · Blue" },
  { icon: Trophy, label: "Football team", value: "Argentina" },
  { icon: Shield, label: "Football club", value: "Barcelona" },
]

const NAV: { k: Focus; label: string }[] = [
  { k: "home", label: "Home" },
  { k: "coding", label: "Make" },
  { k: "about", label: "About" },
  { k: "work", label: "Work" },
  { k: "socials", label: "Socials" },
  { k: "terminal", label: "Terminal" },
  { k: "contact", label: "Contact" },
]

const CSS = `
html.ws-lock, html.ws-lock body { overflow: hidden; height: 100%; overscroll-behavior: none; }
.ws-root { position: fixed; inset: 0; z-index: 2; pointer-events: none; font-family: var(--font-sans, system-ui); color: #fff; }
.ws-root [data-ws-ui] { pointer-events: auto; }
.ws-display { font-family: var(--font-anton), Impact, "Arial Narrow", sans-serif; text-transform: uppercase; font-weight: 400; line-height: .92; letter-spacing: .005em; }
.ws-eyebrow { font-size: 11px; letter-spacing: .22em; text-transform: uppercase; opacity: .6; }

/* top bar */
.ws-top { position: absolute; left: 0; right: 0; top: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px clamp(14px, 3vw, 36px); }
.ws-logo { font-size: 1.75rem; line-height: 1; color: #fff; background: none; border: 0; cursor: pointer; padding: 6px 10px; text-shadow: 0 2px 18px rgba(0,0,0,.6); }
.ws-nav { display: flex; gap: 2px; padding: 5px; border-radius: 999px; background: rgba(18,12,8,.62); border: 1px solid rgba(255,220,170,.16); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
.ws-nav button { border: 0; background: none; color: rgba(255,255,255,.72); font: 500 14px/1 var(--font-sans, system-ui); padding: 10px 16px; border-radius: 999px; cursor: pointer; transition: color .2s, background .2s; white-space: nowrap; }
.ws-nav button:hover { color: #fff; }
.ws-nav button[aria-current='true'] { color: #fff; background: color-mix(in srgb, var(--site-accent) 30%, rgba(255,255,255,.06)); }
.ws-right { display: flex; align-items: center; gap: 10px; min-width: 120px; justify-content: flex-end; }
@media (max-width: 899px) {
  .ws-top { justify-content: space-between; }
  .ws-nav { position: fixed; left: 10px; right: 10px; top: 64px; overflow-x: auto; scrollbar-width: none; justify-content: flex-start; z-index: 3; }
  .ws-nav::-webkit-scrollbar { display: none; }
  .ws-nav button { padding: 10px 14px; font-size: 13px; }
  .ws-right { min-width: 0; }
}

/* home overlay */
.ws-home { position: absolute; left: clamp(18px, 6vw, 90px); top: 50%; transform: translateY(-50%); max-width: min(620px, 88vw); }
.ws-chip { display: inline-flex; align-items: center; gap: 9px; border: 1px solid rgba(255,255,255,.22); background: rgba(10,7,4,.55); backdrop-filter: blur(10px); border-radius: 999px; padding: 8px 14px; font-size: 11px; letter-spacing: .18em; text-transform: uppercase; }
.ws-chip i { width: 7px; height: 7px; border-radius: 50%; background: #3ddc97; box-shadow: 0 0 10px #3ddc97; }
.ws-name { font-size: clamp(64px, min(11vw, 19vh), 168px); line-height: .9; margin: 10px 0 0 -4px; text-shadow: 0 6px 40px rgba(0,0,0,.55); }
.ws-sub { font-size: clamp(20px, 2.2vw, 32px); margin: 4px 0 10px; text-shadow: 0 2px 20px rgba(0,0,0,.6); }
.ws-sub span { color: var(--site-accent); }
.ws-lede { font-size: clamp(15px, 1.25vw, 18px); line-height: 1.6; max-width: 460px; color: rgba(255,255,255,.88); text-shadow: 0 2px 16px rgba(0,0,0,.7); margin: 0 0 18px; }
.ws-ctas { display: flex; flex-wrap: wrap; gap: 10px; }
.ws-btn { display: inline-flex; align-items: center; gap: 8px; border-radius: 999px; padding: 14px 22px; font: 600 14px/1 var(--font-sans, system-ui); cursor: pointer; text-decoration: none; border: 1px solid rgba(255,255,255,.28); color: #fff; background: rgba(10,7,4,.55); backdrop-filter: blur(10px); transition: transform .2s; }
.ws-btn:hover { transform: translateY(-2px); }
.ws-btn.solid { background: #f4efe6; color: #0b0b0b; border-color: #f4efe6; }
.ws-hint { position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); font-size: 11px; letter-spacing: .2em; text-transform: uppercase; color: rgba(255,255,255,.7); display: flex; align-items: center; gap: 10px; white-space: nowrap; text-shadow: 0 2px 12px rgba(0,0,0,.8); }
.ws-load { position: absolute; left: 50%; top: 72px; transform: translateX(-50%); font-size: 10.5px; letter-spacing: .18em; text-transform: uppercase; color: rgba(255,255,255,.8); display: flex; align-items: center; gap: 10px; padding: 7px 14px; border-radius: 99px; background: rgba(8,10,18,.55); backdrop-filter: blur(8px); pointer-events: none; z-index: 5; }
.ws-load b { display: block; width: 90px; height: 3px; border-radius: 2px; background: rgba(255,255,255,.18); overflow: hidden; }
.ws-load b::after { content: ''; display: block; height: 100%; width: var(--p, 0%); background: var(--site-accent); transition: width .25s; }
.ws-hint i { width: 9px; height: 9px; border-radius: 50%; border: 2px solid var(--site-accent); box-shadow: 0 0 12px var(--site-accent); animation: wsPulse 1.6s ease-in-out infinite; }
@keyframes wsPulse { 50% { transform: scale(1.5); opacity: .5; } }
.ws-foot { position: absolute; left: clamp(14px, 3vw, 36px); bottom: 22px; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; color: rgba(255,255,255,.5); }
@media (max-width: 899px) {
  .ws-home { top: 124px; transform: none; }
  .ws-name { font-size: clamp(74px, 24vw, 130px); }
  .ws-hint { bottom: 24px; }
  .ws-foot { display: none; }
}

/* detail panel */
.ws-panel { position: absolute; right: clamp(12px, 2vw, 28px); top: 84px; bottom: 104px; width: min(620px, 48vw); display: flex; flex-direction: column; border-radius: 20px; overflow: hidden; background: rgba(16,11,7,.8); border: 1px solid rgba(255,214,160,.2); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px); box-shadow: 0 30px 80px rgba(0,0,0,.5); color: #f6efe4; }
.ws-panel.paper { background: #ececec; color: #0b0b0b; border-color: rgba(0,0,0,.2); }
.ws-phead { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 20px 12px; border-bottom: 1px solid rgba(255,255,255,.1); }
.ws-panel.paper .ws-phead { border-color: rgba(0,0,0,.14); }
.ws-close { width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; border: 1px solid currentColor; background: none; color: inherit; cursor: pointer; opacity: .75; transition: opacity .2s, transform .2s; }
.ws-close:hover { opacity: 1; transform: rotate(90deg); }
.ws-pbody { flex: 1; overflow-y: auto; padding: 20px 22px 28px; overscroll-behavior: contain; }
.ws-pbody h2.ws-title { font-size: clamp(40px, 4.6vw, 64px); margin: 4px 0 16px; }
.ws-pbody p { font-size: 16px; line-height: 1.65; color: rgba(246,239,228,.86); margin: 0 0 14px; }
.ws-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 18px; }
.ws-tab { border: 1px solid rgba(255,255,255,.22); background: none; color: rgba(255,255,255,.8); border-radius: 999px; padding: 8px 14px; font: 500 13px/1 var(--font-sans, system-ui); cursor: pointer; transition: all .2s; }
.ws-tab[aria-selected='true'] { background: var(--site-accent); border-color: var(--site-accent); color: #0a0a0a; font-weight: 700; }
.ws-tags { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0; }
.ws-tag { display: inline-flex; align-items: center; gap: 7px; border: 1px solid rgba(255,255,255,.26); border-radius: 999px; padding: 7px 13px; font-size: 12px; background: rgba(255,255,255,.06); }
.ws-link { display: inline-flex; align-items: center; gap: 8px; margin-top: 8px; border: 0; cursor: pointer; background: var(--site-accent); color: #0a0a0a; font: 800 13px/1 var(--font-sans, system-ui); letter-spacing: .1em; text-transform: uppercase; padding: 14px 20px; border-radius: 12px; text-decoration: none; }
.ws-stats { display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid rgba(255,255,255,.16); border-radius: 12px; margin: 14px 0 20px; overflow: hidden; }
.ws-stats div { padding: 14px 10px; border-right: 1px solid rgba(255,255,255,.12); text-align: center; }
.ws-stats div:last-child { border-right: 0; }
.ws-stats b { display: block; font-family: var(--font-anton), Impact, sans-serif; font-weight: 400; font-size: 26px; }
.ws-fav { display: grid; grid-template-columns: 22px 1fr auto; gap: 12px; align-items: center; padding: 12px 0; border-top: 1px solid rgba(255,255,255,.12); font-size: 14px; }
.ws-fav em { font-style: normal; opacity: .6; }
.ws-sub2 { margin: 24px 0 8px; }
.ws-works { display: grid; gap: 14px; }
.ws-work { display: block; color: inherit; text-decoration: none; border: 1px solid rgba(255,255,255,.16); border-radius: 14px; overflow: hidden; background: rgba(255,255,255,.04); transition: transform .25s, border-color .25s; }
.ws-work:hover { transform: translateY(-3px); border-color: var(--site-accent); }
.ws-work img { display: block; width: 100%; height: 170px; object-fit: cover; object-position: top; }
.ws-work div { display: flex; justify-content: space-between; align-items: baseline; padding: 12px 16px; }
.ws-work b { font-size: 18px; }
.ws-work span { font-size: 13px; opacity: .65; }
.ws-work em { position: absolute; margin: 12px; font-style: normal; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; background: var(--site-accent); color: #0a0a0a; padding: 4px 10px; border-radius: 4px; }
.ws-work-wrap { position: relative; }

/* paper panels (socials / terminal / contact reuse the old light-zone styles) */
.ws-paper { background: transparent !important; }
.ws-paper section { padding-top: 6px !important; padding-bottom: 6px !important; }
html .ws-paper.lp-zone h2 { font-size: clamp(34px, 4vw, 52px) !important; }
.ws-paper .container, .ws-paper [class*='max-w-'] { max-width: 100% !important; }
.ws-paper #contact [class*='grid-cols-'] { grid-template-columns: minmax(0, 1fr) !important; }
.ws-paper #socials [class*='grid-cols-'] { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
.ws-paper #contact h2 { margin-bottom: 8px; }
.ws-paper #contact .glass, .ws-paper #contact .glass *, .ws-paper #contact .glass-light, .ws-paper #contact .glass-light * { color: #0b0b0b !important; }

@media (max-width: 899px) {
  .ws-panel { left: 10px; right: 10px; width: auto; top: auto; bottom: 88px; height: min(54vh, 520px); border-radius: 18px; }
}
@media (prefers-reduced-motion: reduce) { .ws-hint i { animation: none; } }
`

export function WorkshopApp() {
  const [focus, setFocus] = useState<Focus>("home")
  const [tour, setTour] = useState(0)
  const [mload, setMload] = useState(0)
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as { progress: number; done: boolean }
      setMload(d.done ? 1 : d.progress)
    }
    window.addEventListener("workshop:models", on)
    return () => window.removeEventListener("workshop:models", on)
  }, [])
  const fly = useCallback((u: number) => {
    window.dispatchEvent(new CustomEvent("workshop:goto", { detail: u }))
  }, [])

  const go = useCallback((k: string) => {
    const f = isFocus(k) ? k : LEGACY[k] ?? "home"
    setFocus(f)
    try {
      history.replaceState(null, "", f === "home" ? window.location.pathname : `#${f}`)
    } catch {}
  }, [])

  useEffect(() => {
    document.documentElement.classList.add("ws-lock")
    const h = window.location.hash.replace("#", "")
    if (h) setFocus(isFocus(h) ? h : LEGACY[h] ?? "home")
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") go("home")
    }
    window.addEventListener("keydown", onKey)
    return () => {
      document.documentElement.classList.remove("ws-lock")
      window.removeEventListener("keydown", onKey)
    }
  }, [go])

  // the navbar / music pill use a dark-on-light look when a paper panel is open
  const paper = focus === "socials" || focus === "terminal" || focus === "contact"

  const navActive = (k: Focus) => (k === "coding" ? SKILLS.includes(focus) : focus === k)

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <WorkshopScene focus={focus} onPick={go} onTour={setTour} />
      <div className="ws-root">
        <header className="ws-top">
          <button data-ws-ui className="ws-logo font-wordmark" onClick={() => { go("home"); fly(0) }} aria-label="Home">
            SUBIT
          </button>
          <nav data-ws-ui className="ws-nav" aria-label="Workshop">
            {NAV.map((n) => (
              <button key={n.k} onClick={() => (n.k === "home" ? (go("home"), fly(0)) : go(n.k))} aria-current={navActive(n.k) ? "true" : undefined}>
                {n.label}
              </button>
            ))}
          </nav>
          <div className="ws-right" data-ws-ui>
            <MoodToggle />
          </div>
        </header>

        <AnimatePresence mode="wait">
          {focus === "home" && tour < 0.45 && (
            <motion.div key="home" className="ws-home" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45 }}>
              <span className="ws-chip">
                <i /> Available for work
              </span>
              <h1 className="ws-name font-wordmark">SUBIT</h1>
              <p className="ws-sub ws-display">
                Welcome to my <span>workshop</span>
              </p>
              <p className="ws-lede">
                I&apos;m a {ageYears()}-year-old creator from Barishal. Everything I make lives in this room: click a station to see what I
                build there.
              </p>
              <div className="ws-ctas" data-ws-ui>
                <button className="ws-btn solid" onClick={() => window.dispatchEvent(new Event("workshop:enter"))}>
                  Enter the house <ArrowUpRight size={16} />
                </button>
                <button className="ws-btn" onClick={() => go("work")}>
                  See my work
                </button>
                <button className="ws-btn" onClick={() => go("contact")}>
                  Contact me
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {mload > 0 && mload < 1 && (
          <div className="ws-load" style={{ ["--p" as string]: Math.round(mload * 100) + "%" }}>
            Building the house <b />
          </div>
        )}
        {focus === "home" && (
          <div className="ws-hint">
            <i /> {tour < 0.45 ? "Scroll to walk in" : "Scroll to explore · click anything that glows"}
          </div>
        )}
        <div className="ws-foot" style={{ display: focus === "home" && tour < 0.45 ? "none" : undefined }}>© 2026 Subit · Barishal, BD · <a href="/models/CREDITS.md" target="_blank" rel="noopener" style={{ textDecoration: "underline", pointerEvents: "auto" }}>3D credits</a></div>

        <AnimatePresence mode="wait">
          {focus !== "home" && (
            <motion.aside
              key={SKILLS.includes(focus) ? "skills" : focus}
              data-ws-ui
              data-lenis-prevent
              className={`ws-panel${paper ? " paper" : ""}`}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
              aria-label={focus}
            >
              <div className="ws-phead">
                <span className="ws-eyebrow">
                  {SKILLS.includes(focus)
                    ? `What I make · ${SKILLS.indexOf(focus) + 1}/4`
                    : { about: "About me", work: "Selected work", favorites: "Living room · TV", socials: "Find me online", terminal: "Interactive terminal", contact: "Say hello" }[focus as "about"]}
                </span>
                <button className="ws-close" onClick={() => go("home")} aria-label="Close and go back to the room">
                  <X size={16} />
                </button>
              </div>
              <div className="ws-pbody" data-lenis-prevent>
                {SKILLS.includes(focus) && <SkillPanel focus={focus} go={go} />}
                {focus === "about" && <AboutPanel />}
                {focus === "favorites" && <FavoritesPanel />}
                {focus === "work" && <WorkPanel />}
                {focus === "socials" && (
                  <div className="lp-zone ws-paper">
                    <Socials />
                  </div>
                )}
                {focus === "terminal" && (
                  <div className="lp-zone ws-paper">
                    <Terminal />
                  </div>
                )}
                {focus === "contact" && (
                  <div className="lp-zone ws-paper">
                    <Contact />
                  </div>
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

function SkillPanel({ focus, go }: { focus: Focus; go: (k: string) => void }) {
  const w = WHAT.find((x) => x.k === focus) ?? WHAT[0]
  return (
    <>
      <div className="ws-tabs" role="tablist" aria-label="Stations">
        {WHAT.map((x) => (
          <button key={x.k} role="tab" aria-selected={x.k === focus} className="ws-tab" onClick={() => go(x.k)}>
            {x.t}
          </button>
        ))}
      </div>
      <h2 className="ws-title ws-display">{w.t}</h2>
      <p>{w.p}</p>
      <div className="ws-tags">
        {w.tags.map((t) => (
          <span key={t} className="ws-tag">
            {t}
          </span>
        ))}
      </div>
      <button className="ws-link" onClick={() => go("work")}>
        See it in my work <ArrowUpRight size={15} />
      </button>
    </>
  )
}

function AboutPanel() {
  return (
    <>
      <h2 className="ws-title ws-display">
        Hey, I&apos;m <span style={{ color: "var(--site-accent)" }}>Subit.</span>
      </h2>
      <p>{STATEMENT.replace("Hey, I'm Subit. ", "")}</p>
      <div className="ws-stats">
        <div>
          <b>{ageYears()}</b>
          <span className="ws-eyebrow">Years old</span>
        </div>
        {stats.map((s) => (
          <div key={s.label}>
            <b>{s.value}</b>
            <span className="ws-eyebrow">{s.label}</span>
          </div>
        ))}
      </div>
      <p>
        Outside of that, I&apos;m usually listening to music, watching anime, or spending hours exploring things that catch my interest. I like
        creating things that reflect my own taste, whether it&apos;s a website, a new idea, or something completely random that I decided to try.
      </p>
      <p>
        I don&apos;t have everything figured out yet, and honestly, I don&apos;t think I need to. I&apos;m just here to grow, create, make memories,
        and see where life takes me.
      </p>
      <p>
        <strong>Just me, my little world, and a lot left to figure out.</strong>
      </p>
      <p className="ws-eyebrow ws-sub2">Tools I use</p>
      <div className="ws-tags" style={{ marginTop: 0 }}>
        {tools.map((t) => (
          <span key={t.label} className="ws-tag">
            <t.icon size={14} />
            {t.label}
          </span>
        ))}
      </div>
      <p className="ws-eyebrow ws-sub2">Favourites</p>
      <div>
        {favourites.map((f) => (
          <div key={f.label} className="ws-fav">
            <f.icon size={18} />
            <em>{f.label}</em>
            <span>{f.value}</span>
          </div>
        ))}
      </div>
    </>
  )
}

function FavoritesPanel() {
  return (
    <>
      <h2 className="ws-title ws-display">My favourites</h2>
      <p>What&apos;s usually on the TV downstairs: the games I play and the teams I support.</p>
      <div>
        {favourites.map((f) => (
          <div key={f.label} className="ws-fav">
            <f.icon size={18} />
            <em>{f.label}</em>
            <span>{f.value}</span>
          </div>
        ))}
      </div>
      <button className="ws-link" onClick={() => window.dispatchEvent(new Event("workshop:enter"))}>
        Go upstairs to the workroom <ArrowUpRight size={15} />
      </button>
    </>
  )
}

function WorkPanel() {
  return (
    <>
      <h2 className="ws-title ws-display">Wall of work</h2>
      <p>Sites I&apos;ve designed and built from scratch. Click one to open it.</p>
      <div className="ws-works">
        {WORKS.map((w) => (
          <div key={w.title} className="ws-work-wrap">
            <a className="ws-work" href={w.href} target="_blank" rel="noopener noreferrer">
              {w.tag && <em>{w.tag}</em>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.img} alt={`${w.title} preview`} loading="lazy" />
              <div>
                <b>{w.title}</b>
                <span>{w.kind}</span>
              </div>
            </a>
          </div>
        ))}
      </div>
      <Link href="/portfolio" className="ws-link" style={{ marginTop: 18 }}>
        Open full portfolio <ArrowUpRight size={15} />
      </Link>
    </>
  )
}

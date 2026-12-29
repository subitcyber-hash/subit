"use client"

import { useEffect, useRef, useState } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { useGSAP } from "@gsap/react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"
import "@fontsource-variable/syne"
import "@fontsource-variable/instrument-sans"
import "./mp.css"
import { ageYears } from "@/lib/age"
import Aurora from "./reactbits/Aurora"
import { PathTrail } from "./path-trail"

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)
// phones: the address bar sliding away resizes the viewport; don't re-measure every ScrollTrigger when that happens
ScrollTrigger.config({ ignoreMobileResize: true })

const EMAIL = "subitfuego@subit.site"

type Project = {
  title: string
  kind: string
  description: string
  meta: string[]
  href: string
  cta: string
  url: string
  image?: string
  ar?: number
  alt?: string
}

const PROJECTS: Project[] = [
  {
    title: "VEXORA",
    kind: "Gaming news website",
    description: "News, guides, honest reviews, downloads and gear picks, all written from the player's side of the screen.",
    meta: ["Design", "Development", "Content site"],
    href: "https://vexora.subit.site/",
    cta: "Visit vexora.subit.site",
    url: "vexora.subit.site",
    image: "/vexora-site.webp",
    ar: (1600 / 767) * 1.12,
    alt: "Screenshot of the VEXORA gaming news website",
  },
  {
    title: "NOIRÉ",
    kind: "Restaurant website",
    description: "A contemporary restaurant site built around the food, the ingredients and the evening: dark, elegant and easy to book from a phone.",
    meta: ["Design", "Development", "Landing page"],
    href: "https://noire.subit.site/",
    cta: "Visit noire.subit.site",
    url: "noire.subit.site",
    image: "/noire-preview.webp",
    ar: (1600 / 1067) * 1.12,
    alt: "Screenshot of the NOIRÉ restaurant website",
  },
  {
    title: "subit.site",
    kind: "This portfolio",
    description: "Designed and coded from scratch. Smooth scrolling comes from Lenis, the motion from GSAP, and every page is deployed on Vercel.",
    meta: ["Next.js", "Tailwind", "GSAP", "Lenis"],
    href: "https://github.com/subitcyber-hash/subit",
    cta: "Read the code on GitHub",
    url: "subit.site",
  },
]

const SERVICES = [
  {
    title: "Web design",
    text: "Layouts, type and motion planned around what a visitor needs to do. Every page starts on a phone screen and scales up.",
    items: ["Interface design", "Landing pages", "Responsive layouts", "Motion and interaction"],
  },
  {
    title: "Web development",
    text: "Hand-coded sites in Next.js and React that load fast, work with a keyboard and are simple to update.",
    items: ["Next.js", "React", "Tailwind CSS", "GSAP and Framer Motion", "Three.js", "Deploys on Vercel"],
  },
]

const SOCIALS = [
  { label: "GitHub", href: "https://github.com/subitcyber-hash" },
  { label: "X", href: "https://x.com/Fuegoweb3" },
  { label: "Telegram", href: "https://t.me/SubitFuego" },
  { label: "Discord", href: "https://discord.gg/DvyaHtx7E" },
]

export function Home() {
  const root = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const [age, setAge] = useState(18)
  const [reduceMotion, setReduceMotion] = useState(false)
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState({ name: "", email: "", message: "" })
  const [status, setStatus] = useState<{ kind: "idle" | "sending" | "ok" | "err"; text: string }>({ kind: "idle", text: "" })

  useEffect(() => {
    setAge(ageYears())
    setReduceMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  }, [])

  // Lenis drives the scroll; ScrollTrigger reads from it (one rAF driver, as the Lenis docs recommend).
  useEffect(() => {
    const lenis = new Lenis({ autoRaf: true, lerp: 0.09 })
    lenisRef.current = lenis
    lenis.on("scroll", ScrollTrigger.update)
    return () => {
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  useGSAP(
    () => {
      const el = root.current
      if (!el) return
      const mm = gsap.matchMedia()

      // everything that should happen only for people who allow motion
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // the one page-load moment: headline lines rise out of their masks, then the rest settles in
        gsap.set(".mp-line > span", { yPercent: 108 })
        gsap.set(".mp-in", { y: 24, opacity: 0 })
        el.classList.remove("mp-pre")
        gsap
          .timeline({ defaults: { ease: "power4.out" }, delay: 0.1 })
          .to(".mp-line > span", { yPercent: 0, duration: 1.25, stagger: 0.12 })
          .to(".mp-in", { y: 0, opacity: 1, duration: 0.9, stagger: 0.09 }, "-=0.75")

        // reading progress + nav hides while scrolling down, returns on scroll up
        gsap.to(".mp-progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.2 } })
        const nav = el.querySelector(".mp-nav")
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => nav?.classList.toggle("is-hidden", self.direction === 1 && self.scroll() > 160),
        })
        ScrollTrigger.create({
          start: 40,
          end: "max",
          onToggle: (self) => nav?.classList.toggle("is-solid", self.isActive),
        })

        // work: each screenshot drifts inside its frame
        gsap.utils.toArray<HTMLElement>(".mp-panel").forEach((panel) => {
          const img = panel.querySelector(".mp-shot img")
          if (img) gsap.to(img, { yPercent: -10, ease: "none", scrollTrigger: { trigger: panel, start: "top bottom", end: "bottom top", scrub: true } })
        })

        // services: rules draw in once
        gsap.utils.toArray<HTMLElement>(".mp-row").forEach((row) => {
          gsap.fromTo(row, { "--draw": 0 }, { "--draw": 1, duration: 1.2, ease: "power3.out", scrollTrigger: { trigger: row, start: "top 88%", once: true } })
        })

        // section titles: words rise and sharpen as each title arrives
        gsap.utils.toArray<HTMLElement>(".mp-h2").forEach((h) => {
          SplitText.create(h, {
            type: "words",
            autoSplit: true,
            onSplit: (self) =>
              gsap.from(self.words, { yPercent: 60, opacity: 0, filter: "blur(8px)", duration: 1, ease: "power3.out", stagger: 0.07, scrollTrigger: { trigger: h, start: "top 86%", once: true } }),
          })
        })

        // about statement: words light up one by one as you read down
        const statement = el.querySelector<HTMLElement>(".mp-about-text")
        if (statement)
          SplitText.create(statement, {
            type: "words",
            autoSplit: true,
            onSplit: (self) =>
              gsap.fromTo(self.words, { opacity: 0.18 }, { opacity: 1, ease: "none", stagger: 0.12, scrollTrigger: { trigger: statement, start: "top 80%", end: "bottom 45%", scrub: true } }),
          })

        // ScrollTrigger scene work, all riding the same Lenis scroll:
        // the hero lifts away and softens as you leave it
        gsap.to(".mp-hero-in", { yPercent: -10, opacity: 0.25, ease: "none", scrollTrigger: { trigger: ".mp-hero", start: "top top", end: "bottom top", scrub: true } })
        // section titles drift a little slower than the page
        gsap.utils.toArray<HTMLElement>(".mp-h2").forEach((h) => {
          gsap.fromTo(h, { y: 36 }, { y: -36, ease: "none", scrollTrigger: { trigger: h, start: "top bottom", end: "bottom top", scrub: true } })
        })
        // the nav marks the section you are reading
        ;["work", "services", "about", "contact"].forEach((id) => {
          const link = el.querySelector(`.mp-links a[href="#${id}"]`)
          const sec = el.querySelector(`#${id}`)
          if (link && sec) ScrollTrigger.create({ trigger: sec, start: "top 55%", end: "bottom 55%", toggleClass: { targets: link, className: "is-current" } })
        })

        // about: portrait parallax
        gsap.fromTo(".mp-photo img", { yPercent: -5 }, { yPercent: 5, ease: "none", scrollTrigger: { trigger: ".mp-photo", start: "top bottom", end: "bottom top", scrub: true } })
      })

      // stacked panels: the one showpiece (desktop only, because on a phone they simply stack)
      mm.add("(min-width: 861px) and (prefers-reduced-motion: no-preference)", () => {
        const panels = gsap.utils.toArray<HTMLElement>(".mp-panel")
        panels.forEach((panel, i) => {
          const next = panels[i + 1]
          if (!next) return
          const tl = gsap.timeline({ scrollTrigger: { trigger: next, start: "top bottom", end: "top top", scrub: true } })
          tl.to(panel.querySelector(".mp-pin"), { scale: 0.92, ease: "none" }, 0).to(panel.querySelector(".mp-dim"), { opacity: 0.6, ease: "none" }, 0)
        })
      })

      // phones: every card is scrubbed by the scroll, so each swipe moves it. It tips up out of depth on the way in,
      // holds flat while you read, then leans back and dims as it leaves. Text and frame glide at different speeds.
      mm.add("(max-width: 860px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".mp-panel").forEach((panel) => {
          const pin = panel.querySelector(".mp-pin")
          const frame = panel.querySelector(".mp-frame")
          const copy = panel.querySelectorAll(".mp-pin h3, .mp-p-kind, .mp-p-desc, .mp-p-meta, .mp-p-link")
          gsap.set(panel, { transformPerspective: 900 })
          gsap
            .timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: panel, start: "top 98%", end: "bottom 2%", scrub: 0.6 } })
            .fromTo(pin, { rotateX: 16, scale: 0.9, y: 90, opacity: 0.15, transformOrigin: "50% 100%" }, { rotateX: 0, scale: 1, y: 0, opacity: 1, duration: 0.3 }, 0)
            .to(pin, { duration: 0.4 }, 0.3)
            .to(pin, { rotateX: -8, scale: 0.94, y: -30, opacity: 0.35, transformOrigin: "50% 0%", duration: 0.3 }, 0.7)
            .fromTo(copy, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.2, stagger: 0.04 }, 0.08)
            .fromTo(frame, { y: 90, rotate: 4 }, { y: -50, rotate: -2.5, duration: 1 }, 0)
        })
      })

      mm.add("(prefers-reduced-motion: reduce)", () => {
        el.classList.remove("mp-pre")
      })

      // fonts change the height of everything above the work stack
      document.fonts?.ready.then(() => ScrollTrigger.refresh())
      return () => mm.revert()
    },
    { scope: root }
  )

  const go = (e: React.MouseEvent, target: string) => {
    e.preventDefault()
    const node = document.querySelector(target)
    if (!node) return
    if (lenisRef.current) lenisRef.current.scrollTo(node as HTMLElement, { duration: 1.4 })
    else node.scrollIntoView({ behavior: "smooth" })
    history.replaceState(null, "", target)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setStatus({ kind: "err", text: `Couldn't copy. My email is ${EMAIL}.` })
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus({ kind: "sending", text: "Sending your message..." })
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          access_key: "d7ad451e-f691-492c-aad7-30ddd233ca4f",
          name: form.name,
          email: form.email,
          message: form.message,
          subject: `New message from ${form.name} (subit.site)`,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setForm({ name: "", email: "", message: "" })
        setStatus({ kind: "ok", text: "Message sent. I'll reply by email." })
      } else setStatus({ kind: "err", text: `The message didn't send. Try again, or email ${EMAIL}.` })
    } catch {
      setStatus({ kind: "err", text: `No connection. Check your network and try again, or email ${EMAIL}.` })
    }
  }

  return (
    <div ref={root} className="mp mp-pre">
      <noscript>
        <style>{`.mp-pre .mp-line > span, .mp-pre .mp-in { visibility: visible !important; }`}</style>
      </noscript>
      <style>{`html, body { background: #0A0E1A; }`}</style>
      <div className="mp-aurora" aria-hidden>
        <Aurora colorStops={["#18223A", "#6F86C9", "#202C4A"]} amplitude={0.9} blend={0.6} speed={0.5} height={0.5} glow={0.5} opacity={0.42} dpr={1} mouseInteraction={false} paused={reduceMotion} />
      </div>
      <PathTrail />
      <div className="mp-progress" aria-hidden />

      <header className="mp-nav">
        <div className="mp-nav-in">
          <a href="#top" className="mp-logo" onClick={(e) => go(e, "#top")} aria-label="Subit, back to top">
            Subit
          </a>
          <nav className="mp-links" aria-label="Main">
            <a href="#work" onClick={(e) => go(e, "#work")}>Work</a>
            <a href="#services" onClick={(e) => go(e, "#services")}>Services</a>
            <a href="#about" onClick={(e) => go(e, "#about")}>About</a>
            <a href="#contact" onClick={(e) => go(e, "#contact")}>Contact</a>
          </nav>
        </div>
      </header>

      <main id="top">
        <section className="mp-hero">
          <div className="mp-wrap mp-hero-in" style={{ width: "100%" }}>
            <h1 className="mp-h1">
              <span className="mp-line"><span>Web developer</span></span>
              <span className="mp-line"><span>and designer</span></span>
              <span className="mp-line"><span>in Barishal.</span></span>
            </h1>
            <div className="mp-hero-row">
              <div>
                <p className="mp-lede mp-in">
                  I'm Subit, {age} years old. I design clean interfaces and build them with Next.js, React and Tailwind.
                </p>
                <div className="mp-cta mp-in">
                  <a href="#work" className="mp-btn" onClick={(e) => go(e, "#work")}>See my work</a>
                  <a href={`mailto:${EMAIL}`} className="mp-textlink">{EMAIL}</a>
                </div>
              </div>
              <dl className="mp-facts mp-in">
                <div><dt>Based in</dt><dd>Barishal, Bangladesh</dd></div>
                <div><dt>Works with</dt><dd>Next.js, React, Tailwind, GSAP</dd></div>
                <div><dt>Right now</dt><dd>Open to freelance projects</dd></div>
              </dl>
            </div>
          </div>
        </section>

        <section id="work" aria-labelledby="work-title">
          <div className="mp-wrap mp-work-head">
            <h2 id="work-title" className="mp-h2">Selected work</h2>
            <p className="mp-note">Two client-style sites and the portfolio you're on. I designed and built all three.</p>
          </div>
          <div className="mp-stack">
            {PROJECTS.map((p) => (
              <article key={p.title} className="mp-panel">
                <div className="mp-pin">
                  <div>
                    <h3 className="mp-p-title">{p.title}</h3>
                    <p className="mp-p-kind">{p.kind}</p>
                    <p className="mp-p-desc">{p.description}</p>
                    <div className="mp-p-meta">
                      {p.meta.map((m) => (
                        <span key={m}>{m}</span>
                      ))}
                    </div>
                    <a className="mp-p-link" href={p.href} target="_blank" rel="noopener noreferrer">
                      {p.cta}
                    </a>
                  </div>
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
                      <pre className="mp-code" aria-label="Code from this site: Lenis smooth scrolling connected to GSAP ScrollTrigger">
                        <span className="c">{"// smooth scroll, driven by one loop"}</span>{"\n"}
                        <span className="k">const</span> lenis = <span className="k">new</span> <span className="f">Lenis</span>({"{"} autoRaf: <span className="k">true</span> {"}"}){"\n"}
                        lenis.<span className="f">on</span>(<span className="s">"scroll"</span>, ScrollTrigger.update){"\n\n"}
                        <span className="c">{"// the reading bar at the top of the page"}</span>{"\n"}
                        gsap.<span className="f">to</span>(<span className="s">".mp-progress"</span>, {"{"}{"\n"}
                        {"  "}scaleX: <span className="k">1</span>,{"\n"}
                        {"  "}ease: <span className="s">"none"</span>,{"\n"}
                        {"  "}scrollTrigger: {"{"} scrub: <span className="k">true</span> {"}"},{"\n"}
                        {"}"}){"\n\n"}
                        <span className="c">{"// motion only if the visitor allows it"}</span>{"\n"}
                        mm.<span className="f">add</span>(<span className="s">"(prefers-reduced-motion: no-preference)"</span>, () =&gt; {"{"} ... {"}"})
                      </pre>
                    )}
                  </div>
                </div>
                <div className="mp-dim" aria-hidden style={{ position: "absolute", inset: 0, background: "#0A0E1A", opacity: 0, pointerEvents: "none", borderRadius: "28px 28px 0 0" }} />
              </article>
            ))}
          </div>
        </section>

        <section id="services" className="mp-sec" aria-labelledby="services-title">
          <div className="mp-wrap">
            <h2 id="services-title" className="mp-h2">What I do</h2>
            <div className="mp-rows">
              {SERVICES.map((s) => (
                <div key={s.title} className="mp-row">
                  <h3>{s.title}</h3>
                  <div>
                    <p>{s.text}</p>
                    <ul className="mp-list">
                      {s.items.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="about" className="mp-sec" style={{ paddingTop: 0 }} aria-labelledby="about-title">
          <div className="mp-wrap mp-about">
            <div className="mp-photo">
              <img src="/profile.jpg" alt="Portrait of Subit" loading="lazy" />
            </div>
            <div>
              <h2 id="about-title" className="mp-about-text">
                I'm into technology and the internet, and I spend most of my time designing and coding websites, from the first layout to the live deploy.
              </h2>
              <dl className="mp-facts">
                <div><dt>Age</dt><dd>{age}</dd></div>
                <div><dt>From</dt><dd>Barishal, Bangladesh</dd></div>
                <div><dt>Studying</dt><dd>HSC</dd></div>
                <div><dt>Tools</dt><dd>VS Code, Next.js, Vercel</dd></div>
              </dl>
            </div>
          </div>
        </section>

        <section id="contact" className="mp-sec mp-contact" aria-labelledby="contact-title">
          <div className="mp-wrap">
            <h2 id="contact-title" className="mp-h2">Have a website in mind?</h2>
            <div className="mp-contact-grid">
              <div>
                <a className="mp-mail" href={`mailto:${EMAIL}`}>{EMAIL}</a>
                <button type="button" className="mp-copy" onClick={copy}>
                  {copied ? "Copied to clipboard" : "Copy email address"}
                </button>
                <div className="mp-social">
                  {SOCIALS.map((s) => (
                    <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">{s.label}</a>
                  ))}
                </div>
              </div>
              <form className="mp-form" onSubmit={submit}>
                <div className="mp-field">
                  <label htmlFor="mp-name">Your name</label>
                  <input id="mp-name" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="mp-field">
                  <label htmlFor="mp-email">Your email</label>
                  <input id="mp-email" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="mp-field">
                  <label htmlFor="mp-msg">What do you need built?</label>
                  <textarea id="mp-msg" required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                </div>
                <div>
                  <button type="submit" className="mp-btn" disabled={status.kind === "sending"}>Send message</button>
                </div>
                <p className={`mp-status${status.kind === "err" ? " err" : ""}`} role="status" aria-live="polite">{status.text}</p>
              </form>
            </div>
          </div>
        </section>
      </main>

      <footer className="mp-wrap mp-foot">
        <span>© {new Date().getFullYear()} Subit, Barishal</span>
        <span>
          Built with Next.js, GSAP and Lenis · <a href="/workshop">Visit the 3D workshop version</a>
        </span>
      </footer>
    </div>
  )
}

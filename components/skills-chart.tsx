"use client"

import { useEffect, useRef, useState } from "react"

// Edit the levels (0-100) to match how you rate yourself.
const SKILLS = [
  { label: "Coding", level: 85 },
  { label: "Web Design", level: 80 },
  { label: "Video Editing", level: 90 },
  { label: "Graphic Design", level: 85 },
  { label: "Motion", level: 75 },
]

const CSS = `
.sk-bar{height:8px;border-radius:999px;background:color-mix(in srgb,var(--foreground) 10%,transparent);overflow:hidden}
.sk-fill{height:100%;border-radius:inherit;background:linear-gradient(90deg,color-mix(in srgb,var(--site-accent) 55%,transparent),var(--site-accent));transform-origin:left;transform:scaleX(0);transition:transform 1.1s cubic-bezier(.2,.8,.2,1) var(--d,0s)}
.sk-in .sk-fill{transform:scaleX(var(--v))}
.sk-poly{transform-box:fill-box;transform-origin:center;transform:scale(0);opacity:0;transition:transform 1.1s cubic-bezier(.2,.8,.2,1),opacity .6s ease}
.sk-in .sk-poly{transform:scale(1);opacity:1}
.sk-dot{opacity:0;transition:opacity .5s ease 1s}
.sk-in .sk-dot{opacity:1}
.sk-tab{font:inherit;font-size:13px;padding:6px 14px;border-radius:999px;border:1px solid var(--border);background:transparent;color:var(--muted-foreground);cursor:pointer;transition:color .2s,border-color .2s,background .2s}
.sk-tab[aria-pressed="true"]{color:var(--foreground);border-color:var(--site-accent);background:color-mix(in srgb,var(--site-accent) 14%,transparent)}
.sk-tab:focus-visible{outline:2px solid var(--site-accent);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.sk-fill,.sk-poly,.sk-dot{transition:none}}
`

const CX = 150, CY = 150, R = 105
const pt = (i: number, r: number) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / SKILLS.length
  return [CX + Math.cos(a) * r, CY + Math.sin(a) * r] as const
}

export function SkillsChart() {
  const ref = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(false)
  const [view, setView] = useState<"radar" | "bars">("radar")

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === "undefined") return setInView(true)
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setInView(true)
          io.disconnect()
        }
      },
      { threshold: 0.3 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // replay the animation when switching views
  const [replay, setReplay] = useState(0)
  const choose = (v: "radar" | "bars") => {
    if (v === view) return
    setView(v)
    setInView(false)
    setReplay((n) => n + 1)
    requestAnimationFrame(() => requestAnimationFrame(() => setInView(true)))
  }

  const poly = SKILLS.map((s, i) => pt(i, (s.level / 100) * R).join(",")).join(" ")

  return (
    <section id="skills" className="relative py-24" aria-label="Skills">
      <style>{CSS}</style>
      <div className="mx-auto max-w-3xl px-6">
        <div className="mb-10 text-center">
          <span className="mb-2 block text-sm font-medium uppercase tracking-widest text-muted-foreground">Skills</span>
          <h2 className="mb-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">What I&apos;m good at</h2>
          <div className="flex justify-center gap-2" role="group" aria-label="Chart style">
            <button type="button" className="sk-tab" aria-pressed={view === "radar"} onClick={() => choose("radar")}>Radar</button>
            <button type="button" className="sk-tab" aria-pressed={view === "bars"} onClick={() => choose("bars")}>Bars</button>
          </div>
        </div>

        <div ref={ref} key={replay} className={`glass-light rounded-3xl p-6 sm:p-10 ${inView ? "sk-in" : ""}`}>
          {view === "radar" ? (
            <svg viewBox="-60 0 420 300" className="mx-auto block w-full max-w-[460px]" role="img" aria-label={SKILLS.map((s) => `${s.label} ${s.level}%`).join(", ")}>
              {[0.25, 0.5, 0.75, 1].map((f) => (
                <polygon key={f} points={SKILLS.map((_, i) => pt(i, R * f).join(",")).join(" ")} fill="none" stroke="currentColor" strokeOpacity={0.14} className="text-foreground" />
              ))}
              {SKILLS.map((_, i) => {
                const [x, y] = pt(i, R)
                return <line key={i} x1={CX} y1={CY} x2={x} y2={y} stroke="currentColor" strokeOpacity={0.14} className="text-foreground" />
              })}
              <polygon className="sk-poly" points={poly} fill="var(--site-accent)" fillOpacity={0.22} stroke="var(--site-accent)" strokeWidth={2} strokeLinejoin="round" />
              {SKILLS.map((s, i) => {
                const [x, y] = pt(i, (s.level / 100) * R)
                return <circle key={s.label} className="sk-dot" cx={x} cy={y} r={3.5} fill="var(--site-accent)" />
              })}
              {SKILLS.map((s, i) => {
                const [x, y] = pt(i, R + 22)
                return (
                  <text key={s.label} x={x} y={y} textAnchor={x < CX - 4 ? "end" : x > CX + 4 ? "start" : "middle"} dominantBaseline="middle" fontSize={11.5} fill="currentColor" className="text-foreground" fontWeight={500}>
                    {s.label}
                  </text>
                )
              })}
            </svg>
          ) : (
            <ul className="space-y-6">
              {SKILLS.map((s, i) => (
                <li key={s.label}>
                  <div className="mb-2 flex items-baseline justify-between text-sm">
                    <span className="font-medium text-foreground">{s.label}</span>
                    <span className="font-mono text-muted-foreground">{s.level}%</span>
                  </div>
                  <div className="sk-bar" role="progressbar" aria-valuenow={s.level} aria-valuemin={0} aria-valuemax={100} aria-label={s.label}>
                    <div className="sk-fill" style={{ ["--v" as string]: s.level / 100, ["--d" as string]: `${i * 0.1}s` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

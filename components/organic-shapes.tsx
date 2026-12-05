"use client"

import { useEffect, useState } from "react"

// Organic, living background shapes for the hero:
//  • big soft blobs (accent-tinted gradients) that drift, breathe and turn at different speeds
//  • two thin outline blobs that really morph from one shape to the next (SVG path animation)
//  • a few small "pebbles" floating around
// Soft gradient fills instead of blur filters keep it light on the GPU. Morphing is desktop-only, and with
// reduced motion everything is simply still.

/** Smooth closed blob through N points around a centre; `k` varies the radii so each variant is a new shape. */
function blob(cx: number, cy: number, r: number, k: number, n = 8): string {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const wob = 1 + 0.2 * Math.sin(a * 2 + k) + 0.13 * Math.cos(a * 3 + k * 1.7) + 0.07 * Math.sin(a * 5 - k * 0.6)
    return [cx + Math.cos(a) * r * wob, cy + Math.sin(a) * r * wob] as const
  })
  // Catmull-Rom → cubic Bézier, so every variant has the exact same command structure (needed to morph)
  const f = (v: number) => v.toFixed(1)
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)},${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)},${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])},${f(p2[1])}`
  }
  return d + "Z"
}

const morph = (r: number, ks: number[]) => ks.concat(ks[0]).map((k) => blob(500, 500, r, k)).join(";")

const CSS = `
.os{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.os-b{position:absolute;border-radius:50%;will-change:transform}
.os-a{left:-14%;top:-18%;width:62vmax;height:62vmax;background:radial-gradient(closest-side,color-mix(in srgb,var(--site-accent) 24%,transparent),transparent 72%);animation:os-drift-a 26s ease-in-out infinite}
.os-c{right:-16%;bottom:-24%;width:70vmax;height:70vmax;background:radial-gradient(closest-side,color-mix(in srgb,var(--site-accent) 14%,#6d4cff 6%),transparent 72%);animation:os-drift-c 32s ease-in-out infinite}
.os-d{left:34%;top:30%;width:34vmax;height:34vmax;background:radial-gradient(closest-side,rgba(255,255,255,.07),transparent 70%);animation:os-breathe 11s ease-in-out infinite}
.os-ring{position:absolute;left:50%;top:50%;width:min(125vmin,1050px);height:min(125vmin,1050px);margin:calc(min(125vmin,1050px)/-2) 0 0 calc(min(125vmin,1050px)/-2);will-change:transform}
.os-r1{animation:os-spin 70s linear infinite}
.os-r2{animation:os-spin-rev 95s linear infinite}
.os-p{position:absolute;border-radius:58% 42% 61% 39% / 47% 56% 44% 53%;background:color-mix(in srgb,var(--site-accent) 16%,transparent);border:1px solid color-mix(in srgb,var(--site-accent) 30%,transparent);will-change:transform;animation:os-float 14s ease-in-out infinite}
@keyframes os-drift-a{0%,100%{transform:translate3d(0,0,0) rotate(0) scale(1)}33%{transform:translate3d(7vw,6vh,0) rotate(40deg) scale(1.12)}66%{transform:translate3d(3vw,-4vh,0) rotate(-25deg) scale(.94)}}
@keyframes os-drift-c{0%,100%{transform:translate3d(0,0,0) rotate(0) scale(1)}40%{transform:translate3d(-8vw,-5vh,0) rotate(-35deg) scale(1.1)}75%{transform:translate3d(-2vw,4vh,0) rotate(30deg) scale(.92)}}
@keyframes os-breathe{0%,100%{transform:scale(.9);opacity:.5}50%{transform:scale(1.2);opacity:1}}
@keyframes os-spin{to{transform:rotate(360deg)}}
@keyframes os-spin-rev{to{transform:rotate(-360deg)}}
@keyframes os-float{0%,100%{transform:translate3d(0,0,0) rotate(0) scale(1)}50%{transform:translate3d(14px,-26px,0) rotate(45deg) scale(1.15)}}
@media (prefers-reduced-motion:reduce){.os-b,.os-ring,.os-p{animation:none!important}}
`

const PEBBLES = [
  { l: "12%", t: "62%", s: 54, d: "0s" },
  { l: "82%", t: "22%", s: 38, d: "-4s" },
  { l: "70%", t: "70%", s: 70, d: "-8s" },
  { l: "24%", t: "18%", s: 26, d: "-2s" },
]

export function OrganicShapes({ animateMorph = true }: { animateMorph?: boolean }) {
  const [live, setLive] = useState(false)
  useEffect(() => {
    setLive(animateMorph && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  }, [animateMorph])

  return (
    <div className="os" aria-hidden>
      <style>{CSS}</style>
      <div className="os-b os-a" />
      <div className="os-b os-c" />
      <div className="os-b os-d" />

      <div className="os-ring os-r1">
        <svg viewBox="0 0 1000 1000" width="100%" height="100%" fill="none">
          <path d={blob(500, 500, 400, 0)} stroke="rgba(255,255,255,0.2)" strokeWidth="1.2">
            {live && <animate attributeName="d" dur="22s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1" values={morph(400, [0, 1.6, 3.2, 4.8])} />}
          </path>
        </svg>
      </div>
      <div className="os-ring os-r2" style={{ transform: "scale(0.82)" }}>
        <svg viewBox="0 0 1000 1000" width="100%" height="100%" fill="none">
          <path d={blob(500, 500, 400, 2)} style={{ stroke: "color-mix(in srgb, var(--site-accent) 38%, transparent)" }} strokeWidth="1.4">
            {live && <animate attributeName="d" dur="28s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1;0.45 0 0.55 1" values={morph(400, [2, 3.7, 5.3, 0.8])} />}
          </path>
        </svg>
      </div>

      {PEBBLES.map((p, i) => (
        <span key={i} className="os-p" style={{ left: p.l, top: p.t, width: p.s, height: p.s, animationDelay: p.d, animationDuration: `${12 + i * 3}s` }} />
      ))}
    </div>
  )
}

"use client"

import { useEffect, useRef, useState } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { MotionPathPlugin } from "gsap/MotionPathPlugin"
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin"
import { useGSAP } from "@gsap/react"
import { BRAND } from "./tokens"

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, DrawSVGPlugin, useGSAP)

// A thin wavy thread down the right edge. A copper bead rides it with GSAP MotionPath as you scroll, and the thread
// draws behind it, so the line doubles as a reading-progress marker for the whole page.
const W = 16

function buildPath(h: number) {
  const waves = Math.max(4, Math.round(h / 150))
  const step = h / waves
  let d = `M${W / 2} 0`
  for (let i = 0; i < waves; i++) {
    const x = i % 2 === 0 ? W - 3 : 3
    d += ` C${x} ${i * step + step * 0.35} ${x} ${i * step + step * 0.65} ${W / 2} ${(i + 1) * step}`
  }
  return d
}

export function PathTrail() {
  const box = useRef<HTMLDivElement>(null)
  const [h, setH] = useState(0)

  useEffect(() => {
    setH(window.innerHeight)
    const onResize = () => setH((prev) => (Math.abs(window.innerHeight - prev) > 140 ? window.innerHeight : prev))
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  useGSAP(
    () => {
      if (!h) return
      const mm = gsap.matchMedia()
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "none" }, scrollTrigger: { start: 0, end: "max", scrub: 0.5 } })
          .fromTo(".mp-trail-line", { drawSVG: "0%" }, { drawSVG: "100%" }, 0)
          .to(".mp-trail-dot", { motionPath: { path: ".mp-trail-line", align: ".mp-trail-line", alignOrigin: [0.5, 0.5] } }, 0)
      })
      return () => mm.revert()
    },
    { scope: box, dependencies: [h], revertOnUpdate: true }
  )

  if (!h) return null
  return (
    <div ref={box} className="mp-trail" aria-hidden>
      <svg width={W} height={h} viewBox={`0 0 ${W} ${h}`}>
        <path className="mp-trail-line" d={buildPath(h)} fill="none" stroke={BRAND.copper} strokeOpacity=".45" strokeWidth="1.25" strokeLinecap="round" />
        <circle className="mp-trail-dot" r="3.5" cx="0" cy="0" fill={BRAND.copper} />
      </svg>
    </div>
  )
}

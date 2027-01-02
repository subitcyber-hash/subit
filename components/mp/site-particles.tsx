"use client"

import { useEffect, useState } from "react"
import Particles from "./reactbits/Particles"
import { BRAND } from "./tokens"

// React Bits Particles as the site-wide backdrop: slow copper dust rising behind every section.
// Fewer, calmer particles on phones; a still frame for reduced motion.
export function SiteParticles({ paused }: { paused?: boolean }) {
  const [small, setSmall] = useState(false)
  useEffect(() => {
    const q = window.matchMedia("(max-width: 860px)")
    const on = () => setSmall(q.matches)
    on()
    q.addEventListener("change", on)
    return () => q.removeEventListener("change", on)
  }, [])
  return (
    <div className="mp-particles" aria-hidden>
      <Particles
        particleCount={small ? 55 : 120}
        particleSpread={10}
        speed={0.05}
        particleColors={[BRAND.copper, "#E6C3A1", BRAND.ivory]}
        alphaParticles
        particleBaseSize={small ? 70 : 90}
        sizeRandomness={1}
        glow={0.5}
        twinkle={0.5}
        drift="up"
        driftSpeed={0.35}
        moveParticlesOnHover={!small}
        hoverEffect="parallax"
        particleHoverFactor={0.6}
        disableRotation
        pixelRatio={1}
        opacity={1}
        paused={paused}
      />
    </div>
  )
}

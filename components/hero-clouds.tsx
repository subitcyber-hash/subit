"use client"

import { useEffect, useRef } from "react"

// Vanta animated clouds as the hero background. Vanta needs three r121 (installed as "three121"); both load lazily
// after the loader opens. The effect is destroyed while the hero is off screen (it is a heavy shader) and rebuilt on return.
// Static sky gradient is the fallback (reduced motion / no WebGL / before load).
export function HeroClouds({ active }: { active: boolean }) {
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = el.current
    if (!host || !active) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let effect: { destroy: () => void } | null = null
    let make: (() => void) | null = null
    let visible = true
    let dead = false

    const start = () => {
      if (effect || !make || !visible || dead) return
      try {
        make()
      } catch {
        effect = null
      }
    }
    const stop = () => {
      effect?.destroy()
      effect = null
    }

    Promise.all([import("three121"), import("vanta/dist/vanta.clouds.min")])
      .then(([three, mod]) => {
        if (dead) return
        const THREE = (three as { default?: unknown }).default ?? three
        const CLOUDS = ((mod as { default?: unknown }).default ?? mod) as (o: object) => { destroy: () => void }
        make = () => {
          effect = CLOUDS({
            el: host,
            THREE,
            mouseControls: true,
            touchControls: true,
            gyroControls: false,
            minHeight: 200,
            minWidth: 200,
            speed: 1.2,
          })
        }
        start()
      })
      .catch(() => {})

    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      if (visible) start()
      else stop()
    })
    io.observe(host)

    return () => {
      dead = true
      io.disconnect()
      stop()
    }
  }, [active])

  return (
    <div
      ref={el}
      aria-hidden="true"
      className="absolute inset-0"
      style={{ background: "linear-gradient(180deg,#3f7fa8 0%,#68b8d7 55%,#adc1de 100%)" }}
    />
  )
}

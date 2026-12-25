"use client"

import { useEffect, useRef, useState } from "react"

// Vanta animated clouds as the fixed full-site background. Vanta needs three r121 (installed as "three121"); both load lazily
// after the loader opens. The effect is destroyed while the hero is off screen (it is a heavy shader) and rebuilt on return.
// Static sky gradient is the fallback (reduced motion / no WebGL / before load).
export function HeroClouds() {
  const el = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(false)

  useEffect(() => {
    if (document.documentElement.dataset.loaded === "1") return setActive(true)
    const on = () => setActive(true)
    window.addEventListener("subit:loaded", on, { once: true })
    const t = window.setTimeout(on, 9000)
    return () => {
      window.removeEventListener("subit:loaded", on)
      window.clearTimeout(t)
    }
  }, [])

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
            // the shader is the cost: render it at a much lower resolution (the clouds are soft anyway)
            scale: 5,
            scaleMobile: 16,
          })
          // …and draw every other frame (30fps). The sky drifts slowly, so it looks the same but costs half.
          const r = (effect as unknown as { renderer: { render: (...a: unknown[]) => void } }).renderer
          const draw = r.render.bind(r)
          let n = 0
          r.render = (...a: unknown[]) => {
            if ((n++ & 1) === 0) draw(...a)
          }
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
    <div aria-hidden="true" className="site-clouds">
      <div ref={el} className="absolute inset-0" style={{ background: "linear-gradient(180deg,#3f7fa8 0%,#68b8d7 55%,#adc1de 100%)" }} />
      <div className="site-clouds-dim absolute inset-0" />
    </div>
  )
}

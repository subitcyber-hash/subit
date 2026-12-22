"use client"

import { useEffect, useRef } from "react"

// Real three.js background: a tunnel of glowing wireframe shapes + stars. The camera flies forward as you scroll
// through the page (so every scroll "moves through" the site), with a little mouse parallax.
// Performance rules: three.js is loaded lazily after the loader finishes, pixel ratio capped at 1.5, ~45 line meshes,
// rendering pauses when the tab is hidden or the page is not on screen, and it is lighter on phones /
// skipped for reduced-motion / when WebGL is unavailable (the CSS section reveals still work). Phones get a lighter scene.

const SHAPES = 46
const SHAPES_LIGHT = 22
const DEPTH = 140 // length of the tunnel in world units

export function Scroll3D() {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const mq = (q: string) => window.matchMedia(q).matches
    if (mq("(prefers-reduced-motion: reduce)")) return
    const light = mq("(max-width: 820px)") || mq("(pointer: coarse)") // phones/tablets get a lighter scene

    let disposed = false
    let raf = 0
    let cleanup: (() => void) | undefined

    const start = async () => {
      const THREE = await import("three")
      if (disposed) return

      let renderer: import("three").WebGLRenderer
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" })
      } catch {
        return // no WebGL: quietly skip
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, light ? 1 : 1.5))
      renderer.setClearColor(0x000000, 0)
      const canvas = renderer.domElement
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block"
      host.appendChild(canvas)

      const scene = new THREE.Scene()
      scene.fog = new THREE.Fog(0x000000, 12, 70)
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200)

      const accent = new THREE.Color()
      const readAccent = () => {
        const c = getComputedStyle(document.documentElement).getPropertyValue("--site-accent").trim() || "#a5d8ff"
        accent.set(c)
      }
      readAccent()

      // wireframe shapes scattered around the flight path (never in the middle, so the content stays clear)
      const geos = [
        new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1, 0)),
        new THREE.EdgesGeometry(new THREE.OctahedronGeometry(1, 0)),
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1.3, 1.3, 1.3)),
        new THREE.EdgesGeometry(new THREE.TorusGeometry(1, 0.28, 6, 14)),
        new THREE.EdgesGeometry(new THREE.TetrahedronGeometry(1.2, 0)),
      ]
      const mats: import("three").LineBasicMaterial[] = []
      const shapes: { m: import("three").LineSegments; sx: number; sy: number; sz: number }[] = []
      let seed = 7
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
      for (let i = 0; i < (light ? SHAPES_LIGHT : SHAPES); i++) {
        const mat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.5 })
        mats.push(mat)
        const m = new THREE.LineSegments(geos[i % geos.length], mat)
        const side = rnd() < 0.5 ? -1 : 1
        m.position.set(side * (light ? 3 + rnd() * 6 : 5.5 + rnd() * 11), (rnd() - 0.5) * 12, -rnd() * DEPTH)
        const s = 0.7 + rnd() * 1.6
        m.scale.setScalar(s)
        m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6)
        scene.add(m)
        shapes.push({ m, sx: (rnd() - 0.5) * 0.4, sy: (rnd() - 0.5) * 0.5, sz: (rnd() - 0.5) * 0.3 })
      }

      // stars
      const N = light ? 250 : 700
      const pos = new Float32Array(N * 3)
      for (let i = 0; i < N; i++) {
        pos[i * 3] = (rnd() - 0.5) * 60
        pos[i * 3 + 1] = (rnd() - 0.5) * 36
        pos[i * 3 + 2] = -rnd() * (DEPTH + 20)
      }
      const starGeo = new THREE.BufferGeometry()
      starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
      const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.7, sizeAttenuation: true })
      scene.add(new THREE.Points(starGeo, starMat))

      const resize = () => {
        const w = window.innerWidth, h = window.innerHeight
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      }
      resize()
      window.addEventListener("resize", resize)

      let target = 0, smooth = 0, mx = 0, my = 0, smx = 0, smy = 0
      const onScroll = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight
        target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      }
      const onMove = (e: PointerEvent) => {
        mx = e.clientX / window.innerWidth - 0.5
        my = e.clientY / window.innerHeight - 0.5
      }
      const onAccent = () => readAccent()
      onScroll()
      window.addEventListener("scroll", onScroll, { passive: true })
      window.addEventListener("pointermove", onMove, { passive: true })
      window.addEventListener("subit:accent-change", onAccent)

      let visible = true
      const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
      io.observe(host)

      let last = performance.now()
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop)
        if (document.hidden || !visible) {
          last = now
          return
        }
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        smooth += (target - smooth) * Math.min(1, dt * 4)
        smx += (mx - smx) * Math.min(1, dt * 3)
        smy += (my - smy) * Math.min(1, dt * 3)

        camera.position.set(smx * 2.2, -smy * 1.4, -smooth * (DEPTH - 20))
        camera.rotation.set(-smy * 0.08, -smx * 0.12, smooth * 0.5) // slow roll as you scroll
        for (const s of shapes) {
          s.m.rotation.x += s.sx * dt
          s.m.rotation.y += s.sy * dt
          s.m.rotation.z += s.sz * dt
        }
        for (const m of mats) m.color.lerp(accent, Math.min(1, dt * 4))
        renderer.render(scene, camera)
      }
      raf = requestAnimationFrame(loop)
      requestAnimationFrame(() => (host.style.opacity = "1"))

      cleanup = () => {
        cancelAnimationFrame(raf)
        window.removeEventListener("resize", resize)
        window.removeEventListener("scroll", onScroll)
        window.removeEventListener("pointermove", onMove)
        window.removeEventListener("subit:accent-change", onAccent)
        io.disconnect()
        geos.forEach((g) => g.dispose())
        mats.forEach((m) => m.dispose())
        starGeo.dispose()
        starMat.dispose()
        renderer.dispose()
        canvas.remove()
      }
    }

    // wait for the loader so three.js never competes with first paint
    const go = () => {
      if (!disposed) void start()
    }
    if (document.documentElement.dataset.loaded) go()
    else window.addEventListener("subit:loaded", go, { once: true })

    return () => {
      disposed = true
      window.removeEventListener("subit:loaded", go)
      cleanup?.()
    }
  }, [])

  return <div ref={hostRef} className="s3d-canvas" aria-hidden="true" />
}

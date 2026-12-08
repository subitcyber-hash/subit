"use client"

import { useEffect, useRef } from "react"

// 3D hero background matched to the hero artwork (black / white / blood-red ink):
//  • crimson "enso" brush rings turning in real 3D (echoing the red swirl in the art), tapered like ink strokes
//  • white wire solids floating between them
//  • the artwork itself gets depth: it tilts + slides with the mouse (via --px / --py set on the parent)
// Hand-written 3D on <canvas>, lines only (cheap). Pauses off-screen / in hidden tabs; reduced motion → still frame.

type V = [number, number, number]
type Solid = { red?: boolean; v: V[]; e: [number, number][]; x: number; y: number; z: number; s: number; rx: number; ry: number; spin: number; bob: number; ph: number }

type Ring = { x: number; y: number; z: number; r: number; tilt: number; a0: number; sp: number; start: number; o: number }
const RINGS: Ring[] = [
  { x: -3.4, y: 0.5, z: 9, r: 1.5, tilt: 1.0, a0: 0.4, sp: 0.35, start: 0.5, o: 1 },
  { x: 3.4, y: -0.2, z: 13, r: 2.3, tilt: 0.7, a0: 2.2, sp: -0.28, start: 2.2, o: 0.9 },
  { x: 0.2, y: 0.4, z: 27, r: 6.5, tilt: 1.15, a0: 4.0, sp: 0.15, start: 4.0, o: 0.7 },
]
const FAR = 44
const NEAR = 0.35
const FLOOR = -1.5

function icosa() {
  const t = (1 + Math.sqrt(5)) / 2
  const v: V[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]]
  return withEdges(v.map((p) => norm(p)), 1.06)
}
const norm = (p: V): V => {
  const l = Math.hypot(...p)
  return [p[0] / l, p[1] / l, p[2] / l]
}
function withEdges(v: V[], k: number) {
  let min = Infinity
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) min = Math.min(min, Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]))
  const e: [number, number][] = []
  for (let i = 0; i < v.length; i++)
    for (let j = i + 1; j < v.length; j++)
      if (Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) < min * k) e.push([i, j])
  return { v, e }
}
const octa = () => withEdges([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], 1.05)
const cube = () => {
  const v: V[] = []
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) v.push(norm([x, y, z]))
  return withEdges(v, 1.05)
}
function ring() {
  // a torus-ish ring: 16 segments × 6 around the tube
  const v: V[] = []
  const e: [number, number][] = []
  const A = 18, B = 6
  for (let i = 0; i < A; i++)
    for (let j = 0; j < B; j++) {
      const a = (i / A) * Math.PI * 2, b = (j / B) * Math.PI * 2
      const r = 1 + 0.28 * Math.cos(b)
      v.push([r * Math.cos(a), 0.28 * Math.sin(b), r * Math.sin(a)])
    }
  for (let i = 0; i < A; i++)
    for (let j = 0; j < B; j++) {
      e.push([i * B + j, i * B + ((j + 1) % B)])
      e.push([i * B + j, ((i + 1) % A) * B + j])
    }
  return { v, e }
}

export function Hero3D() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const g = ctx
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const small = window.matchMedia("(max-width: 767px)").matches

    const mk = (m: { v: V[]; e: [number, number][] }, x: number, y: number, z: number, s: number, i: number): Solid => ({
      ...m, x, y, z, s, rx: i * 1.3, ry: i * 0.7, spin: (i % 2 ? 1 : -1) * (0.25 + (i % 3) * 0.12), bob: 0.15 + (i % 3) * 0.05, ph: i * 1.9,
    })
    const solids: Solid[] = [
      mk(icosa(), -2.6, 0.5, 9, 0.9, 1),
      mk(octa(), 3.0, 0.0, 12, 0.75, 2),
      mk(cube(), -4.2, -0.3, 17, 1.0, 3),
      { ...mk(ring(), 2.4, 0.9, 7.5, 0.8, 4), red: true },
      mk(icosa(), 4.6, 0.7, 20, 1.3, 5),
      mk(octa(), -1.2, -0.4, 24, 1.1, 6),
    ].slice(0, small ? 4 : 6)

    const art = canvas.parentElement?.querySelector<HTMLElement>("[data-hero-art]") ?? null
    let W = 0, H = 0, dpr = 1
    const size = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      W = Math.max(1, r.width)
      H = Math.max(1, r.height)
      canvas.width = W * dpr
      canvas.height = H * dpr
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(canvas)

    let mx = 0, my = 0 // target camera swing (-1..1)
    let cx = 0, cy = 0
    let lpx = 9, lpy = 9
    const onMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1
      my = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener("pointermove", onMove, { passive: true })

    const RED = "205,32,38"
    const WHITE = "236,232,224"

    // world → screen; camera yaw/pitch from the mouse
    let yaw = 0, pitch = 0
    const project = (x: number, y: number, z: number, out: number[]) => {
      const cyw = Math.cos(yaw), syw = Math.sin(yaw), cpt = Math.cos(pitch), spt = Math.sin(pitch)
      const x1 = x * cyw - z * syw
      const z1 = x * syw + z * cyw
      const y1 = y * cpt - z1 * spt
      const z2 = y * spt + z1 * cpt
      out[2] = z2
      if (z2 < NEAR) return false
      const f = (Math.min(W, H * 1.6) * 0.62) / z2 * 1.5
      out[0] = W / 2 + x1 * f
      out[1] = H * 0.5 - y1 * f
      return true
    }

    const a: number[] = [0, 0, 0], b: number[] = [0, 0, 0]
    const line = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, alpha: number, w = 1, col = WHITE) => {
      if (!project(x1, y1, z1, a) || !project(x2, y2, z2, b)) return
      g.strokeStyle = `rgba(${col},${alpha.toFixed(3)})`
      g.lineWidth = w
      g.beginPath()
      g.moveTo(a[0], a[1])
      g.lineTo(b[0], b[1])
      g.stroke()
    }

    const draw = (t: number) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)
      cx += (mx - cx) * 0.05
      cy += (my - cy) * 0.05
      if (!reduce && (Math.abs(cx - lpx) > 0.002 || Math.abs(cy - lpy) > 0.002)) {
        lpx = cx
        lpy = cy
        // move the artwork layer directly (compositor-only transform, no style recalc of the subtree)
        if (art) art.style.transform = `translate3d(${(-cx * 18).toFixed(1)}px, ${(-cy * 11).toFixed(1)}px, 0) scale(1.1)`
      }
      yaw = cx * 0.22
      pitch = cy * 0.12 - 0.02

      // blood-red haze low in the frame (like the splatter in the art)
      const gr = g.createRadialGradient(W / 2, H * 0.95, 0, W / 2, H * 0.95, Math.max(W, H) * 0.7)
      gr.addColorStop(0, `rgba(${RED},0.18)`)
      gr.addColorStop(1, `rgba(${RED},0)`)
      g.fillStyle = gr
      g.fillRect(0, 0, W, H)

      // enso brush rings: tilted circles drawn as tapered strokes with a gap, turning in 3D
      const q: number[] = [0, 0, 0], q2: number[] = [0, 0, 0]
      for (const r of RINGS) {
        const ang = reduce ? r.a0 : r.a0 + t * r.sp
        const tilt = r.tilt + (reduce ? 0 : Math.sin(t * 0.4 + r.a0) * 0.25)
        const ct = Math.cos(tilt), st = Math.sin(tilt)
        const ca = Math.cos(ang), sa = Math.sin(ang)
        const N = 56
        let prevOk = false
        for (let i = 0; i <= N; i++) {
          const u = i / N // 0..1 along the stroke
          if (u > 0.86) { prevOk = false; continue } // the gap of the brush circle
          const th = u * 6.28318 * 0.86 + r.start
          const px = Math.cos(th) * r.r, py = Math.sin(th) * r.r
          // tilt about x, spin about y
          const y1 = py * ct, z1 = py * st
          const wx = px * ca + z1 * sa
          const wz = -px * sa + z1 * ca
          const X = r.x + wx, Y = r.y + y1, Z = r.z + wz
          if (!project(X, Y, Z, q)) { prevOk = false; continue }
          if (prevOk) {
            // ink-like width: swells in the middle, thin ends
            const wd = (0.6 + 4.2 * Math.pow(Math.sin(Math.PI * Math.min(1, u / 0.86)), 0.7)) * (r.z > 18 ? 1.4 : 1)
            const depthFade = Math.max(0.15, Math.min(1, 1.3 - q[2] / 34))
            g.strokeStyle = `rgba(${RED},${(0.8 * depthFade * r.o).toFixed(3)})`
            g.lineWidth = wd
            g.lineCap = "round"
            g.beginPath()
            g.moveTo(q2[0], q2[1])
            g.lineTo(q[0], q[1])
            g.stroke()
            // thin white edge on the near side for a wet-ink highlight
            g.strokeStyle = `rgba(${WHITE},${(0.16 * depthFade * r.o).toFixed(3)})`
            g.lineWidth = Math.max(0.5, wd * 0.18)
            g.beginPath()
            g.moveTo(q2[0] + 0.8, q2[1] - 0.8)
            g.lineTo(q[0] + 0.8, q[1] - 0.8)
            g.stroke()
          }
          q2[0] = q[0]
          q2[1] = q[1]
          prevOk = true
        }
      }

      // floating wireframe solids
      const p: number[] = [0, 0, 0]
      for (const s of solids) {
        const ry = s.ry + (reduce ? 0 : t * s.spin), rx = s.rx + (reduce ? 0 : t * s.spin * 0.6)
        const cyy = Math.cos(ry), syy = Math.sin(ry), cxx = Math.cos(rx), sxx = Math.sin(rx)
        const bobY = s.y + (reduce ? 0 : Math.sin(t * s.bob * 3 + s.ph) * 0.25)
        const world = s.v.map((q) => {
          const x1 = q[0] * cyy + q[2] * syy
          const z1 = -q[0] * syy + q[2] * cyy
          const y1 = q[1] * cxx - z1 * sxx
          const z2 = q[1] * sxx + z1 * cxx
          return [s.x + x1 * s.s, bobY + y1 * s.s, s.z + z2 * s.s] as V
        })
        const fade = Math.max(0, Math.min(1, 1.15 - s.z / FAR * 1.6))
        for (const [i, j] of s.e) {
          const A = world[i], B = world[j]
          line(A[0], A[1], A[2], B[0], B[1], B[2], 0.5 * fade, 1.1, s.red ? RED : WHITE)
        }
        // soft vertex nodes
        for (const w of world) {
          if (project(w[0], w[1], w[2], p)) {
            g.fillStyle = `rgba(${s.red ? RED : WHITE},${(0.7 * fade).toFixed(3)})`
            g.beginPath()
            g.arc(p[0], p[1], 1.4, 0, 6.3)
            g.fill()
          }
        }
      }
    }

    let raf = 0
    let running = false
    let visible = true
    const t0 = performance.now()
    const loop = (now: number) => {
      raf = 0
      if (!running) return
      draw((now - t0) / 1000)
      raf = requestAnimationFrame(loop)
    }
    const sync = () => {
      const should = visible && !document.hidden && !reduce
      if (should && !running) {
        running = true
        raf = requestAnimationFrame(loop)
      } else if (!should && running) {
        running = false
        if (raf) cancelAnimationFrame(raf)
      }
    }
    const io = new IntersectionObserver(([en]) => {
      visible = en.isIntersecting
      sync()
    })
    io.observe(canvas)
    document.addEventListener("visibilitychange", sync)
    if (reduce) draw(2)
    else sync()

    return () => {
      running = false
      if (raf) cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}

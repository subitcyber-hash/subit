"use client"

import { useEffect, useRef } from "react"

// A real-time 3D Christmas tree drawn with a tiny hand-written 3D engine on <canvas> (no libraries):
//  • ~230 branches placed on a golden-angle spiral, each made of drooping pine needles with depth + height lighting
//  • ~70 glowing, twinkling lights, a glowing star, a trunk, a ground shadow and 3 gift boxes (true 3D, depth sorted)
//  • slowly turns by itself; drag to spin it; click (without dragging) to switch the lights off/on
// Pauses when the tab is hidden; reduced motion → static, still draggable.

type V3 = [number, number, number]
type Branch = { base: V3; segs: number[]; tip: V3; t: number; lights: { p: V3; c: number; ph: number }[] }
type Box = { x: number; z: number; w: number; h: number; d: number; c: string; rib: string; rot: number }

const W = 200
const H = 264
const SCALE = 104
const GROUND = 244
const LIGHT_COLORS = ["#ff4d6d", "#ffd166", "#5cc8ff", "#b8a1ff", "#7dffa0", "#ff9f43"]

// deterministic random so the tree looks identical every visit
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function build() {
  const r = rng(7)
  const branches: Branch[] = []
  const N = 270
  for (let i = 0; i < N; i++) {
    const t = i / N // 0 bottom → 1 top
    const y = 0.32 + 1.62 * t
    const len = 0.8 * Math.pow(1 - t, 0.92) + 0.05
    const ang = i * 2.39996 + r() * 0.25
    const dx = Math.cos(ang), dz = Math.sin(ang)
    const px = -dz, pz = dx // perpendicular (horizontal)
    const droop = 0.2 + 0.2 * (1 - t)
    const segs: number[] = []
    const steps = Math.max(5, Math.round(6 + len * 10))
    const at = (s: number): V3 => [dx * len * s, y + 0.05 * s - droop * len * s * s, dz * len * s]
    for (let k = 1; k <= steps; k++) {
      const s = k / steps
      const c = at(s)
      const nl = (0.13 + 0.08 * (1 - s) + 0.07 * (1 - t)) * (0.85 + r() * 0.3)
      for (const side of [-1, 1]) {
        // needle leaves the stem sideways, sweeps forward along it and hangs a little
        const fx = dx * 0.45, fz = dz * 0.45
        const ex = c[0] + (px * side * 0.9 + fx) * nl
        const ey = c[1] + (-0.16 + (r() - 0.5) * 0.12) * nl
        const ez = c[2] + (pz * side * 0.9 + fz) * nl
        segs.push(c[0], c[1], c[2], ex, ey, ez)
      }
      if (r() > 0.45) {
        // an upward needle for fullness
        segs.push(c[0], c[1], c[2], c[0] + dx * nl * 0.3, c[1] + nl * 0.55, c[2] + dz * nl * 0.3)
      }
    }
    const tip = at(1)
    branches.push({ base: [0, y, 0], segs, tip, t, lights: [] })
  }
  // lights near branch tips
  const lights: { b: number; s: number }[] = []
  for (let i = 0; i < 72; i++) {
    const b = Math.floor(r() * (N - 14)) + 2
    lights.push({ b, s: 0.72 + r() * 0.28 })
  }
  for (const L of lights) {
    const br = branches[L.b]
    const ratio = L.s
    br.lights.push({
      p: [br.tip[0] * ratio, br.base[1] + (br.tip[1] - br.base[1]) * ratio + 0.015, br.tip[2] * ratio],
      c: Math.floor(r() * LIGHT_COLORS.length),
      ph: r() * 6.28,
    })
  }
  const boxes: Box[] = [
    { x: 0.62, z: 0.55, w: 0.3, h: 0.22, d: 0.3, c: "#c8283f", rib: "#ffd166", rot: 0.3 },
    { x: -0.62, z: 0.5, w: 0.26, h: 0.3, d: 0.26, c: "#1f7fbf", rib: "#f4f4f4", rot: -0.4 },
    { x: 0.1, z: 0.88, w: 0.22, h: 0.16, d: 0.22, c: "#2f9e5b", rib: "#ff9ec0", rot: 0.9 },
  ]
  return { branches, boxes }
}

function sprite(color: string) {
  const c = document.createElement("canvas")
  c.width = c.height = 48
  const g = c.getContext("2d")!
  const gr = g.createRadialGradient(24, 24, 0, 24, 24, 24)
  gr.addColorStop(0, "#ffffff")
  gr.addColorStop(0.18, color)
  gr.addColorStop(0.45, color + "88")
  gr.addColorStop(1, color + "00")
  g.fillStyle = gr
  g.fillRect(0, 0, 48, 48)
  return c
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function ChristmasTree() {
  const btn = useRef<HTMLButtonElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = cv.current
    const button = btn.current
    if (!canvas || !button) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = W * dpr
    canvas.height = H * dpr
    const g = ctx

    const { branches, boxes } = build()
    const sprites = LIGHT_COLORS.map(sprite)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const PITCH = 0.2
    const cp = Math.cos(PITCH), sp = Math.sin(PITCH)
    const F = 4.2

    let rot = 0.6
    let vel = 0
    let lightsOn = true
    let dragging = false
    let moved = 0
    let lastX = 0
    let last = performance.now()
    let raf = 0
    let alive = true

    // world (x,y,z) → screen (x,y) + depth (bigger = nearer the viewer)
    const proj = (x: number, y: number, z: number, cr: number, sr: number): [number, number, number] => {
      const rx = x * cr + z * sr
      const rz = -x * sr + z * cr
      const ry = y - 1.05
      const y2 = ry * cp - rz * sp
      const z2 = ry * sp + rz * cp
      const k = F / (F - z2)
      return [W / 2 + rx * SCALE * k, GROUND - (y2 + 1.05) * SCALE * k + 6 * (k - 1) * 0, z2]
    }

    const out: [number, number, number] = [0, 0, 0]
    const projTo = (x: number, y: number, z: number, cr: number, sr: number) => {
      const rx = x * cr + z * sr
      const rz = -x * sr + z * cr
      const ry = y - 1.05
      const z2 = ry * sp + rz * cp
      const k = F / (F - z2)
      out[0] = W / 2 + rx * SCALE * k
      out[1] = GROUND - (ry * cp - rz * sp + 1.05) * SCALE * k
      out[2] = z2
    }

    const drawBox = (b: Box, cr: number, sr: number) => {
      const cb = Math.cos(b.rot), sb = Math.sin(b.rot)
      const pt = (ux: number, uy: number, uz: number): V3 => {
        const lx = ux * b.w * 0.5, lz = uz * b.d * 0.5
        const wx = b.x + lx * cb - lz * sb
        const wz = b.z + lx * sb + lz * cb
        return proj(wx, uy * b.h, wz, cr, sr)
      }
      const P = [
        pt(-1, 0, -1), pt(1, 0, -1), pt(1, 0, 1), pt(-1, 0, 1),
        pt(-1, 1, -1), pt(1, 1, -1), pt(1, 1, 1), pt(-1, 1, 1),
      ]
      // faces: indices (quad order), shade
      const faces: [number[], number][] = [
        [[4, 5, 6, 7], 1.15], // top
        [[0, 1, 5, 4], 0.7],
        [[1, 2, 6, 5], 0.85],
        [[2, 3, 7, 6], 0.7],
        [[3, 0, 4, 7], 0.55],
      ]
      faces.sort((a, c) => a[0].reduce((s, i) => s + P[i][2], 0) - c[0].reduce((s, i) => s + P[i][2], 0))
      const shade = (hex: string, f: number) => {
        const n = parseInt(hex.slice(1), 16)
        const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)))
        return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`
      }
      const lerp = (a: V3, b2: V3, t: number): [number, number] => [mix(a[0], b2[0], t), mix(a[1], b2[1], t)]
      for (const [idx, f] of faces) {
        const v = idx.map((i) => P[i])
        g.beginPath()
        g.moveTo(v[0][0], v[0][1])
        for (let i = 1; i < 4; i++) g.lineTo(v[i][0], v[i][1])
        g.closePath()
        g.fillStyle = shade(b.c, f)
        g.fill()
        // ribbon strips
        g.fillStyle = shade(b.rib, f)
        const strip = (a: V3, b2: V3, c: V3, d: V3) => {
          const p0 = lerp(a, b2, 0.38), p1 = lerp(a, b2, 0.62), q1 = lerp(d, c, 0.62), q0 = lerp(d, c, 0.38)
          g.beginPath()
          g.moveTo(p0[0], p0[1])
          g.lineTo(p1[0], p1[1])
          g.lineTo(q1[0], q1[1])
          g.lineTo(q0[0], q0[1])
          g.closePath()
          g.fill()
        }
        strip(v[0], v[1], v[2], v[3])
        if (idx[0] === 4) strip(v[1], v[2], v[3], v[0]) // top gets a cross
      }
      // bow
      const top = proj(b.x, b.h + 0.02, b.z, cr, sr)
      g.fillStyle = b.rib
      g.beginPath()
      g.ellipse(top[0] - 3, top[1] - 2, 3.6, 2.2, -0.5, 0, 6.3)
      g.ellipse(top[0] + 3, top[1] - 2, 3.6, 2.2, 0.5, 0, 6.3)
      g.fill()
    }

    const frame = (now: number) => {
      if (!alive) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!dragging) {
        const target = reduce ? 0 : 0.3
        vel += (target - vel) * Math.min(1, dt * 2.5)
      }
      rot += vel * dt
      const cr = Math.cos(rot), sr = Math.sin(rot)
      const time = now / 1000

      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.clearRect(0, 0, W, H)

      // ground shadow
      const sh = g.createRadialGradient(W / 2, GROUND + 4, 4, W / 2, GROUND + 4, 92)
      sh.addColorStop(0, "rgba(0,0,0,.55)")
      sh.addColorStop(1, "rgba(0,0,0,0)")
      g.save()
      g.translate(0, 0)
      g.fillStyle = sh
      g.beginPath()
      g.ellipse(W / 2, GROUND + 4, 92, 18, 0, 0, 6.3)
      g.fill()
      g.restore()

      // trunk
      const t0 = proj(0, 0, 0, cr, sr), t1 = proj(0, 0.5, 0, cr, sr)
      const tg = g.createLinearGradient(W / 2 - 8, 0, W / 2 + 8, 0)
      tg.addColorStop(0, "#2a170c")
      tg.addColorStop(0.5, "#6b4226")
      tg.addColorStop(1, "#2a170c")
      g.fillStyle = tg
      g.beginPath()
      g.moveTo(t0[0] - 8, t0[1])
      g.lineTo(t1[0] - 4, t1[1])
      g.lineTo(t1[0] + 4, t1[1])
      g.lineTo(t0[0] + 8, t0[1])
      g.closePath()
      g.fill()

      // depth-sorted drawables (far → near)
      type Item = { z: number; kind: 0 | 1; i: number }
      const items: Item[] = []
      const bz: number[] = []
      for (let i = 0; i < branches.length; i++) {
        const b = branches[i]
        const mid = proj(b.tip[0] * 0.55, b.base[1], b.tip[2] * 0.55, cr, sr)
        bz[i] = mid[2]
        items.push({ z: mid[2], kind: 0, i })
      }
      for (let i = 0; i < boxes.length; i++) items.push({ z: proj(boxes[i].x, 0.1, boxes[i].z, cr, sr)[2], kind: 1, i })
      items.sort((a, b) => a.z - b.z)

      g.lineCap = "round"
      for (const it of items) {
        if (it.kind === 1) {
          drawBox(boxes[it.i], cr, sr)
          continue
        }
        const b = branches[it.i]
        // lighting: nearer the viewer + higher on the tree = brighter; inner branches darker
        const depth = Math.max(0, Math.min(1, (it.z + 0.8) / 1.6))
        const lit = 0.25 + 0.55 * depth + 0.2 * b.t
        const col = `hsl(${mix(155, 138, lit)} ${mix(48, 60, lit)}% ${mix(8, 32, lit)}%)`
        // stem
        const a = proj(0, b.base[1], 0, cr, sr)
        const e = proj(b.tip[0], b.tip[1], b.tip[2], cr, sr)
        g.strokeStyle = `hsl(${mix(150, 140, lit)} 35% ${mix(5, 14, lit)}%)`
        g.lineWidth = 1.6
        g.beginPath()
        g.moveTo(a[0], a[1])
        g.lineTo(e[0], e[1])
        g.stroke()
        // needles
        g.strokeStyle = col
        g.lineWidth = 2.1
        g.beginPath()
        const s = b.segs
        for (let k = 0; k < s.length; k += 6) {
          projTo(s[k], s[k + 1], s[k + 2], cr, sr)
          const px = out[0], py = out[1]
          projTo(s[k + 3], s[k + 4], s[k + 5], cr, sr)
          g.moveTo(px, py)
          g.lineTo(out[0], out[1])
        }
        g.stroke()
        // frosty tips on the upper half give it that cold-night sparkle
        if (b.t > 0.15 && (it.i & 3) === 0) {
          g.strokeStyle = `rgba(220,240,255,${0.1 + 0.18 * lit})`
          g.lineWidth = 1
          g.beginPath()
          for (let k = s.length - 18; k < s.length; k += 6) {
            projTo(s[k], s[k + 1], s[k + 2], cr, sr)
            const px = out[0], py = out[1]
            projTo(s[k + 3], s[k + 4], s[k + 5], cr, sr)
            g.moveTo(px, py)
            g.lineTo(out[0], out[1])
          }
          g.stroke()
        }
        // lights
        for (const L of b.lights) {
          const p = proj(L.p[0], L.p[1], L.p[2], cr, sr)
          const tw = lightsOn ? (reduce ? 0.85 : 0.55 + 0.45 * Math.sin(time * 2.2 + L.ph)) : 0.12
          const size = (lightsOn ? 15 : 6) * (0.8 + 0.4 * (p[2] + 1) / 2)
          g.globalCompositeOperation = lightsOn ? "lighter" : "source-over"
          g.globalAlpha = tw
          g.drawImage(sprites[L.c], p[0] - size / 2, p[1] - size / 2, size, size)
          g.globalAlpha = 1
          g.globalCompositeOperation = "source-over"
        }
      }

      // star
      const sp0 = proj(0, 2.0, 0, cr, sr)
      const pulse = lightsOn ? 0.85 + (reduce ? 0 : 0.15 * Math.sin(time * 2.4)) : 0.3
      g.globalCompositeOperation = lightsOn ? "lighter" : "source-over"
      g.globalAlpha = pulse
      g.drawImage(sprites[1], sp0[0] - 24, sp0[1] - 24, 48, 48)
      g.globalAlpha = 1
      g.globalCompositeOperation = "source-over"
      g.fillStyle = lightsOn ? "#ffe08a" : "#8a7b4a"
      g.beginPath()
      const spin = Math.cos(rot * 1.5) * 0.55 + 0.45 // star "turns" with the tree
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 ? 4.2 : 10
        const aa = -Math.PI / 2 + (i * Math.PI) / 5
        const px = sp0[0] + Math.cos(aa) * rr * (0.55 + 0.45 * spin)
        const py = sp0[1] + 1 + Math.sin(aa) * rr
        if (i) g.lineTo(px, py)
        else g.moveTo(px, py)
      }
      g.closePath()
      g.fill()

      raf = requestAnimationFrame(frame)
    }

    const start = () => {
      cancelAnimationFrame(raf)
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    start()

    const onVis = () => (document.hidden ? cancelAnimationFrame(raf) : start())
    document.addEventListener("visibilitychange", onVis)

    const down = (e: PointerEvent) => {
      dragging = true
      moved = 0
      lastX = e.clientX
      button.setPointerCapture?.(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!dragging) return
      const dx = e.clientX - lastX
      lastX = e.clientX
      moved += Math.abs(dx)
      rot += dx * 0.012
      vel = dx * 0.012 * 60 * 0.5
    }
    const up = () => {
      if (dragging && moved < 5) {
        lightsOn = !lightsOn
        button.setAttribute("aria-pressed", String(!lightsOn))
      }
      dragging = false
    }
    button.addEventListener("pointerdown", down)
    button.addEventListener("pointermove", move)
    button.addEventListener("pointerup", up)
    button.addEventListener("pointercancel", up)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      document.removeEventListener("visibilitychange", onVis)
      button.removeEventListener("pointerdown", down)
      button.removeEventListener("pointermove", move)
      button.removeEventListener("pointerup", up)
      button.removeEventListener("pointercancel", up)
    }
  }, [])

  return (
    <>
      <style>{`
        .xt{position:fixed;left:10px;bottom:6px;z-index:40;width:200px;padding:0;border:0;background:transparent;cursor:grab;touch-action:pan-y;-webkit-tap-highlight-color:transparent;user-select:none}
        .xt:active{cursor:grabbing}
        .xt canvas{display:block;width:100%;height:auto;pointer-events:none}
        .xt:focus-visible{outline:2px solid var(--site-accent);outline-offset:2px;border-radius:12px}
        @media (max-width:640px){.xt{width:130px;left:4px;bottom:4px}}
        @media print{.xt{display:none}}
      `}</style>
      <button ref={btn} type="button" className="xt" data-nosfx aria-label="3D Christmas tree — drag to spin, click to toggle the lights" title="Merry Christmas 🎄 (drag to spin, click for lights)">
        <canvas ref={cv} style={{ aspectRatio: `${W} / ${H}` }} />
      </button>
    </>
  )
}

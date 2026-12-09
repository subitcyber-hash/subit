"use client"

import { useEffect, useRef } from "react"

// Two-image hero with a LIQUID reveal: the dark artwork is the base; a second image (the praying swordsman in the forest)
// shows through a gooey metaball that follows the cursor — a head blob plus a chain of lagging droplets that merge,
// stretch and split like liquid. Swap REVEAL_IMG to change the hidden picture.
//
// How it's cheap: only the small box around the blobs is computed each frame (metaball field on a half-res grid → alpha
// mask → the image is painted through it with "source-in"). Idle = no frames at all. Mouse devices only.

const REVEAL_IMG = "/hero-reveal.webp"
const R = 118 // head blob radius (px)
const RADII = [1, 0.84, 0.7, 0.57, 0.45, 0.34] // head → tail droplets (× R)
const FOLLOW = [0.22, 0.2, 0.17, 0.15, 0.13, 0.11] // how tightly each blob chases the one before it
const LS = 0.5 // mask resolution (0.5 = half)

export function HeroReveal() {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return
    const el = wrap.current, canvas = cv.current
    const sec = el?.closest("section")
    if (!el || !canvas || !sec) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const g = ctx
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const img = new Image()
    img.src = REVEAL_IMG
    let ready = false
    img.onload = () => (ready = true)

    let W = 1, H = 1
    const size = () => {
      const r = el.getBoundingClientRect()
      W = Math.max(1, Math.round(r.width))
      H = Math.max(1, Math.round(r.height))
      canvas.width = W
      canvas.height = H
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(el)

    // offscreen low-res mask
    const mc = document.createElement("canvas")
    const mg = mc.getContext("2d")!
    let md: ImageData | null = null

    const N = RADII.length
    const px = new Float32Array(N), py = new Float32Array(N)
    let tx = -999, ty = -999
    let s = 0 // overall size 0..1 (grows on enter, shrinks on leave)
    let target = 0
    let raf = 0
    let have = false

    const frame = () => {
      raf = 0
      // size easing
      s += (target - s) * (reduce ? 1 : 0.14)
      if (Math.abs(target - s) < 0.01) s = target
      // chain: head chases pointer, each droplet chases the previous one
      let ax = tx, ay = ty
      let moving = false
      for (let i = 0; i < N; i++) {
        const k = reduce ? 1 : FOLLOW[i]
        px[i] += (ax - px[i]) * k
        py[i] += (ay - py[i]) * k
        if (Math.abs(ax - px[i]) > 0.4 || Math.abs(ay - py[i]) > 0.4) moving = true
        ax = px[i]
        ay = py[i]
      }
      g.clearRect(0, 0, W, H)
      if (s > 0.01 && ready) draw()
      if (moving || s !== target) raf = requestAnimationFrame(frame)
    }

    const draw = () => {
      const t = performance.now() / 1000
      // each blob's current radius (with a slow "breathing" wobble)
      const rr: number[] = []
      for (let i = 0; i < N; i++) rr.push(R * RADII[i] * s * (reduce ? 1 : 1 + 0.06 * Math.sin(t * 2.4 + i * 1.3)))
      // bounding box of everything that can be visible
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
      for (let i = 0; i < N; i++) {
        const m = rr[i] * 2.6
        x0 = Math.min(x0, px[i] - m); y0 = Math.min(y0, py[i] - m)
        x1 = Math.max(x1, px[i] + m); y1 = Math.max(y1, py[i] + m)
      }
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0))
      x1 = Math.min(W, Math.ceil(x1)); y1 = Math.min(H, Math.ceil(y1))
      const bw = x1 - x0, bh = y1 - y0
      if (bw < 4 || bh < 4) return
      const mw = Math.max(2, Math.ceil(bw * LS)), mh = Math.max(2, Math.ceil(bh * LS))
      if (mc.width !== mw || mc.height !== mh || !md) {
        mc.width = mw
        mc.height = mh
        md = mg.createImageData(mw, mh)
      }
      const d = md.data
      const inv = 1 / LS
      const r2 = rr.map((r) => r * r)
      // metaball field: Σ r²/d²  — inside where it passes 1, with a soft edge for anti-aliasing
      for (let j = 0; j < mh; j++) {
        const wy = y0 + (j + 0.5) * inv
        for (let i = 0; i < mw; i++) {
          const wx = x0 + (i + 0.5) * inv
          let f = 0
          for (let k = 0; k < N; k++) {
            const dx = wx - px[k], dy = wy - py[k]
            f += r2[k] / (dx * dx + dy * dy + 1)
          }
          const a = (f - 0.92) / 0.2
          const o = (j * mw + i) * 4
          d[o] = d[o + 1] = d[o + 2] = 255
          d[o + 3] = a <= 0 ? 0 : a >= 1 ? 255 : (a * 255) | 0
        }
      }
      mg.putImageData(md, 0, 0)

      // paint: mask first, then the image only where the mask is opaque
      g.imageSmoothingEnabled = true
      g.imageSmoothingQuality = "high"
      g.globalCompositeOperation = "source-over"
      g.drawImage(mc, 0, 0, mw, mh, x0, y0, bw, bh)
      g.globalCompositeOperation = "source-in"
      // image as "cover" over the whole hero, only the box's part is drawn
      const iw = img.naturalWidth, ih = img.naturalHeight
      const sc = Math.max(W / iw, H / ih)
      const ox = (W - iw * sc) / 2, oy = (H - ih * sc) / 2
      g.drawImage(img, (x0 - ox) / sc, (y0 - oy) / sc, bw / sc, bh / sc, x0, y0, bw, bh)
      // slight tint so white title text stays readable, plus a glassy lighter rim (inner top-left shine)
      g.globalCompositeOperation = "source-atop"
      g.fillStyle = "rgba(0,0,0,0.2)"
      g.fillRect(x0, y0, bw, bh)
      g.globalCompositeOperation = "source-over"
    }

    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom
      if (!inside) {
        target = 0
        return kick()
      }
      tx = e.clientX - r.left
      ty = e.clientY - r.top
      if (!have || target === 0) {
        // (re)start from the pointer so the liquid doesn't fly in from the last place it was
        for (let i = 0; i < N; i++) {
          px[i] = tx
          py[i] = ty
        }
        have = true
      }
      target = 1
      kick()
    }
    const off = () => {
      target = 0
      kick()
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", off)
    window.addEventListener("blur", off)
    return () => {
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", off)
      window.removeEventListener("blur", off)
      ro.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div ref={wrap} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={cv} className="absolute inset-0 h-full w-full" />
    </div>
  )
}

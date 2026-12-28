"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js"
import { buildHouse, buildDecor, type HouseApi, type DecorApi } from "@/components/workshop-house"
import { loadModels } from "@/components/workshop-models"

// Full-site 3D background: Subit's workshop. One warm room with a station for everything he makes —
// coding bench, web-design desk, video-editing desk, graphic-design drafting table — plus a pegboard of tools,
// a wall of finished work, and a shelf for "about me". Everything is procedural (boxes, cylinders, canvas textures),
// so there are no model downloads. The camera is driven by page scroll: it floats between the stations while the
// "What I make" section is pinned, turns to the shelf for About, and pulls back to the wall of work for Projects.
// The cursor carries a warm lantern around the room; click flickers the lamps. Pauses when hidden or covered by the
// light panel, trims lights/pixel-ratio on phones, and renders a still frame for reduced-motion visitors.

type Pose = { pos: THREE.Vector3; tgt: THREE.Vector3 }
type Anchor = { y: number; pos: THREE.Vector3; tgt: THREE.Vector3 }

const STATION_X = [-9, -3, 3, 9]
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number) => {
  const t = clamp01(v)
  return t * t * (3 - 2 * t)
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const g = c.getContext("2d")!
  draw(g, w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return { c, g, t }
}

function rnd(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

export const FOCUS_LABELS: Record<string, string> = {
  coding: "Coding bench",
  webdesign: "Web design desk",
  video: "Video editing desk",
  graphic: "Graphic design table",
  about: "The shelf · About me",
  work: "Wall of work",
  socials: "Pinboard · Socials",
  terminal: "Laptop · Terminal",
  contact: "Mailbox · Contact",
  favorites: "TV · My favourites",
}
const SKILLS = ["coding", "webdesign", "video", "graphic"]

export function WorkshopScene({ focus, onPick, onTour }: { focus: string; onPick: (k: string) => void; onTour?: (u: number) => void }) {
  const host = useRef<HTMLDivElement>(null)
  const focusRef = useRef(focus)
  const pickRef = useRef(onPick)
  const kickRef = useRef<() => void>(() => {})
  const tourRef = useRef(onTour)
  useEffect(() => {
    tourRef.current = onTour
  }, [onTour])
  useEffect(() => {
    focusRef.current = focus
    kickRef.current()
  }, [focus])
  useEffect(() => {
    pickRef.current = onPick
  }, [onPick])

  useEffect(() => {
    const el = host.current
    if (!el) return
    let dead = false
    let cleanup = () => {}

    let started = false
    const boot = () => {
      if (dead || started) return
      started = true
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const coarse = window.matchMedia("(pointer: coarse)").matches
      let narrow = window.innerWidth < 760

      const renderer = new THREE.WebGLRenderer({ antialias: !coarse, alpha: false, powerPreference: "high-performance" })
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75))
      renderer.setSize(window.innerWidth, window.innerHeight)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.15
      renderer.setClearColor(0x070b18)
      el.prepend(renderer.domElement)

      const scene = new THREE.Scene()
      scene.fog = new THREE.Fog(0x0a1020, 90, 230)
      const camera = new THREE.PerspectiveCamera(narrow ? 66 : 50, window.innerWidth / window.innerHeight, 0.1, 500)

      // ---------- materials ----------
      const mats = new Map<string, THREE.MeshStandardMaterial>()
      const M = (color: number | string, rough = 0.8, metal = 0, emissive?: number | string, ei = 1) => {
        const key = `${color}|${rough}|${metal}|${emissive ?? ""}|${ei}`
        let m = mats.get(key)
        if (!m) {
          m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
          if (emissive !== undefined) {
            m.emissive = new THREE.Color(emissive)
            m.emissiveIntensity = ei
          }
          mats.set(key, m)
        }
        return m
      }
      const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
        const m = new THREE.Mesh(geo, mat)
        m.position.set(x, y, z)
        parent.add(m)
        return m
      }
      const box = (parent: THREE.Object3D, w: number, h: number, d: number, mat: THREE.Material, x = 0, y = 0, z = 0) =>
        add(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z)
      const cyl = (parent: THREE.Object3D, rt: number, rb: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 16) =>
        add(parent, new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z)

      // ---------- procedural textures ----------
      const floorT = canvasTex(512, 512, (g, w, h) => {
        const pw = 64
        for (let i = 0; i < w / pw; i++) {
          const l = 30 + rnd(i + 3) * 14
          g.fillStyle = `hsl(28 ${38 + rnd(i) * 12}% ${l}%)`
          g.fillRect(i * pw, 0, pw, h)
          for (let k = 0; k < 40; k++) {
            g.strokeStyle = `rgba(20,10,0,${0.05 + rnd(i * 50 + k) * 0.08})`
            g.lineWidth = 1
            const x = i * pw + rnd(i * 91 + k * 3) * pw
            g.beginPath()
            g.moveTo(x, 0)
            g.bezierCurveTo(x + 6, h * 0.3, x - 6, h * 0.7, x + 2, h)
            g.stroke()
          }
          for (let j = 0; j < 3; j++) {
            const y = ((i * 173 + j * 211) % 8) * 64 + 20
            g.fillStyle = "rgba(0,0,0,.55)"
            g.fillRect(i * pw, y, pw, 2)
          }
          g.fillStyle = "rgba(0,0,0,.6)"
          g.fillRect(i * pw, 0, 2, h)
        }
      })
      floorT.t.wrapS = floorT.t.wrapT = THREE.RepeatWrapping
      floorT.t.repeat.set(8, 6)

      const pegT = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = "#6b543f"
        g.fillRect(0, 0, w, h)
        g.fillStyle = "rgba(15,8,2,.8)"
        for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) {
          g.beginPath()
          g.arc(x, y, 2.2, 0, 6.3)
          g.fill()
        }
      })

      const wallT = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = "#54463a"
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 1200; i++) {
          g.fillStyle = `rgba(${rnd(i) > 0.5 ? "255,235,210" : "0,0,0"},${rnd(i + 9) * 0.045})`
          g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2 + rnd(i + 5) * 6, 1 + rnd(i + 7) * 3)
        }
      })
      wallT.t.wrapS = wallT.t.wrapT = THREE.RepeatWrapping
      wallT.t.repeat.set(6, 2)

      const rugT = canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = "#5c2a24"
        g.fillRect(0, 0, w, h)
        g.strokeStyle = "#d9b27a"
        g.lineWidth = 6
        g.strokeRect(14, 14, w - 28, h - 28)
        g.strokeStyle = "#8c4a3a"
        g.lineWidth = 3
        for (let i = 0; i < 5; i++) g.strokeRect(34 + i * 10, 34 + i * 10, w - 68 - i * 20, h - 68 - i * 20)
        g.fillStyle = "#d9b27a"
        g.beginPath()
        g.moveTo(w / 2, h / 2 - 34)
        g.lineTo(w / 2 + 34, h / 2)
        g.lineTo(w / 2, h / 2 + 34)
        g.lineTo(w / 2 - 34, h / 2)
        g.fill()
      })

      let accent = "#9cc9ff"
      const readAccent = () => {
        const a = getComputedStyle(document.documentElement).getPropertyValue("--site-accent").trim()
        if (a) accent = a
      }
      readAccent()

      // dynamic screens (redrawn ~10 fps)
      const codeS = canvasTex(512, 320, () => {})
      const webS = canvasTex(512, 320, () => {})
      const vidS = canvasTex(640, 260, () => {})
      const palS = canvasTex(320, 200, () => {})
      const paperS = canvasTex(320, 240, (g, w, h) => {
        g.fillStyle = "#e9e2d2"
        g.fillRect(0, 0, w, h)
        g.strokeStyle = "rgba(60,90,140,.35)"
        g.lineWidth = 1
        for (let x = 0; x < w; x += 20) {
          g.beginPath()
          g.moveTo(x, 0)
          g.lineTo(x, h)
          g.stroke()
        }
        for (let y = 0; y < h; y += 20) {
          g.beginPath()
          g.moveTo(0, y)
          g.lineTo(w, y)
          g.stroke()
        }
        g.strokeStyle = "#2a2a2a"
        g.lineWidth = 3
        g.strokeRect(60, 50, 120, 120)
        g.beginPath()
        g.arc(220, 110, 50, 0, 6.3)
        g.stroke()
        g.beginPath()
        g.moveTo(60, 50)
        g.lineTo(120, 20)
        g.lineTo(180, 50)
        g.stroke()
      })

      const extraTex: ReturnType<typeof canvasTex>[] = []
      const palette = ["#ff5d5d", "#ffb35c", "#ffe066", "#6be39a", "#6bc6ff", "#b48cff"]
      const uiS = canvasTex(320, 512, (g, w, h) => {
        g.fillStyle = "#0f1014"
        g.fillRect(0, 0, w, h)
        g.fillStyle = "#1b1d24"
        g.fillRect(0, 0, w, 40)
        g.fillStyle = "#f2f2f2"
        g.fillRect(16, 16, 60, 8)
        for (let i = 0; i < 3; i++) g.fillRect(200 + i * 34, 17, 22, 6)
        const gr = g.createLinearGradient(16, 60, w - 16, 220)
        gr.addColorStop(0, "#ff7ab0")
        gr.addColorStop(1, "#6b4cff")
        g.fillStyle = gr
        g.fillRect(16, 60, w - 32, 170)
        g.fillStyle = "rgba(255,255,255,.95)"
        g.fillRect(34, 92, 170, 20)
        g.fillRect(34, 124, 120, 10)
        g.fillStyle = "#0b0b0b"
        g.fillRect(34, 164, 90, 28)
        for (let i = 0; i < 4; i++) {
          g.fillStyle = "#1b1d24"
          g.fillRect(16, 250 + i * 62, w - 32, 54)
          g.fillStyle = palette[i]
          g.fillRect(26, 260 + i * 62, 34, 34)
          g.fillStyle = "#e8e8ec"
          g.fillRect(74, 264 + i * 62, 130, 9)
          g.fillStyle = "#59606d"
          g.fillRect(74, 282 + i * 62, 180, 6)
        }
      })
      const drawCode = (t: number) => {
        const { g, c } = codeS
        g.fillStyle = "#0d1117"
        g.fillRect(0, 0, c.width, c.height)
        g.fillStyle = "#161b22"
        g.fillRect(0, 0, c.width, 26)
        for (let i = 0; i < 3; i++) {
          g.fillStyle = ["#ff5f56", "#ffbd2e", "#27c93f"][i]
          g.beginPath()
          g.arc(16 + i * 18, 13, 5, 0, 6.3)
          g.fill()
        }
        const off = t * 26
        const first = Math.floor(off / 18)
        const cols = [accent, "#ff7b72", "#a5d6ff", "#d2a8ff", "#7ee787", "#8b949e"]
        for (let k = 0; k < 19; k++) {
          const idx = first + k
          const y = 40 + k * 18 - (off % 18)
          g.fillStyle = "#3d444d"
          g.font = "11px monospace"
          g.fillText(String(idx % 99), 8, y + 10)
          let x = 40 + (Math.floor(rnd(idx * 3.1) * 4)) * 18
          const n = 2 + Math.floor(rnd(idx * 7.7) * 4)
          for (let s = 0; s < n; s++) {
            const w = 24 + rnd(idx * 11 + s) * 90
            g.fillStyle = cols[Math.floor(rnd(idx * 5 + s * 13) * cols.length)]
            g.globalAlpha = 0.9
            g.fillRect(x, y, w, 8)
            x += w + 10
          }
          g.globalAlpha = 1
        }
        codeS.t.needsUpdate = true
      }
      const drawWeb = (t: number) => {
        const { g, c } = webS
        g.fillStyle = "#101216"
        g.fillRect(0, 0, c.width, c.height)
        g.fillStyle = "#1b1e24"
        g.fillRect(0, 0, c.width, 26)
        g.fillStyle = "#2a2e36"
        g.fillRect(60, 6, 240, 14)
        g.fillStyle = "#e9e9e9"
        g.fillRect(24, 44, 70, 8)
        for (let i = 0; i < 4; i++) g.fillRect(330 + i * 42, 46, 30, 5)
        const gr = g.createLinearGradient(24, 70, 488, 170)
        gr.addColorStop(0, accent)
        gr.addColorStop(1, "#6b4cff")
        g.fillStyle = gr
        g.fillRect(24, 70, 464, 100)
        g.fillStyle = "rgba(255,255,255,.9)"
        g.fillRect(44, 92, 190, 14)
        g.fillRect(44, 116, 130, 8)
        g.fillStyle = "#0b0b0b"
        g.fillRect(44, 140, 70, 18)
        const hi = Math.floor(t * 0.8) % 3
        for (let i = 0; i < 3; i++) {
          g.fillStyle = i === hi ? "#2d3340" : "#1b1e24"
          g.fillRect(24 + i * 158, 190, 148, 100)
          g.fillStyle = i === hi ? accent : "#444b57"
          g.fillRect(34 + i * 158, 202, 60, 8)
          g.fillStyle = "#59606d"
          g.fillRect(34 + i * 158, 220, 120, 5)
          g.fillRect(34 + i * 158, 232, 90, 5)
        }
        const cx = 60 + ((Math.sin(t * 0.9) + 1) / 2) * 380
        const cy = 90 + ((Math.cos(t * 0.7) + 1) / 2) * 180
        g.fillStyle = "#fff"
        g.beginPath()
        g.moveTo(cx, cy)
        g.lineTo(cx + 12, cy + 12)
        g.lineTo(cx + 5, cy + 13)
        g.lineTo(cx, cy + 21)
        g.fill()
        webS.t.needsUpdate = true
      }
      const drawVid = (t: number) => {
        const { g, c } = vidS
        g.fillStyle = "#0b0c10"
        g.fillRect(0, 0, c.width, c.height)
        g.fillStyle = "#1a1d24"
        g.fillRect(14, 12, 220, 120)
        const ph = (t * 0.25) % 1
        const gg = g.createRadialGradient(124, 72, 6, 124, 72, 100)
        gg.addColorStop(0, `hsl(${(t * 30) % 360} 70% 55%)`)
        gg.addColorStop(1, "#1a1d24")
        g.fillStyle = gg
        g.fillRect(14, 12, 220, 120)
        for (let i = 0; i < 8; i++) {
          g.fillStyle = "#2c303a"
          g.fillRect(260 + (i % 4) * 90, 14 + Math.floor(i / 4) * 56, 82, 48)
        }
        for (let tr = 0; tr < 3; tr++) {
          let x = 14
          let k = 0
          while (x < c.width - 20) {
            const w = 40 + rnd(tr * 17 + k * 3.3) * 110
            g.fillStyle = tr === 2 ? "#3ddc97" : palette[(tr * 2 + k) % palette.length]
            g.globalAlpha = 0.85
            g.fillRect(x, 150 + tr * 30, Math.min(w, c.width - 14 - x), 24)
            g.globalAlpha = 1
            x += w + 4
            k++
          }
        }
        const px = 14 + ph * (c.width - 28)
        g.fillStyle = "#fff"
        g.fillRect(px, 140, 2, 110)
        g.fillRect(px - 5, 138, 12, 6)
        vidS.t.needsUpdate = true
      }
      const drawPal = (t: number) => {
        const { g, c } = palS
        g.fillStyle = "#eef0f6"
        g.fillRect(0, 0, c.width, c.height)
        const hg = g.createLinearGradient(0, 0, c.width, 0)
        hg.addColorStop(0, "#7d2ae8")
        hg.addColorStop(1, "#00c4cc")
        g.fillStyle = hg
        g.fillRect(0, 0, c.width, 26)
        g.fillStyle = "#fff"
        g.fillRect(12, 9, 54, 8)
        g.fillStyle = "#fff"
        g.fillRect(0, 26, 36, c.height)
        for (let i = 0; i < 5; i++) {
          g.fillStyle = i === Math.floor(t * 0.5) % 5 ? "#7d2ae8" : "#c9ced9"
          g.fillRect(8, 40 + i * 28, 20, 18)
        }
        g.fillStyle = "#fff"
        g.fillRect(56, 40, 190, 140)
        const pg = g.createLinearGradient(56, 40, 246, 180)
        pg.addColorStop(0, "#ff7ab0")
        pg.addColorStop(1, "#ffb35c")
        g.fillStyle = pg
        g.fillRect(64, 48, 174, 124)
        g.fillStyle = "#fff"
        g.fillRect(78, 70, 120, 14)
        g.fillRect(78, 92, 80, 8)
        g.beginPath()
        g.arc(190, 130, 26, 0, 6.3)
        g.fill()
        palette.forEach((col, i) => {
          g.fillStyle = col
          g.beginPath()
          g.arc(268 + (i % 2) * 20, 52 + Math.floor(i / 2) * 22, 8, 0, 6.3)
          g.fill()
        })
        palS.t.needsUpdate = true
      }
      const drawAll = (t: number) => {
        drawCode(t)
        drawWeb(t)
        drawVid(t)
        drawPal(t)
      }
      drawAll(0)

      const screenMat = (tex: THREE.Texture) => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, color: 0xdddddd })

      const glowTex = canvasTex(128, 128, (g, w, h) => {
        const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
        r.addColorStop(0, "rgba(255,255,255,1)")
        r.addColorStop(0.35, "rgba(255,255,255,.35)")
        r.addColorStop(1, "rgba(255,255,255,0)")
        g.fillStyle = r
        g.fillRect(0, 0, w, h)
      }).t

      // ---------- room + house ----------
      const room = new THREE.Group()
      scene.add(room)
      let houseApi: HouseApi = null as unknown as HouseApi
      houseApi = buildHouse({
        scene,
        room,
        M,
        box,
        cyl,
        add,
        canvasTex,
        rnd,
        palette,
        accent,
        glowTex,
        coarse,
        maps: { floor: floorT.t, wall: wallT.t, rug: rugT.t },
        track: (t) => extraTex.push(t),
      })

      // ---------- pegboards with tools ----------
      const steel = M(0xbfc3c9, 0.35, 0.8)
      const wood = M(0x9a6b3f, 0.7)
      const ledMats: THREE.MeshStandardMaterial[] = []
      const peg = (x: number, variant: number) => {
        const g = new THREE.Group()
        g.position.set(x, 4.0, -6.9)
        room.add(g)
        add(g, new THREE.PlaneGeometry(2.7, 3.2), new THREE.MeshStandardMaterial({ map: pegT.t, roughness: 0.9 }), 0, 0, 0.02)
        const led = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: new THREE.Color(accent), emissiveIntensity: 1.6 })
        ledMats.push(led)
        box(g, 2.7, 0.05, 0.08, led, 0, -1.62, 0.07)
        // hammer
        const hm = new THREE.Group()
        hm.position.set(-0.7, 0.7, 0.12)
        hm.rotation.z = 0.25 * (variant - 1)
        box(hm, 0.12, 1.1, 0.12, wood, 0, 0, 0)
        box(hm, 0.55, 0.22, 0.2, steel, 0, 0.52, 0)
        g.add(hm)
        // wrench
        const wr = new THREE.Group()
        wr.position.set(0.1, 0.55, 0.12)
        wr.rotation.z = -0.15
        box(wr, 0.14, 1.2, 0.06, steel, 0, 0, 0)
        add(wr, new THREE.TorusGeometry(0.17, 0.05, 8, 14), steel, 0, 0.62, 0)
        g.add(wr)
        // screwdrivers
        for (let i = 0; i < 3; i++) {
          const sd = new THREE.Group()
          sd.position.set(0.75 + i * 0.2, 0.7, 0.12)
          cyl(sd, 0.07, 0.07, 0.5, M(palette[(i + variant) % 6], 0.6), 0, 0.25, 0)
          cyl(sd, 0.02, 0.02, 0.55, steel, 0, -0.27, 0)
          g.add(sd)
        }
        // tape measure + ruler + saw
        const tp = cyl(g, 0.28, 0.28, 0.16, M(0xffc933, 0.5), -0.6, -0.55, 0.12, 20)
        tp.rotation.x = Math.PI / 2
        box(g, 1.7, 0.12, 0.03, M(0xe8d8a6, 0.6), 0.35, -0.55, 0.1)
        const saw = box(g, 1.3, 0.28, 0.02, steel, 0.1, -1.15, 0.1)
        saw.rotation.z = 0.06
        box(g, 0.28, 0.3, 0.08, wood, -0.62, -1.15, 0.1)
      }
      peg(-6, 0)
      peg(0, 1)
      peg(6, 2)

      // ---------- frames: wall of work ----------
      const loader = new THREE.TextureLoader()
      const frameTexs: THREE.Texture[] = []
      const frame = (x: number, y: number, z: number, w: number, h: number, src: string, rotY = 0, key = "work") => {
        const g = new THREE.Group()
        g.userData.focus = key
        g.position.set(x, y, z)
        g.rotation.y = rotY
        room.add(g)
        box(g, w + 0.3, h + 0.3, 0.12, M(0x1b130d, 0.5), 0, 0, 0)
        box(g, w + 0.12, h + 0.12, 0.14, M(0xc9a35e, 0.4, 0.5), 0, 0, -0.005)
        const mat = new THREE.MeshBasicMaterial({ color: 0xcfcfcf, toneMapped: false })
        const pl = add(g, new THREE.PlaneGeometry(w, h), mat, 0, 0, 0.08)
        loader.load(src, (tx) => {
          if (dead) return
          tx.colorSpace = THREE.SRGBColorSpace
          tx.anisotropy = 4
          const ia = tx.image.width / tx.image.height
          const pa = w / h
          if (ia > pa) {
            tx.repeat.set(pa / ia, 1)
            tx.offset.set((1 - pa / ia) / 2, 0)
          } else {
            tx.repeat.set(1, ia / pa)
            tx.offset.set(0, (1 - ia / pa) / 2)
          }
          mat.map = tx
          mat.needsUpdate = true
          frameTexs.push(tx)
        })
        void pl
        return g
      }
      frame(-6, 7.4, -6.9, 3.6, 2.25, "/vexora-site.webp")
      frame(0, 7.4, -6.9, 3.6, 2.25, "/noire-preview.webp")
      frame(6, 7.4, -6.9, 3.6, 2.25, "/hero-bg-1920.webp")

      // ---------- stations ----------
      const stLights: THREE.PointLight[] = []
      const deskTop = M(0x8a6240, 0.6)
      const deskLeg = M(0x2a1d14, 0.7)
      const black = M(0x111214, 0.4, 0.3)
      const chairMat = M(0x2b2b30, 0.7)

      const desk = (g: THREE.Group, w = 4.6) => {
        const d = new THREE.Group()
        g.add(d)
        g.userData.procDesk = d
        box(d, w, 0.2, 2.2, deskTop, 0, 2.4, 0)
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(d, 0.18, 2.3, 0.18, deskLeg, sx * (w / 2 - 0.15), 1.15, sz * 0.95)
        box(d, w - 0.3, 1.1, 0.08, deskLeg, 0, 1.6, -0.98)
      }
      const chair = (g: THREE.Group) => {
        const c = new THREE.Group()
        c.position.set(2.85, 0, 0.7)
        c.rotation.y = -0.55
        c.scale.setScalar(0.88)
        g.add(c)
        g.userData.procChair = c
        const red = M(0xc0262b, 0.55)
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * 6.28
          const arm = box(c, 0.1, 0.08, 0.75, chairMat, Math.cos(a) * 0.38, 0.22, Math.sin(a) * 0.38)
          arm.rotation.y = -a + Math.PI / 2
          cyl(c, 0.07, 0.07, 0.14, black, Math.cos(a) * 0.72, 0.07, Math.sin(a) * 0.72, 8)
        }
        cyl(c, 0.08, 0.08, 1.1, black, 0, 0.8, 0, 8)
        box(c, 1.5, 0.3, 1.4, chairMat, 0, 1.4, 0)
        box(c, 1.5, 0.08, 0.2, red, 0, 1.58, -0.5)
        const back = box(c, 1.45, 2.3, 0.34, chairMat, 0, 2.75, 0.62)
        back.rotation.x = -0.12
        for (const sx of [-1, 1]) {
          box(c, 0.28, 1.5, 0.4, chairMat, sx * 0.78, 2.5, 0.55).rotation.x = -0.12
          box(c, 0.18, 0.1, 0.9, black, sx * 0.9, 2.0, -0.1)
        }
        box(c, 0.5, 2.0, 0.37, red, 0, 2.75, 0.55).rotation.x = -0.12
        box(c, 0.7, 0.45, 0.22, red, 0, 3.95, 0.62).rotation.x = -0.12
      }
      const monitor = (g: THREE.Group, w: number, h: number, tex: THREE.Texture, x = 0, rotY = 0, zOff = -0.4) => {
        const m = new THREE.Group()
        m.position.set(x, 2.5, zOff)
        m.rotation.y = rotY
        g.add(m)
        box(m, 0.8, 0.06, 0.5, black, 0, 0.03, 0)
        box(m, 0.14, 0.85, 0.12, black, 0, 0.45, -0.05)
        box(m, w + 0.14, h + 0.14, 0.12, black, 0, 0.9 + h / 2, 0)
        add(m, new THREE.PlaneGeometry(w, h), screenMat(tex), 0, 0.9 + h / 2, 0.07)
      }
      const keyboard = (g: THREE.Group, x = 0) => {
        const k = new THREE.Group()
        g.add(k)
        g.userData.procKb = k
        g.userData.kbX = x
        box(k, 1.8, 0.07, 0.62, M(0x25272c, 0.5), x, 2.54, 0.55)
        box(k, 0.28, 0.06, 0.42, M(0x25272c, 0.5), x + 1.35, 2.54, 0.55)
      }
      const mug = (g: THREE.Group, x: number, z: number, col: number) => {
        const m = cyl(g, 0.17, 0.15, 0.36, M(col, 0.5), x, 2.68, z, 14)
        const h = add(g, new THREE.TorusGeometry(0.1, 0.03, 6, 10), M(col, 0.5), x + 0.2, 2.68, z)
        void m
        void h
      }
      const lampOnDesk = (g: THREE.Group, x: number, z: number) => {
        cyl(g, 0.3, 0.34, 0.07, black, x, 2.54, z, 14)
        const arm = box(g, 0.06, 1.05, 0.06, black, x, 3.05, z)
        arm.rotation.z = 0.25
        const head = cyl(g, 0.08, 0.32, 0.34, M(0xd4a24a, 0.4, 0.6), x - 0.28, 3.55, z, 14)
        head.rotation.z = 0.5
        add(g, new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe3a6 }), x - 0.36, 3.43, z)
      }
      const hangLamp = (x: number, idx: number) => {
        const g = new THREE.Group()
        g.position.set(x, 0, -5.4)
        room.add(g)
        cyl(g, 0.02, 0.02, 2.6, black, 0, 8.7, 0, 5)
        const shade = cyl(g, 0.25, 0.85, 0.6, M(0x2a2a2a, 0.5, 0.6), 0, 7.2, 0, 20)
        void shade
        add(g, new THREE.SphereGeometry(0.22, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), 0, 7.0, 0)
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffc27a,
            transparent: true,
            opacity: 0.55,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        )
        glow.scale.set(3.4, 3.4, 1)
        glow.position.set(0, 6.9, 0.2)
        g.add(glow)
        const pl = new THREE.PointLight(0xffc98a, 70, 15, 2)
        pl.position.set(0, 6.6, 0.8)
        g.add(pl)
        stLights[idx] = pl
      }

      const stations: THREE.Group[] = STATION_X.map((x) => {
        const g = new THREE.Group()
        g.position.set(x, 0, -5.5)
        room.add(g)
        return g
      })

      // 0 coding
      {
        const g = stations[0]
        desk(g)
        chair(g)
        monitor(g, 3.7, 1.4, codeS.t, 0.1, 0)
        keyboard(g, 0.1)
        mug(g, 1.7, 0.6, 0xe8e2d4)
        lampOnDesk(g, -1.7, 0.45)
        box(g, 0.9, 0.14, 0.65, M(0x274b8f, 0.7), 1.7, 2.57, -0.3)
        box(g, 0.85, 0.14, 0.6, M(0x9b2f2f, 0.7), 1.72, 2.71, -0.3)
      }
      // 1 web design
      {
        const g = stations[1]
        desk(g)
        chair(g)
        monitor(g, 1.5, 2.4, uiS.t, 0.3, 0)
        keyboard(g, 0)
        mug(g, -1.8, 0.6, 0xffb35c)
        const pot = cyl(g, 0.22, 0.17, 0.3, M(0xc86a3a, 0.8), 1.8, 2.65, 0.2, 12)
        void pot
        for (let i = 0; i < 4; i++) add(g, new THREE.SphereGeometry(0.17 + i * 0.01, 8, 8), M(0x2f7a4a, 0.9), 1.8 + (i - 1.5) * 0.07, 2.95 + i * 0.12, 0.2)
        // sticky notes on the wall above
        for (let i = 0; i < 4; i++) {
          const n = add(g, new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshStandardMaterial({ color: palette[(i + 2) % 6], roughness: 1 }), -0.4 + (i % 2) * 0.8, 6.0 + Math.floor(i / 2) * 0.7, -1.4)
          n.rotation.z = (rnd(i + 4) - 0.5) * 0.3
        }
      }
      // 2 video
      {
        const g = stations[2]
        desk(g)
        chair(g)
        monitor(g, 3.7, 1.5, vidS.t, 0, 0)
        keyboard(g, 0)
        for (const sx of [-1, 1]) {
          box(g, 0.55, 1.1, 0.55, M(0x1c1c20, 0.5), sx * 2.0, 3.05, -0.3)
          const cone = cyl(g, 0.17, 0.17, 0.05, M(0x444, 0.4), sx * 2.0, 2.9, -0.01, 14)
          cone.rotation.x = Math.PI / 2
        }
        // mic on boom arm
        cyl(g, 0.05, 0.05, 1.8, black, 1.3, 3.4, -0.7, 8)
        const boom = cyl(g, 0.03, 0.03, 1.5, black, 0.65, 4.3, -0.7, 8)
        boom.rotation.z = Math.PI / 2 - 0.25
        const mic = cyl(g, 0.12, 0.12, 0.5, M(0x303036, 0.4, 0.5), -0.1, 4.0, -0.7, 12)
        mic.rotation.z = 0.3
        // little clapperboard
        box(g, 0.8, 0.5, 0.06, M(0x151515, 0.6), -1.75, 2.8, 0.6).rotation.x = -0.4
      }
      // 3 graphic design: drafting table
      {
        const g = stations[3]
        const legs = M(0x2a1d14, 0.7)
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.16, 2.6, 0.16, legs, sx * 1.9, 1.3, sz * 0.9)
        const tilt = new THREE.Group()
        tilt.position.set(0, 2.85, 0)
        tilt.rotation.x = -0.32
        g.add(tilt)
        box(tilt, 4.2, 0.14, 2.6, M(0xb08a58, 0.55), 0, 0, 0)
        add(tilt, new THREE.PlaneGeometry(2.4, 1.8), new THREE.MeshStandardMaterial({ map: paperS.t, roughness: 0.9 }), -0.5, 0.09, 0.05).rotation.x = -Math.PI / 2
        box(tilt, 0.6, 0.04, 0.4, black, 1.5, 0.09, 0.4)
        chair(g)
        monitor(g, 1.9, 1.15, palS.t, 2.55, -0.45, -0.7)
        const cup = cyl(g, 0.2, 0.17, 0.4, M(0x8aa0b8, 0.5), -1.9, 3.0, -0.6, 12)
        void cup
        for (let i = 0; i < 4; i++) {
          const p = cyl(g, 0.03, 0.03, 0.8, M(palette[i], 0.6), -1.9 + (i - 1.5) * 0.07, 3.45, -0.6, 6)
          p.rotation.z = (i - 1.5) * 0.12
        }
        // paint swatch strips on the wall
        for (let i = 0; i < 6; i++) box(g, 0.28, 1.4, 0.03, M(palette[i], 0.8), -1.1 + i * 0.32 + 4.4, 5.7, -1.45)
      }
      STATION_X.forEach((x, i) => hangLamp(x, i))

      STATION_X.forEach((_, i) => (stations[i].userData.focus = SKILLS[i]))
      // ---------- shelf wall (About) ----------
      {
        const g = new THREE.Group()
        g.userData.focus = "about"
        g.position.set(-15.6, 0, -1)
        room.add(g)
        box(g, 1.3, 2.3, 8, M(0x3a2a1d, 0.6), 0.15, 1.15, 0)
        for (let i = 0; i < 6; i++) box(g, 0.04, 2.1, 0.02, M(0x1b130d), 0.82, 1.15, -3.4 + i * 1.35)
        for (const y of [3.6, 5.4]) box(g, 0.9, 0.14, 8.6, M(0x7a5634, 0.6), 0.25, y, 0)
        let z = -4
        for (let i = 0; i < 18; i++) {
          const h = 0.8 + rnd(i * 3) * 0.55
          const w = 0.16 + rnd(i * 5) * 0.16
          box(g, 0.55, h, w, M(`hsl(${Math.floor(rnd(i) * 40 + (i % 3) * 120)} 40% ${30 + rnd(i + 8) * 16}%)`, 0.8), 0.25, 3.7 + h / 2, z)
          z += w + 0.04
        }
        // trophy
        cyl(g, 0.3, 0.38, 0.16, M(0x3a3a3a, 0.5), 0.25, 5.55, 1.2, 12)
        cyl(g, 0.1, 0.1, 0.5, M(0xd9b13a, 0.3, 0.9), 0.25, 5.9, 1.2, 10)
        cyl(g, 0.4, 0.14, 0.45, M(0xd9b13a, 0.3, 0.9), 0.25, 6.4, 1.2, 14)
        // globe
        cyl(g, 0.3, 0.3, 0.07, black, 0.25, 5.52, 2.6, 12)
        add(g, new THREE.SphereGeometry(0.55, 18, 14), M(0x2e5d8a, 0.5), 0.25, 6.2, 2.6)
        // second shelf: boxes
        for (let i = 0; i < 4; i++) box(g, 0.6, 0.55 + rnd(i) * 0.2, 0.9, M(0xb88a5a, 0.9), 0.25, 5.65 + (0.55 + rnd(i) * 0.2) / 2 - 0.2, -3.6 + i * 1.0)
        // photo frame
        const ph = frame(-15.85, 7.4, -1, 2.2, 2.8, "/profile.jpg", Math.PI / 2, "about")
        void ph
        // string lights
      }
      // right wall: workbench + toolbox + neon sign
      {
        const g = new THREE.Group()
        g.position.set(15.0, 0, 0)
        room.add(g)
        box(g, 1.7, 0.22, 9, M(0x8a6240, 0.6), 0, 2.6, 0)
        for (const sz of [-1, 1]) for (const sx of [-1, 1]) box(g, 0.2, 2.5, 0.2, deskLeg, sx * 0.7, 1.25, sz * 4.2)
        box(g, 0.9, 0.7, 1.7, M(0xb52d28, 0.5, 0.3), 0, 3.0, 1.5)
        box(g, 0.95, 0.06, 1.75, steel, 0, 3.38, 1.5)
        for (let i = 0; i < 4; i++) cyl(g, 0.12, 0.12, 1.6, M(0xe9dfc8, 0.9), -0.2 + i * 0.04, 2.95 + i * 0.1, -2.3 + i * 0.05, 10).rotation.x = Math.PI / 2
      }
      const neon = canvasTex(512, 160, (g, w, h) => {
        g.clearRect(0, 0, w, h)
        g.font = "700 54px 'Arial Narrow', Impact, sans-serif"
        g.textAlign = "center"
        g.textBaseline = "middle"
        g.shadowColor = "#ff8a3d"
        g.shadowBlur = 30
        g.fillStyle = "#ffd2a1"
        g.fillText("OPEN FOR WORK", w / 2, h / 2)
        g.shadowBlur = 12
        g.fillText("OPEN FOR WORK", w / 2, h / 2)
      })
      const sign = add(room, new THREE.PlaneGeometry(3.4, 1.06), new THREE.MeshBasicMaterial({ map: neon.t, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false }), 13, 9.0, -6.9)
      void sign

      // ---------- right wall: laptop (terminal), pinboard (socials), mailbox (contact) ----------
      {
        const lap = new THREE.Group()
        lap.userData.focus = "terminal"
        lap.position.set(15.0, 2.71, -0.7)
        room.add(lap)
        box(lap, 1.0, 0.05, 1.25, M(0x2b2d33, 0.4, 0.6), -0.1, 0.03, 0)
        box(lap, 0.8, 0.02, 0.9, M(0x15161a, 0.6), -0.15, 0.065, 0)
        const lid = new THREE.Group()
        lid.position.set(0.38, 0.05, 0)
        lid.rotation.z = -0.28
        lap.add(lid)
        box(lid, 0.05, 0.85, 1.25, M(0x2b2d33, 0.4, 0.6), 0, 0.43, 0)
        const term = canvasTex(512, 340, (g, w, h) => {
          g.fillStyle = "#0a0f0a"
          g.fillRect(0, 0, w, h)
          g.font = "20px monospace"
          const lines = ["$ whoami", "subit — creative dev & designer", "$ ls skills/", "coding  web-design  video  graphic", "$ cat status.txt", "open for work", "$ _"]
          lines.forEach((l, i) => {
            g.fillStyle = l.startsWith("$") ? "#7ee787" : "#cfe8cf"
            g.fillText(l, 18, 40 + i * 34)
          })
        })
        extraTex.push(term)
        const scr = add(lid, new THREE.PlaneGeometry(1.15, 0.75), new THREE.MeshBasicMaterial({ map: term.t, toneMapped: false }), -0.03, 0.43, 0)
        scr.rotation.y = -Math.PI / 2

        // pinboard
        const pb = new THREE.Group()
        pb.userData.focus = "socials"
        pb.position.set(15.9, 5.5, 3.4)
        pb.rotation.y = -Math.PI / 2
        room.add(pb)
        const board = canvasTex(512, 360, (g, w, h) => {
          g.fillStyle = "#a47a4c"
          g.fillRect(0, 0, w, h)
          for (let i = 0; i < 900; i++) {
            g.fillStyle = `rgba(${rnd(i) > 0.5 ? "70,40,15" : "230,190,140"},${rnd(i + 3) * 0.18})`
            g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2 + rnd(i + 4) * 3, 2 + rnd(i + 5) * 3)
          }
          const names = ["Instagram", "TikTok", "Discord", "Pinterest", "Telegram", "Facebook"]
          names.forEach((n, i) => {
            const x = 28 + (i % 3) * 160 + rnd(i + 11) * 12
            const y = 36 + Math.floor(i / 3) * 160 + rnd(i + 21) * 10
            g.save()
            g.translate(x + 62, y + 60)
            g.rotate((rnd(i + 31) - 0.5) * 0.14)
            g.fillStyle = "#f3efe6"
            g.fillRect(-62, -60, 124, 120)
            g.fillStyle = palette[i % 6]
            g.fillRect(-62, -60, 124, 62)
            g.fillStyle = "#222"
            g.font = "700 17px sans-serif"
            g.textAlign = "center"
            g.fillText(n, 0, 36)
            g.fillStyle = "#d32f2f"
            g.beginPath()
            g.arc(0, -56, 7, 0, 6.3)
            g.fill()
            g.restore()
          })
        })
        add(pb, new THREE.PlaneGeometry(4.4, 3.1), new THREE.MeshStandardMaterial({ map: board.t, roughness: 0.95 }), 0, 0, 0.02)
        box(pb, 4.6, 0.12, 0.1, M(0x2a1d14, 0.6), 0, 1.6, 0.04)
        box(pb, 4.6, 0.12, 0.1, M(0x2a1d14, 0.6), 0, -1.6, 0.04)
        box(pb, 0.12, 3.3, 0.1, M(0x2a1d14, 0.6), 2.3, 0, 0.04)
        box(pb, 0.12, 3.3, 0.1, M(0x2a1d14, 0.6), -2.3, 0, 0.04)
        extraTex.push(board)

        // mailbox
        const mb = new THREE.Group()
        mb.userData.focus = "contact"
        mb.position.set(15.35, 4.3, -4.6)
        room.add(mb)
        box(mb, 1.0, 0.9, 1.5, M(0xb52d28, 0.45, 0.2), 0, 0, 0)
        const top = cyl(mb, 0.5, 0.5, 1.5, M(0xb52d28, 0.45, 0.2), 0, 0.45, 0, 16)
        top.rotation.x = Math.PI / 2
        box(mb, 0.06, 0.6, 1.0, M(0x111111, 0.5), -0.5, 0.1, 0)
        box(mb, 0.06, 0.4, 0.08, M(0xffd23a, 0.5), -0.05, 0.95, 0.9)
        const env = box(mb, 0.03, 0.5, 0.75, M(0xf3efe6, 0.9), -0.52, 0.25, 0)
        env.rotation.z = 0.12
        box(mb, 0.04, 0.25, 0.6, M(0xb52d28, 0.6), -0.55, 0.12, 0)
      }

      // ---------- workroom decor + desk props ----------
      const decorApi: DecorApi = buildDecor({
        scene,
        room,
        M,
        box,
        cyl,
        add,
        canvasTex,
        rnd,
        palette,
        accent,
        glowTex,
        coarse,
        maps: { floor: floorT.t, wall: wallT.t, rug: rugT.t },
        track: (t) => extraTex.push(t),
        stations,
        leds: ledMats,
      })

      // ---------- shadows (baked once: the room is static) + bloom ----------
      const keySpot = new THREE.SpotLight(0xffe2b8, coarse ? 0 : 90, 42, 1.0, 0.7, 2)
      keySpot.position.set(0, 9.3, 9)
      keySpot.target.position.set(0, 2, -6)
      scene.add(keySpot, keySpot.target)
      const useShadows = !coarse && !reduce
      if (useShadows) {
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = THREE.PCFSoftShadowMap
        renderer.shadowMap.autoUpdate = false
        const ml = houseApi.lights.moon
        ml.castShadow = true
        ml.shadow.mapSize.set(2048, 2048)
        ml.shadow.camera.left = -48
        ml.shadow.camera.right = 48
        ml.shadow.camera.top = 48
        ml.shadow.camera.bottom = -48
        ml.shadow.camera.near = 1
        ml.shadow.camera.far = 170
        ml.shadow.bias = -0.0004
        ml.shadow.normalBias = 0.06
        keySpot.castShadow = true
        keySpot.shadow.mapSize.set(1024, 1024)
        keySpot.shadow.bias = -0.0005
        keySpot.shadow.normalBias = 0.04
        scene.traverse((o) => {
          const m = o as THREE.Mesh
          if (!m.isMesh) return
          const mat = Array.isArray(m.material) ? m.material[0] : m.material
          if (!(mat instanceof THREE.MeshStandardMaterial)) return
          m.receiveShadow = true
          m.castShadow = !(m.geometry instanceof THREE.PlaneGeometry)
        })
        const bake = () => {
          renderer.shadowMap.needsUpdate = true
        }
        bake()
        window.setTimeout(bake, 1500)
        window.setTimeout(bake, 4500)
      }
      let models: ReturnType<typeof loadModels> | null = null
      models = loadModels({
        renderer,
        scene,
        room,
        stations,
        house: houseApi,
        decor: decorApi,
        coarse,
        shadows: useShadows,
        onDone: () => {
          models?.setDay(day)
          if (useShadows) {
            renderer.shadowMap.needsUpdate = true
            window.setTimeout(() => (renderer.shadowMap.needsUpdate = true), 800)
          }
          if (reduce) renderOnce()
        },
      })
      let composer: EffectComposer | null = null
      if (!coarse && !reduce) {
        const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 })
        composer = new EffectComposer(renderer, rt)
        composer.addPass(new RenderPass(scene, camera))
        composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.3, 0.5, 1.1))
        composer.addPass(new OutputPass())
      }
      const draw = () => {
        if (composer) composer.render()
        else renderer.render(scene, camera)
      }

      // ---------- hotspot beacons ----------
      const ringTex = canvasTex(128, 128, (g, w, h) => {
        g.strokeStyle = "rgba(255,255,255,.95)"
        g.lineWidth = 7
        g.beginPath()
        g.arc(w / 2, h / 2, 44, 0, 6.3)
        g.stroke()
        g.fillStyle = "rgba(255,255,255,1)"
        g.beginPath()
        g.arc(w / 2, h / 2, 15, 0, 6.3)
        g.fill()
      }).t
      const beaconPos: Record<string, [number, number, number]> = {
        coding: [-9, 6.0, -4.5],
        webdesign: [-3, 6.0, -4.5],
        video: [3, 6.0, -4.5],
        graphic: [9, 5.7, -4.5],
        about: [-14.6, 7.0, 1.4],
        work: [0, 9.3, -6.2],
        socials: [15.2, 6.9, 3.4],
        terminal: [14.0, 4.5, -0.7],
        contact: [14.9, 5.6, -4.6],
        favorites: [3, -2.6, -5.6],
      }
      const beacons: { key: string; s: THREE.Sprite }[] = []
      Object.entries(beaconPos).forEach(([key, p]) => {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: new THREE.Color(accent), transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }))
        sp.position.set(p[0], p[1], p[2])
        sp.scale.set(0.9, 0.9, 1)
        sp.renderOrder = 20
        sp.userData.focus = key
        scene.add(sp)
        beacons.push({ key, s: sp })
      })

      // ---------- ambient light / dust ----------
      const hemi = new THREE.HemisphereLight(0x9fb4e8, 0x2a2018, 0.7)
      scene.add(hemi)
      const fill = new THREE.DirectionalLight(0x9db8ff, 0.35)
      fill.position.set(-10, 12, 14)
      scene.add(fill)
      const lantern = new THREE.PointLight(0xffb870, coarse ? 0 : 38, 12, 2)
      lantern.position.set(0, 3, 0)
      scene.add(lantern)

      const DUST = coarse ? 90 : 220
      const dustGeo = new THREE.BufferGeometry()
      const dp = new Float32Array(DUST * 3)
      for (let i = 0; i < DUST; i++) {
        dp[i * 3] = (rnd(i) - 0.5) * 30
        dp[i * 3 + 1] = 0.5 + rnd(i + 1) * 8
        dp[i * 3 + 2] = -6 + rnd(i + 2) * 22
      }
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3))
      const dust = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.07, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, map: glowTex })
      )
      scene.add(dust)

      // ---------- camera poses, one per focus key ----------
      const P = (px: number, py: number, pz: number, tx: number, ty: number, tz: number): Pose => ({
        pos: new THREE.Vector3(px, py, pz),
        tgt: new THREE.Vector3(tx, ty, tz),
      })
      const poseCache = new Map<string, Pose>()
      const poseFor = (key: string): Pose => {
        const ck = key + (narrow ? "n" : "d")
        const hit = poseCache.get(ck)
        if (hit) return hit
        const zb = narrow ? 7 : 4.6
        const si = SKILLS.indexOf(key)
        let pose: Pose
        if (si >= 0) pose = P(STATION_X[si] * 0.95, 3.7, zb, STATION_X[si], 3.1, -6)
        else if (key === "favorites") pose = narrow ? P(3, -5.4, 6.5, 3, -6.0, -6.4) : P(3, -5.4, 3.6, 3, -6.0, -6.4)
        else if (key === "about") pose = narrow ? P(-5, 4.6, 8, -16, 4.8, -1) : P(-6.5, 4.6, 4.5, -16, 4.8, -1)
        else if (key === "work") pose = narrow ? P(0, 5.6, 15, 0, 6.2, -6) : P(0, 5.6, 10.5, 0, 6.4, -6)
        else if (key === "socials") pose = narrow ? P(7, 4.8, 11, 16, 5.0, 3.2) : P(9, 4.8, 7.5, 16, 5.0, 3.2)
        else if (key === "terminal") pose = narrow ? P(8, 4.2, 6, 15.2, 3.3, -0.7) : P(9.5, 4.2, 3.2, 15.2, 3.3, -0.7)
        else if (key === "contact") pose = narrow ? P(8, 4.4, 3, 16, 4.4, -4.4) : P(9.5, 4.4, -0.2, 16, 4.4, -4.4)
        else pose = narrow ? P(0, 4.8, 19, 0, 3.4, -6) : P(0, 4.6, 15, 0, 3.4, -6)
        poseCache.set(ck, pose)
        return pose
      }
      const measure = () => {
        narrow = window.innerWidth < 760
      }
      // ---------- the tour: one spline through the house, scroll moves along it ----------
      const WP_KEYS: (string | null)[] = [null, null, "favorites", null, null, null, null, "coding", "webdesign", "video", "graphic", "work", "about", "socials", "terminal", "contact"]
      const WORKROOM = 6
      const N = WP_KEYS.length
      const wpIndex: Record<string, number> = {}
      WP_KEYS.forEach((k, i) => k && (wpIndex[k] = i))
      let posCurve!: THREE.CatmullRomCurve3
      let tgtCurve!: THREE.CatmullRomCurve3
      const buildPath = () => {
        const pts: Pose[] = [
          narrow ? P(-24, 7, 74, 0, -1, 5) : P(-30, 6, 58, 0, -1, 5),
          narrow ? P(2, -5.5, 42, 2, -5.8, 0) : P(2, -5.5, 34, 2, -5.8, 0),
          poseFor("favorites"),
          P(12, -5.6, 17.6, 12, -3.2, 8),
          P(12, -1.2, 11.5, 11, 1.8, 3),
          P(11.5, 3.6, 6.6, 3, 3.6, -5),
          poseFor("home"),
          ...["coding", "webdesign", "video", "graphic", "work", "about", "socials", "terminal", "contact"].map((k) => poseFor(k)),
        ]
        posCurve = new THREE.CatmullRomCurve3(pts.map((q) => q.pos.clone()), false, "centripetal")
        tgtCurve = new THREE.CatmullRomCurve3(pts.map((q) => q.tgt.clone()), false, "centripetal")
      }
      buildPath()
      let uT = 0
      let u = 0
      let intro = false
      let introPending = true
      let introAt = performance.now() + 2600
      let snapAt = 0
      let lastDir = 1
      let announced = -1
      let lastTourU = -1
      const dwell = (uu: number) => {
        const i = Math.min(N - 2, Math.max(0, Math.floor(uu)))
        const f = uu - i
        return i + f * 0.3 + smooth(f) * 0.7
      }
      let scrim = 0

      // ---------- theme ----------
      let day = false
      const theme = () => {
        day = document.documentElement.getAttribute("data-mood") === "day"
        readAccent()
        ledMats.forEach((m) => m.emissive.set(accent))
        beacons.forEach((b) => (b.s.material as THREE.SpriteMaterial).color.set(accent))
        hemi.intensity = day ? 1.1 : 0.5
        renderer.toneMappingExposure = day ? 1.4 : 1.15
        const bg = day ? 0x2a3a5c : 0x070b18
        houseApi?.setDay(day)
        models?.setDay(day)
        houseApi?.sky.forEach((o) => (o.visible = !day || o.type !== "Points"))
        renderer.setClearColor(bg)
        ;(scene.fog as THREE.Fog).color.set(bg)
      }
      theme()
      const onTheme = () => theme()
      window.addEventListener("subit:accent-change", onTheme)
      window.addEventListener("subit:mood-change", onTheme)

      // ---------- input ----------
      const ndc = new THREE.Vector2(0, 0)
      const ray = new THREE.Raycaster()
      const lanternGoal = new THREE.Vector3(0, 3, 0)
      const wallPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 3.5)
      const hit = new THREE.Vector3()
      let flick = 0
      const tip = document.createElement("div")
      tip.className = "ws-tip"
      el.appendChild(tip)
      let moved = false
      let hoverKey: string | null = null
      const setHover = (k: string | null) => {
        if (k === hoverKey) return
        hoverKey = k
        document.body.style.cursor = k ? "pointer" : ""
        tip.textContent = k ? FOCUS_LABELS[k] ?? "" : ""
        tip.style.opacity = k ? "1" : "0"
      }
      const pickAt = (): string | null => {
        ray.setFromCamera(ndc, camera)
        const hits = ray.intersectObjects(scene.children, true)
        for (const h of hits) {
          let o: THREE.Object3D | null = h.object
          while (o) {
            if (o.userData.focus) return o.userData.focus as string
            o = o.parent
          }
        }
        return null
      }
      const overUi = (e: Event) => !!(e.target as HTMLElement | null)?.closest?.("[data-ws-ui]")
      const onMove = (e: PointerEvent) => {
        if (overUi(e)) {
          setHover(null)
          return
        }
        ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
        tip.style.transform = `translate(${e.clientX + 16}px,${e.clientY + 14}px)`
        moved = true
      }
      const onDown = (e: PointerEvent) => {
        if (overUi(e)) return
        ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
        flick = 1
        const k = pickAt()
        if (k) pickRef.current(k)
      }
      // scroll / swipe / keys move along the tour
      const nudge = (d: number) => {
        introPending = false
        intro = false
        if (focusRef.current !== "home") pickRef.current("home")
        uT = Math.max(0, Math.min(N - 1, uT + d))
        announced = -1
        lastDir = d > 0 ? 1 : -1
        snapAt = performance.now() + 360
        if (reduce) {
          u = uT
          renderOnce()
        }
      }
      const onWheel = (e: WheelEvent) => {
        if (overUi(e)) return
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
        nudge(THREE.MathUtils.clamp(dy / 650, -0.5, 0.5))
      }
      let ty0 = 0
      const onTS = (e: TouchEvent) => {
        ty0 = e.touches[0]?.clientY ?? 0
      }
      const onTM = (e: TouchEvent) => {
        if (overUi(e)) return
        const y = e.touches[0]?.clientY ?? ty0
        nudge((ty0 - y) / 420)
        ty0 = y
      }
      const onKeyTour = (e: KeyboardEvent) => {
        const tg = e.target as HTMLElement | null
        if (tg && /INPUT|TEXTAREA|SELECT/.test(tg.tagName)) return
        const go = (d: number) => {
          e.preventDefault()
          introPending = false
          intro = false
          if (focusRef.current !== "home") pickRef.current("home")
          uT = Math.max(0, Math.min(N - 1, Math.round(uT) + d))
          announced = -1
          if (reduce) {
            u = uT
            renderOnce()
          }
        }
        if (e.key === "ArrowDown" || e.key === "PageDown") go(1)
        else if (e.key === "ArrowUp" || e.key === "PageUp") go(-1)
      }
      const onGoto = (e: Event) => {
        const to = Number((e as CustomEvent).detail)
        introPending = false
        intro = false
        if (focusRef.current !== "home") pickRef.current("home")
        uT = Math.max(0, Math.min(N - 1, to))
        announced = -1
        if (reduce) {
          u = uT
          renderOnce()
        }
      }
      const onEnter = () => {
        introPending = false
        intro = true
        uT = WORKROOM
        announced = -1
      }
      window.addEventListener("wheel", onWheel, { passive: true })
      window.addEventListener("touchstart", onTS, { passive: true })
      window.addEventListener("touchmove", onTM, { passive: true })
      window.addEventListener("keydown", onKeyTour)
      window.addEventListener("workshop:goto", onGoto)
      window.addEventListener("workshop:enter", onEnter)
      window.addEventListener("pointermove", onMove, { passive: true })
      window.addEventListener("pointerdown", onDown, { passive: true })

      const resize = () => {
        renderer.setSize(window.innerWidth, window.innerHeight)
        composer?.setSize(window.innerWidth, window.innerHeight)
        camera.aspect = window.innerWidth / window.innerHeight
        measure()
        poseCache.clear()
        buildPath()
        camera.fov = narrow ? 66 : 50
        camera.updateProjectionMatrix()
        if (reduce) renderOnce()
      }
      window.addEventListener("resize", resize)

      // ---------- loop ----------
      const camPos = new THREE.Vector3().copy(posCurve.getPoint(0))
      const camTgt = new THREE.Vector3().copy(tgtCurve.getPoint(0))
      const vo = new THREE.Vector2(0, 0)
      let voSet = false
      const look = new THREE.Vector3()
      const tmpPos = new THREE.Vector3()
      const tmpTgt = new THREE.Vector3()
      let raf = 0
      let last = performance.now()
      let t = 0
      let screenClock = 0
      let stillShot = false

      const place = (dt: number, snap: boolean) => {
        const key = focusRef.current
        if (snap) u = uT
        else {
          const cap = intro ? 0.85 : 3.4
          const du = uT - u
          u += THREE.MathUtils.clamp(du * (1 - Math.exp(-dt * 2.6)), -cap * dt, cap * dt)
        }
        const f = clamp01(dwell(clamp01(u / (N - 1)) * (N - 1)) / (N - 1))
        posCurve.getPoint(f, tmpPos)
        tgtCurve.getPoint(f, tmpTgt)
        if (u < 0.7) {
          const w = 1 - u / 0.7
          tmpPos.x += Math.sin(t * 0.15) * 3 * w
          tmpPos.y += Math.sin(t * 0.11) * 0.6 * w
        }
        const k = snap ? 1 : 1 - Math.exp(-dt * 9)
        camPos.lerp(tmpPos, k)
        camTgt.lerp(tmpTgt, k)
        camera.position.set(camPos.x + ndc.x * 0.5, camPos.y + ndc.y * 0.25, camPos.z)
        look.set(camTgt.x + ndc.x * 0.6, camTgt.y + ndc.y * 0.3, camTgt.z)
        camera.lookAt(look)
        // when a panel is open, slide the picture aside so the station sits beside it
        const open = key !== "home"
        const tx = open && !narrow ? 0.2 : 0
        const ty = open && narrow ? 0.16 : 0
        vo.x += (tx - vo.x) * (snap ? 1 : 1 - Math.exp(-dt * 4))
        vo.y += (ty - vo.y) * (snap ? 1 : 1 - Math.exp(-dt * 4))
        const W = window.innerWidth
        const H = window.innerHeight
        if (Math.abs(vo.x) > 0.0005 || Math.abs(vo.y) > 0.0005) {
          camera.setViewOffset(W, H, vo.x * W, vo.y * H, W, H)
          voSet = true
        } else if (voSet) {
          camera.clearViewOffset()
          voSet = false
        }
      }

      const frame1 = (now: number) => {
        raf = requestAnimationFrame(frame1)
        const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
        last = now
        t += dt
        if (introPending && now > introAt) {
          introPending = false
          intro = true
          uT = WORKROOM
        }
        if (snapAt && now > snapAt) {
          snapAt = 0
          const fl = Math.floor(uT)
          const fr = uT - fl
          uT = lastDir > 0 ? (fr > 0.12 ? fl + 1 : fl) : fr < 0.88 ? fl : fl + 1
          uT = Math.max(0, Math.min(N - 1, uT))
        }
        place(dt, false)
        if (Math.abs(u - uT) < 0.02 && Number.isInteger(uT) && announced !== uT) {
          announced = uT
          if (intro && uT >= WORKROOM) intro = false
          const wk = WP_KEYS[uT]
          if (wk && focusRef.current !== wk) pickRef.current(wk)
          else if (!wk && focusRef.current !== "home") pickRef.current("home")
        }
        const ru = Math.round(u * 10)
        if (ru !== lastTourU) {
          lastTourU = ru
          tourRef.current?.(u)
        }
        if (moved) {
          moved = false
          if (!coarse) setHover(pickAt())
        }
        beacons.forEach((b, i) => {
          const hv = hoverKey === b.key
          const act = focusRef.current === b.key
          const m = b.s.material as THREE.SpriteMaterial
          b.s.scale.setScalar(0.9 * (hv ? 1.4 : 1) * (0.88 + 0.12 * Math.sin(t * 2.4 + i)))
          const sameFloor = (b.s.position.y > -1) === (camPos.y > -1.5)
          const want = !sameFloor || camPos.z > 24 || u < 0.5 ? 0 : act ? 0 : hv ? 1 : focusRef.current === "home" ? 0.8 : 0.4
          m.opacity += (want - m.opacity) * (1 - Math.exp(-dt * 6))
        })
        scrim += ((focusRef.current === "home" ? 0 : 0.14) - scrim) * (1 - Math.exp(-dt * 3))
        el.style.setProperty("--ws-scrim", scrim.toFixed(2))
        // station lamps: the one the camera is looking at glows brightest
        STATION_X.forEach((x, i) => {
          const w = 1 - clamp01(Math.abs(camTgt.x - x) / 6)
          const near = camTgt.z < -5 && camPos.z < 12 && Math.abs(camTgt.x) < 12 && camTgt.y < 4.5 ? w : 0.25
          const base = day ? 45 : 55
          const f = 1 - flick * 0.5 * Math.abs(Math.sin(now * 0.05 + i))
          stLights[i].intensity += (base * (0.6 + 0.9 * near) * f - stLights[i].intensity) * (1 - Math.exp(-dt * 5))
        })
        flick = Math.max(0, flick - dt * 2.2)
        // lantern follows the cursor along the back wall
        if (!coarse) {
          ray.setFromCamera(ndc, camera)
          if (ray.ray.intersectPlane(wallPlane, hit)) lanternGoal.set(THREE.MathUtils.clamp(hit.x, -15, 15), THREE.MathUtils.clamp(hit.y, 1, 8.5), hit.z + 0.5)
          lantern.position.lerp(lanternGoal, 1 - Math.exp(-dt * 5))
        }
        // dust drift
        const arr = dustGeo.attributes.position.array as Float32Array
        for (let i = 0; i < DUST; i++) {
          arr[i * 3 + 1] += Math.sin(t * 0.3 + i) * 0.0025 + 0.0016
          arr[i * 3] += Math.cos(t * 0.2 + i * 1.7) * 0.002
          if (arr[i * 3 + 1] > 9) arr[i * 3 + 1] = 0.5
        }
        dustGeo.attributes.position.needsUpdate = true
        screenClock += dt
        if (screenClock > 0.1) {
          screenClock = 0
          drawAll(t)
        }
        houseApi.update(t, dt)
        decorApi.update(t, dt)
        draw()
      }

      const renderOnce = () => {
        place(0, true)
        stLights.forEach((l) => (l.intensity = 70))
        drawAll(2)
        draw()
      }

      kickRef.current = () => {
        const f = focusRef.current
        if (f !== "home" && wpIndex[f] !== undefined && uT !== wpIndex[f]) {
          uT = wpIndex[f]
          introPending = false
          if (u < 0.5) u = uT
        }
        if (reduce) renderOnce()
      }
      const start = () => {
        if (!raf) {
          last = performance.now()
          raf = requestAnimationFrame(frame1)
        }
      }
      const stop = () => {
        cancelAnimationFrame(raf)
        raf = 0
      }
      const onVis = () => (document.hidden ? stop() : start())
      document.addEventListener("visibilitychange", onVis)

      let onScrollStill: (() => void) | null = null
      if (reduce) {
        stillShot = true
        renderOnce()
        onScrollStill = () => requestAnimationFrame(renderOnce)
        window.addEventListener("scroll", onScrollStill, { passive: true })
      } else {
        place(0, true)
        start()
      }
      void stillShot
      el.dataset.ready = "1"

      cleanup = () => {
        stop()
        window.removeEventListener("resize", resize)
        window.removeEventListener("pointermove", onMove)
        window.removeEventListener("wheel", onWheel)
        window.removeEventListener("touchstart", onTS)
        window.removeEventListener("touchmove", onTM)
        window.removeEventListener("keydown", onKeyTour)
        window.removeEventListener("workshop:goto", onGoto)
        window.removeEventListener("workshop:enter", onEnter)
        window.removeEventListener("pointerdown", onDown)
        window.removeEventListener("subit:accent-change", onTheme)
        window.removeEventListener("subit:mood-change", onTheme)
        document.removeEventListener("visibilitychange", onVis)
        if (onScrollStill) window.removeEventListener("scroll", onScrollStill)
        scene.traverse((o) => {
          const m = o as THREE.Mesh
          if (m.geometry) m.geometry.dispose()
        })
        mats.forEach((m) => m.dispose())
        ;[floorT, pegT, wallT, rugT, codeS, webS, vidS, palS, paperS, neon].forEach((c) => c.t.dispose())
        glowTex.dispose()
        ringTex.dispose()
        extraTex.forEach((c) => c.t.dispose())
        tip.remove()
        document.body.style.cursor = ""
        frameTexs.forEach((x) => x.dispose())
        composer?.dispose()
        models?.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      }
    }

    const go = () => void boot()
    window.addEventListener("subit:loaded", go, { once: true })
    const safety = window.setTimeout(() => {
      if (!document.documentElement.dataset.loaded) go()
    }, 9000)
    if (document.documentElement.dataset.loaded) go()
    return () => {
      dead = true
      window.clearTimeout(safety)
      window.removeEventListener("subit:loaded", go)
      cleanup()
    }
  }, [])

  return <div ref={host} className="site-scene site-workshop" aria-hidden="true" />
}

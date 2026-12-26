"use client"

import { useEffect, useRef } from "react"

// Full-site 3D background (three.js): a wireframe "blueprint" terrain that rolls away to a fogged horizon.
//  - the surface undulates on its own (layered sine waves) and the whole grid glides toward you as you scroll
//  - the cursor lifts a swell in the surface, throws ripples outward, and lights the lines near it in the accent colour
//  - click / tap sends a shockwave ring across the grid
// All displacement and colouring happens in the vertex/fragment shaders (two draw calls' worth of line geometry, no per-frame
// CPU work per vertex). Loads after the loader opens, pauses when the tab is hidden, scales the grid down on phones, and
// renders a single still frame for reduced-motion visitors.
const CELL = 1.6

const VERT = /* glsl */ `
uniform float uTime;
uniform float uScroll;
uniform float uAmp;
uniform vec2 uMouse;
uniform vec2 uPulseXY;
uniform float uPulseAge;
attribute vec2 aPos;
varying float vH;
varying float vNear;
varying float vFog;

float surface(vec2 p, float t) {
  float h = sin(p.x * 0.16 + t * 0.55) * cos(p.y * 0.13 - t * 0.4) * 1.3;
  h += sin(p.x * 0.37 - p.y * 0.29 + t * 0.9) * 0.5;
  h += sin(length(p) * 0.21 - t * 0.7) * 0.6;
  return h;
}

void main() {
  float z = aPos.y + mod(uScroll, ${CELL.toFixed(2)});
  float h = surface(vec2(aPos.x, z - uScroll), uTime) * uAmp;

  vec2 q = vec2(aPos.x, z);
  float md = length(q - uMouse);
  float swell = exp(-md * md / 38.0);
  h += swell * 2.6 + sin(md * 1.9 - uTime * 4.5) * exp(-md * 0.28) * 0.6;

  float ring = 0.0;
  if (uPulseAge < 2.6) {
    float pd = length(q - uPulseXY);
    float e = (pd - uPulseAge * 24.0) / 2.4;
    ring = exp(-e * e) * (1.0 - uPulseAge / 2.6);
    h += ring * 3.2;
  }

  vH = h;
  vNear = clamp(swell + ring, 0.0, 1.0);
  vFog = smoothstep(-96.0, -16.0, z) * (1.0 - smoothstep(12.0, 22.0, z)) * (1.0 - smoothstep(38.0, 76.0, abs(aPos.x)));
  gl_Position = projectionMatrix * viewMatrix * vec4(aPos.x, h, z, 1.0);
}`

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uAccent;
uniform float uGain;
varying float vH;
varying float vNear;
varying float vFog;
void main() {
  float crest = smoothstep(-0.6, 2.2, vH);
  vec3 col = mix(uColor, uAccent, smoothstep(0.0, 0.7, vNear + crest * 0.25));
  float a = vFog * (0.2 + 0.2 * crest + 0.6 * vNear) * uGain;
  gl_FragColor = vec4(col * (0.8 + vNear * 1.2), clamp(a, 0.0, 1.0));
}`

export function SiteScene() {
  const host = useRef<HTMLDivElement>(null)
  const glow = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let dead = false
    let cleanup = () => {}

    const boot = async () => {
      const THREE = await import("three")
      if (dead) return
      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "high-performance" })
      } catch {
        return // no WebGL: the plain dark page is the fallback
      }
      const coarse = window.matchMedia("(pointer: coarse)").matches
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2))
      renderer.setClearColor(0x000000, 0)
      el.appendChild(renderer.domElement)

      const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 220)
      const camBase = new THREE.Vector3(0, 8.5, 24)
      camera.position.copy(camBase)
      const look = new THREE.Vector3(0, -1.5, -30)
      camera.lookAt(look)
      const scene = new THREE.Scene()

      // grid: lines along z (one per x step) and along x (one per CELL step), each cut into short segments
      const stepX = coarse ? 3.2 : 1.6
      const segs = coarse ? 60 : 110
      const nx = Math.floor(150 / stepX)
      const nz = Math.ceil(126 / CELL) + 1
      const verts: number[] = []
      const push = (x: number, z: number) => verts.push(x, z)
      for (let i = 0; i <= nx; i++) {
        const x = -75 + i * stepX
        const zs = 126 / segs
        for (let s = 0; s < segs; s++) {
          push(x, -102 + s * zs)
          push(x, -102 + (s + 1) * zs)
        }
      }
      for (let j = 0; j <= nz; j++) {
        const z = -102 + j * CELL
        const xs = 150 / segs
        for (let s = 0; s < segs; s++) {
          push(-75 + s * xs, z)
          push(-75 + (s + 1) * xs, z)
        }
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute("aPos", new THREE.BufferAttribute(new Float32Array(verts), 2))
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array((verts.length / 2) * 3), 3)) // required by three, unused

      const uniforms = {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uAmp: { value: 1 },
        uMouse: { value: new THREE.Vector2(0, -8) },
        uPulseXY: { value: new THREE.Vector2() },
        uPulseAge: { value: 99 },
        uColor: { value: new THREE.Color("#7f93b8") },
        uAccent: { value: new THREE.Color("#A5D8FF") },
        uGain: { value: 1 },
      }
      const mat = new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      })
      const lines = new THREE.LineSegments(geo, mat)
      lines.frustumCulled = false
      scene.add(lines)

      const theme = () => {
        const root = document.documentElement
        const day = root.getAttribute("data-mood") === "day"
        const acc = getComputedStyle(root).getPropertyValue("--site-accent").trim()
        try {
          if (acc) uniforms.uAccent.value.set(acc)
        } catch {}
        uniforms.uColor.value.set(day ? "#27406b" : "#7f93b8")
        mat.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending
        mat.needsUpdate = true
      }
      theme()
      const onTheme = () => requestAnimationFrame(theme)
      window.addEventListener("subit:accent-change", onTheme)
      window.addEventListener("subit:mood-change", onTheme)

      const resize = () => {
        const w = window.innerWidth
        const h = window.innerHeight
        renderer.setSize(w, h, false)
        renderer.domElement.style.width = "100%"
        renderer.domElement.style.height = "100%"
        camera.aspect = w / h
        camera.fov = w / h < 0.8 ? 72 : 58
        camera.updateProjectionMatrix()
      }
      resize()
      window.addEventListener("resize", resize)

      // pointer → point on the grid plane (y = 0) via a ray; idle (or touch-less) → a slow wandering point
      const ndc = new THREE.Vector2(0.3, -0.3)
      const ray = new THREE.Raycaster()
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
      const hit = new THREE.Vector3()
      const goal = new THREE.Vector2(0, -8)
      let lastMove = -1e9
      const onMove = (e: PointerEvent) => {
        ndc.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
        lastMove = performance.now()
      }
      const onDown = (e: PointerEvent) => {
        onMove(e)
        uniforms.uPulseXY.value.copy(goal)
        uniforms.uPulseAge.value = 0
      }
      window.addEventListener("pointermove", onMove, { passive: true })
      window.addEventListener("pointerdown", onDown, { passive: true })

      let scroll = 0
      let raf = 0
      let last = performance.now()
      // Calm the terrain behind text-heavy sections so crests never cut through type.
      let calm = 0.8 // 0.8 on the hero, ~0.3 over What / About, 1 elsewhere
      let gainNow = 1
      const calmEls = ["what", "about"].map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
      const calmOn = new Set<Element>()
      const io = new IntersectionObserver(
        (es) => es.forEach((e) => (e.isIntersecting ? calmOn.add(e.target) : calmOn.delete(e.target))),
        { rootMargin: "-30% 0px -30% 0px" }
      )
      calmEls.forEach((e) => io.observe(e))
      let t = 0
      const proj = new THREE.Vector3()
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        t += dt
        const idle = now - lastMove > 2500
        if (idle) {
          goal.set(Math.sin(t * 0.33) * 24, -14 + Math.sin(t * 0.47 + 1) * 16)
        } else {
          ray.setFromCamera(ndc, camera)
          if (ray.ray.intersectPlane(plane, hit)) goal.set(THREE.MathUtils.clamp(hit.x, -60, 60), THREE.MathUtils.clamp(hit.z, -80, 20))
          else goal.set(ndc.x * 40, -70) // pointing above the horizon: park the swell far away
        }
        uniforms.uMouse.value.lerp(goal, 1 - Math.exp(-dt * 7))
        scroll += (window.scrollY * 0.012 - scroll) * (1 - Math.exp(-dt * 4))
        uniforms.uTime.value = t
        const gainTarget = (calmOn.size ? 0.3 : window.scrollY < window.innerHeight * 0.6 ? 0.8 : 1) * (document.documentElement.getAttribute("data-mood") === "day" ? 0.9 : 1)
        calm = gainTarget
        gainNow += (calm - gainNow) * (1 - Math.exp(-dt * 3))
        uniforms.uGain.value = gainNow
        uniforms.uScroll.value = scroll
        if (uniforms.uPulseAge.value < 99) uniforms.uPulseAge.value += dt
        // gentle camera drift with the pointer
        camera.position.x += (ndc.x * 3 - camera.position.x) * (1 - Math.exp(-dt * 2))
        camera.position.y += (camBase.y + ndc.y * 1.2 - camera.position.y) * (1 - Math.exp(-dt * 2))
        camera.lookAt(look)
        renderer.render(scene, camera)
        if (glow.current) {
          let sx: number, sy: number
          if (idle) {
            proj.set(uniforms.uMouse.value.x, 0, uniforms.uMouse.value.y).project(camera)
            sx = ((proj.x + 1) / 2) * window.innerWidth
            sy = ((1 - proj.y) / 2) * window.innerHeight
          } else {
            sx = ((ndc.x + 1) / 2) * window.innerWidth
            sy = ((1 - ndc.y) / 2) * window.innerHeight
          }
          glow.current.style.transform = `translate3d(${(sx - 300).toFixed(1)}px,${(sy - 300).toFixed(1)}px,0)`
        }
      }
      const start = () => {
        if (!raf) {
          last = performance.now()
          raf = requestAnimationFrame(frame)
        }
      }
      const stop = () => {
        cancelAnimationFrame(raf)
        raf = 0
      }
      const onVis = () => (document.hidden ? stop() : start())
      document.addEventListener("visibilitychange", onVis)

      if (reduce) {
        t = 4
        uniforms.uTime.value = t
        renderer.render(scene, camera)
      } else start()
      el.dataset.ready = "1"

      cleanup = () => {
        stop()
        io.disconnect()
        window.removeEventListener("resize", resize)
        window.removeEventListener("pointermove", onMove)
        window.removeEventListener("pointerdown", onDown)
        window.removeEventListener("subit:accent-change", onTheme)
        window.removeEventListener("subit:mood-change", onTheme)
        document.removeEventListener("visibilitychange", onVis)
        geo.dispose()
        mat.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      }
    }

    const go = () => void boot()
    if (document.documentElement.dataset.loaded === "1") go()
    else window.addEventListener("subit:loaded", go, { once: true })
    const safety = window.setTimeout(() => {
      if (!document.documentElement.dataset.loaded) go()
    }, 9000)
    return () => {
      dead = true
      window.clearTimeout(safety)
      window.removeEventListener("subit:loaded", go)
      cleanup()
    }
  }, [])

  return (
    <div ref={host} className="site-scene" aria-hidden="true">
      <div ref={glow} className="site-glow" />
    </div>
  )
}

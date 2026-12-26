"use client"

import { useEffect, useRef } from "react"

// Full-site 3D background (three.js): a deep field of glowing particles drifting toward you, wrapped in z so it never ends.
//  - the cursor is a magnet: particles near it are pulled in, spun into a swirling cluster, grow and take the accent colour
//  - click / tap sends a shockwave ring through the field
//  - scrolling flies you forward through the field
// Everything is done in the vertex shader (one draw call, no per-frame CPU work per particle). Loads after the loader opens,
// pauses when the tab is hidden, adapts count to the device, and renders one still frame for reduced-motion visitors.
const VERT = /* glsl */ `
uniform float uTime;
uniform float uScroll;
uniform float uPx;
uniform float uAspect;
uniform float uTan;
uniform float uCamZ;
uniform vec2 uMouse;
uniform vec2 uPulseXY;
uniform float uPulseAge;
uniform float uBase;
attribute vec3 aBase;
attribute float aSeed;
varying float vNear;
varying float vFade;
varying float vTw;

void main() {
  vec3 p = aBase;
  p.z = mod(p.z + uTime * 0.8 + uScroll, 42.0) - 34.0;
  p.x += sin(uTime * 0.33 + aSeed * 6.2831) * 0.7 + sin(p.y * 0.35 + uTime * 0.2) * 0.45;
  p.y += cos(uTime * 0.27 + aSeed * 12.9898) * 0.7 + cos(p.x * 0.3 + uTime * 0.17) * 0.4;

  float d = uCamZ - p.z;
  float halfH = uTan * d;
  vec2 mw = uMouse * vec2(uAspect, 1.0) * halfH;

  // cursor magnet: pull in + swirl around the cursor, with a radius that scales with depth
  float R = halfH * 0.42;
  vec2 rel = p.xy - mw;
  float f = 1.0 - smoothstep(0.0, R, length(rel));
  float ang = f * f * 2.4 + f * uTime * 0.55 * (0.4 + aSeed);
  float c = cos(ang), s = sin(ang);
  rel = mat2(c, -s, s, c) * rel * (1.0 - 0.8 * f);
  p.xy = mw + rel;
  p.z += f * 2.6;

  // click shockwave
  float ring = 0.0;
  if (uPulseAge < 2.2) {
    vec2 pw = uPulseXY * vec2(uAspect, 1.0) * halfH;
    vec2 pr = p.xy - pw;
    float pd = length(pr);
    float front = uPulseAge * halfH * 0.95;
    ring = exp(-pow((pd - front) / (halfH * 0.11), 2.0)) * (1.0 - uPulseAge / 2.2);
    p.xy += normalize(pr + 1e-4) * ring * halfH * 0.18;
    p.z += ring * 2.0;
  }

  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float near = clamp(f + ring * 0.9, 0.0, 1.0);
  float size = (0.55 + aSeed * 0.9) * (1.0 + near * 2.6);
  gl_PointSize = max(1.4, size * 110.0 * uPx / -mv.z);

  vNear = near;
  vTw = 0.65 + 0.35 * sin(uTime * 2.0 + aSeed * 40.0);
  vFade = smoothstep(-34.0, -24.0, p.z) * (1.0 - smoothstep(5.0, 8.0, p.z)) * uBase;
}`

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uAccent;
uniform float uDay;
varying float vNear;
varying float vFade;
varying float vTw;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  a = a * a * (1.0 + 1.6 * smoothstep(0.25, 0.0, d)); // bright core, soft halo
  vec3 col = mix(uColor, uAccent, smoothstep(0.0, 0.8, vNear));
  float gain = 0.55 + vNear * 1.5;
  float alpha = a * vFade * vTw * (0.4 + 0.6 * vNear + 0.25);
  gl_FragColor = vec4(col * gain, clamp(alpha, 0.0, 1.0));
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
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" })
      } catch {
        return // no WebGL: the plain dark page is the fallback
      }
      const coarse = window.matchMedia("(pointer: coarse)").matches
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      const count = coarse ? 3800 : 9500
      const px = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75)
      renderer.setPixelRatio(px)
      renderer.setClearColor(0x000000, 0)
      el.appendChild(renderer.domElement)

      const FOV = 60
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80)
      camera.position.z = 10

      const geo = new THREE.BufferGeometry()
      const base = new Float32Array(count * 3)
      const seed = new Float32Array(count)
      for (let i = 0; i < count; i++) {
        base[i * 3] = (Math.random() * 2 - 1) * 38
        base[i * 3 + 1] = (Math.random() * 2 - 1) * 22
        base[i * 3 + 2] = Math.random() * 42
        seed[i] = Math.random()
      }
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3)) // required by three, unused
      geo.setAttribute("aBase", new THREE.BufferAttribute(base, 3))
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1))

      const uniforms = {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uPx: { value: px },
        uAspect: { value: 1 },
        uTan: { value: Math.tan((FOV * Math.PI) / 360) },
        uCamZ: { value: camera.position.z },
        uMouse: { value: new THREE.Vector2(0.35, 0.1) },
        uPulseXY: { value: new THREE.Vector2() },
        uPulseAge: { value: 99 },
        uBase: { value: 1 },
        uColor: { value: new THREE.Color("#9fb4d6") },
        uAccent: { value: new THREE.Color("#A5D8FF") },
        uDay: { value: 0 },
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
      const pts = new THREE.Points(geo, mat)
      pts.frustumCulled = false
      scene.add(pts)

      // theme: accent colour + day/night
      const theme = () => {
        const root = document.documentElement
        const day = root.getAttribute("data-mood") === "day"
        const acc = getComputedStyle(root).getPropertyValue("--site-accent").trim()
        try {
          if (acc) uniforms.uAccent.value.set(acc)
        } catch {}
        uniforms.uDay.value = day ? 1 : 0
        uniforms.uColor.value.set(day ? "#2a3a5c" : "#9fb4d6")
        mat.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending
        mat.needsUpdate = true
        el.dataset.day = day ? "1" : "0"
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
        camera.updateProjectionMatrix()
        uniforms.uAspect.value = w / h
      }
      resize()
      window.addEventListener("resize", resize)

      // pointer: smoothed toward the real position; idle phones/tablets get a slow wandering "cursor"
      const target = new THREE.Vector2(0.35, 0.1)
      let lastMove = -1e9
      const onMove = (e: PointerEvent) => {
        target.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1))
        lastMove = performance.now()
      }
      const onDown = (e: PointerEvent) => {
        onMove(e)
        uniforms.uPulseXY.value.copy(target)
        uniforms.uPulseAge.value = 0
      }
      window.addEventListener("pointermove", onMove, { passive: true })
      window.addEventListener("pointerdown", onDown, { passive: true })

      let scroll = 0
      let raf = 0
      let last = performance.now()
      let t = 0
      const frame = (now: number) => {
        raf = requestAnimationFrame(frame)
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        t += dt
        if (now - lastMove > 2500) {
          // idle: drift on a slow figure-eight so the field is never static
          target.set(Math.sin(t * 0.37) * 0.55, Math.sin(t * 0.53 + 1) * 0.35)
        }
        uniforms.uMouse.value.lerp(target, 1 - Math.exp(-dt * 7))
        scroll += (window.scrollY * 0.0042 - scroll) * (1 - Math.exp(-dt * 4))
        uniforms.uTime.value = t
        uniforms.uScroll.value = scroll
        if (uniforms.uPulseAge.value < 99) uniforms.uPulseAge.value += dt
        renderer.render(scene, camera)
        if (glow.current) {
          const m = uniforms.uMouse.value
          glow.current.style.transform = `translate3d(${(((m.x + 1) / 2) * window.innerWidth - 300).toFixed(1)}px,${(((1 - m.y) / 2) * window.innerHeight - 300).toFixed(1)}px,0)`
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
        t = 6
        uniforms.uTime.value = t
        renderer.render(scene, camera)
      } else start()
      el.dataset.ready = "1"

      cleanup = () => {
        stop()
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

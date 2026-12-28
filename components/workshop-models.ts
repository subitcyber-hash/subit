import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js"
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js"
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js"
import type { HouseApi, DecorApi } from "@/components/workshop-house"

// Replaces the code-built furniture/props with real glTF models (compressed in /public/models) once they have loaded.
// Everything stays optional: if a file fails, the procedural version just remains.

export type ModelCtx = {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  room: THREE.Group
  stations: THREE.Group[]
  house: HouseApi
  decor: DecorApi
  coarse: boolean
  shadows: boolean
  onDone: () => void
}

type Fit = { w?: number; h?: number; d?: number; rotY?: number }

const BASE = "/models/"
const FILES: Record<string, string> = {
  desk: "furniture/gaming-desk.glb",
  chair: "furniture/gaming-chair.glb",
  sofa: "furniture/sofa.glb",
  stand: "furniture/tv-stand.glb",
  tv: "furniture/tv.glb",
  bookshelf: "furniture/bookshelf.glb",
  shelves: "furniture/steel-shelves.glb",
  chandelier: "furniture/chandelier.glb",
  kitchen: "house/kitchen.glb",
  keyboard: "props/keyboard.glb",
  mouse: "props/mouse.glb",
  headphones: "props/headphones.glb",
  ring: "props/ring-light.glb",
  plant: "props/plant.glb",
  trophy: "props/trophy.glb",
  football: "props/football.glb",
  clock: "props/wall-clock.glb",
  frame: "props/picture-frame.glb",
}

export function loadModels(ctx: ModelCtx) {
  const { renderer, scene, room, stations, house, decor, coarse } = ctx
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  let dead = false
  const cache: Record<string, THREE.Object3D | undefined> = {}
  const names = Object.keys(FILES).filter((n) => !(coarse && (n === "kitchen" || n === "chandelier")))
  let loaded = 0
  const emit = (done = false) =>
    window.dispatchEvent(new CustomEvent("workshop:models", { detail: { progress: loaded / names.length, done } }))

  // ---------- helpers ----------
  const fit = (src: THREE.Object3D, o: Fit) => {
    const obj = src.clone(true)
    obj.rotation.y = o.rotY || 0
    obj.updateMatrixWorld(true)
    let b = new THREE.Box3().setFromObject(obj)
    const sz = b.getSize(new THREE.Vector3())
    const k = o.h ? o.h / sz.y : o.w ? o.w / sz.x : o.d ? o.d! / sz.z : 1
    obj.scale.multiplyScalar(k)
    obj.updateMatrixWorld(true)
    b = new THREE.Box3().setFromObject(obj)
    const c = b.getCenter(new THREE.Vector3())
    obj.position.x -= c.x
    obj.position.z -= c.z
    obj.position.y -= b.min.y
    const holder = new THREE.Group()
    holder.add(obj)
    holder.traverse((m) => {
      const me = m as THREE.Mesh
      if (!me.isMesh) return
      me.castShadow = ctx.shadows
      me.receiveShadow = ctx.shadows
    })
    return holder
  }
  const put = (parent: THREE.Object3D, h: THREE.Object3D, x: number, y: number, z: number, ry = 0) => {
    h.position.set(x, y, z)
    h.rotation.y = ry
    parent.add(h)
    return h
  }
  const guard = (label: string, fn: () => void) => {
    try {
      fn()
    } catch (e) {
      console.warn("model placement failed:", label, e)
    }
  }

  // ---------- placement ----------
  const place = () => {
    const get = (n: string) => cache[n]

    // desks, chairs, keyboards at stations 0-3
    stations.forEach((g, i) => {
      guard("station" + i, () => {
        const desk = get("desk")
        const procDesk = g.userData.procDesk as THREE.Object3D | undefined
        if (desk && procDesk) {
          const h = fit(desk, { w: 4.7, rotY: -Math.PI / 2 })
          let top = 0
          desk.traverse((o) => {
            if (o.name.startsWith("Tabletop") && (o as THREE.Mesh).isMesh) {
              const t = new THREE.Box3().setFromObject(h)
              void t
            }
          })
          // measure the tabletop on the placed copy so the desk surface lands at y = 2.4
          h.updateMatrixWorld(true)
          h.traverse((o) => {
            if (o.name.startsWith("Tabletop") && (o as THREE.Mesh).isMesh) top = Math.max(top, new THREE.Box3().setFromObject(o).max.y)
          })
          if (top > 0.2) h.scale.y = 2.4 / top
          put(g, h, 0, 0, 0)
          procDesk.visible = false
        }
        const chair = get("chair")
        const pc = g.userData.procChair as THREE.Object3D | undefined
        if (chair && pc) {
          const h = fit(chair, { h: 4.1, rotY: 0 })
          put(g, h, i < 3 ? -3.0 : 3.0, 0, 1.5, Math.PI + (i < 3 ? 0.5 : -0.5))
          pc.visible = false
        }
        const kb = get("keyboard")
        const pk = g.userData.procKb as THREE.Object3D | undefined
        if (kb && pk) {
          const x = (g.userData.kbX as number) || 0
          put(g, fit(kb, { w: 1.75 }), x, 2.42, 0.6)
          pk.visible = false
          const mouse = get("mouse")
          if (mouse) put(g, fit(mouse, { d: 0.62, rotY: Math.PI }), x + 1.5, 2.42, 0.55)
        }
      })
    })
    guard("headphones", () => {
      const hp = get("headphones")
      if (hp) put(stations[2], fit(hp, { h: 0.95, rotY: 0.5 }), -1.55, 2.42, 0.6)
    })
    guard("ring", () => {
      const ring = get("ring")
      const pr = decor.proc.ring
      if (ring && pr) {
        pr.children.forEach((c) => {
          if ((c as THREE.Mesh).isMesh) c.visible = false
        })
        put(pr, fit(ring, { h: 5.3 }), 0, 0, 0, 0.4)
      }
    })

    // upstairs corner: plant, sofa, trophy shelf, wall clock
    guard("plant", () => {
      const pl = get("plant")
      if (!pl) return
      decor.proc.plant.visible = false
      put(room, fit(pl, { h: 4.6 }), -13.8, 0, 15.6, 0.7)
    })
    guard("sofa-up", () => {
      const so = get("sofa")
      if (!so) return
      decor.proc.sofa.visible = false
      put(room, fit(so, { d: 5.6, rotY: Math.PI / 2 }), -13.4, 0, 12.2, 0)
    })
    guard("shelves", () => {
      const sh = get("shelves")
      if (!sh) return
      decor.proc.trophies.visible = false
      const H = 6.4
      const h = fit(sh, { h: H, rotY: -Math.PI / 2 })
      const gx = 15.0
      put(room, h, gx, 0, 10.5, 0)
      const tr = get("trophy")
      const fb = get("football")
      const fr = get("frame")
      const levels = [0.09, 0.36, 0.63, 0.89].map((f) => f * H)
      if (tr) {
        put(room, fit(tr, { h: 1.25 }), gx, levels[2] + 0.06, 9.8, 0)
        put(room, fit(tr, { h: 0.95 }), gx, levels[1] + 0.06, 11.3, 0)
      }
      if (fb) put(room, fit(fb, { w: 0.8 }), gx, levels[0] + 0.06, 10.2, 0)
      if (fr) put(room, fit(fr, { h: 0.8, rotY: -Math.PI / 2 }), gx, levels[3] + 0.06, 11.0, 0)
    })
    guard("clock", () => {
      const ck = get("clock")
      if (!ck) return
      const h = fit(ck, { w: 1.9 })
      h.rotation.x = Math.PI / 2
      const w = new THREE.Group()
      w.add(h)
      w.position.set(15.7, 8.2, 3)
      w.rotation.y = -Math.PI / 2
      room.add(w)
    })

    // exterior: real cladding + roof tiles + cobblestone ground
    const pbr = (dir: string, rough: "arm" | "rough", rx: number, ry: number) => {
      const tl = new THREE.TextureLoader()
      const ld = (f: string, srgb: boolean) => {
        const t = tl.load(BASE + "textures/" + dir + "/" + f)
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        t.repeat.set(rx, ry)
        t.anisotropy = 4
        if (srgb) t.colorSpace = THREE.SRGBColorSpace
        return t
      }
      const r = ld(rough + ".jpg", false)
      return { map: ld("diff.jpg", true), normalMap: ld("normal.jpg", false), roughnessMap: r, ...(rough === "arm" ? { aoMap: r, metalnessMap: r } : {}) }
    }
    guard("siding", () => {
      const m = house.mats.siding
      Object.assign(m, pbr("cladding", "arm", 6, 4), { roughness: 1, metalness: 0, color: new THREE.Color(2.6, 2.6, 2.8) })
      m.needsUpdate = true
    })
    guard("roof", () => {
      const m = house.mats.roof
      Object.assign(m, pbr("roof", "rough", 9, 2), { roughness: 1, color: new THREE.Color(1.8, 1.8, 1.9) })
      m.needsUpdate = true
    })
    guard("ground", () => {
      const m = house.mats.ground.material as THREE.MeshStandardMaterial
      void m
    })

    // ground floor
    const gf = house.gf
    guard("floor-pbr", () => {
      const fl = gf.getObjectByName("floorGF") as THREE.Mesh | undefined
      if (!fl) return
      const tl = new THREE.TextureLoader()
      const load = (f: string, srgb: boolean) => {
        const t = tl.load(BASE + "textures/wood-floor/" + f)
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        t.repeat.set(8, 6)
        t.anisotropy = 4
        if (srgb) t.colorSpace = THREE.SRGBColorSpace
        return t
      }
      const arm = load("arm.jpg", false)
      fl.material = new THREE.MeshStandardMaterial({
        map: load("diff.jpg", true),
        normalMap: load("normal.jpg", false),
        roughnessMap: arm,
        metalnessMap: arm,
        aoMap: arm,
        roughness: 1,
        metalness: 0,
      })
      fl.receiveShadow = ctx.shadows
    })
    guard("sofa-gf", () => {
      const so = get("sofa")
      if (!so) return
      house.proc.sofa.visible = false
      put(gf, fit(so, { w: 7.0 }), 3.5, 0, 7, Math.PI)
    })
    guard("kitchen", () => {
      const k = get("kitchen")
      if (!k) return
      house.proc.kitchen.visible = false
      put(gf, fit(k, { w: 11, rotY: 0 }), -10.5, 0, -2.2, 0)
    })
    guard("tv", () => {
      const stand = get("stand")
      const tv = get("tv")
      if (!stand || !tv) return
      house.proc.tv.visible = false
      const s = fit(stand, { w: 7.2 })
      const sh = new THREE.Box3().setFromObject(s).max.y
      put(house.tvG, s, 0, 0, 0.2, 0)
      const t = fit(tv, { w: 6.1 })
      const tb = new THREE.Box3().setFromObject(t)
      put(house.tvG, t, 0, sh, 0.1, 0)
      const cy = sh + (tb.min.y + tb.max.y) / 2
      house.tvScreen.position.set(0, cy + 0.12, 0.1 + tb.max.z + 0.01)
      house.tvScreen.scale.set(1.0, 0.93, 1)
    })
    guard("bookshelf", () => {
      const b = get("bookshelf")
      if (!b) return
      house.proc.bookshelf.visible = false
      put(gf, fit(b, { h: 6.4 }), -2.8, 0, -6.1, 0)
    })
    guard("chandelier", () => {
      const c = get("chandelier")
      if (!c) return
      put(gf, fit(c, { w: 3.2 }), 3, 6.4, 3, 0)
    })
    guard("football", () => {
      const fb = get("football")
      if (fb) put(gf, fit(fb, { w: 0.95 }), 3.2, 1.17, 3.4, 0)
    })
  }

  // ---------- environment light (HDRI) ----------
  const pmrem = new THREE.PMREMGenerator(renderer)
  const envs: Record<string, THREE.Texture | undefined> = {}
  const hdr = new HDRLoader()
  const loadEnv = (key: string, file: string) =>
    new Promise<void>((res) =>
      hdr.load(
        BASE + "hdri/" + file,
        (t) => {
          envs[key] = pmrem.fromEquirectangular(t).texture
          t.dispose()
          res()
        },
        undefined,
        () => res()
      )
    )
  let isDay = false
  const applyEnv = () => {
    const e = isDay ? envs.day : envs.night
    if (!e) return
    scene.environment = e
    scene.environmentIntensity = isDay ? 0.55 : 0.4
  }

  // ---------- go ----------
  const jobs = names.map(
    (n) =>
      new Promise<void>((res) => {
        loader.load(
          BASE + FILES[n],
          (g) => {
            cache[n] = g.scene
            loaded++
            emit()
            res()
          },
          undefined,
          () => {
            loaded++
            emit()
            res()
          }
        )
      })
  )
  Promise.all([...jobs, loadEnv("night", "aarfontein_night_2k.hdr"), loadEnv("day", "lythwood_lounge_2k.hdr")]).then(() => {
    if (dead) return
    place()
    applyEnv()
    emit(true)
    ctx.onDone()
  })

  return {
    setDay: (d: boolean) => {
      isDay = d
      applyEnv()
    },
    dispose: () => {
      dead = true
      pmrem.dispose()
    },
  }
}

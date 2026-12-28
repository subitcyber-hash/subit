import * as THREE from "three"

// The house around the workshop: a two-storey cutaway on a small night-time plot. The workroom (y 0..10) is the upper floor;
// the ground floor (y -10..0) is a living room + kitchen corner with a TV that opens "favourites". Everything is drawn in code.

type Tex = { c: HTMLCanvasElement; g: CanvasRenderingContext2D; t: THREE.CanvasTexture }
type Mat = THREE.MeshStandardMaterial
export type HouseEnv = {
  scene: THREE.Scene
  room: THREE.Group
  M: (color: number | string, rough?: number, metal?: number, emissive?: number | string, ei?: number) => Mat
  box: (p: THREE.Object3D, w: number, h: number, d: number, m: THREE.Material, x?: number, y?: number, z?: number) => THREE.Mesh
  cyl: (p: THREE.Object3D, rt: number, rb: number, h: number, m: THREE.Material, x?: number, y?: number, z?: number, seg?: number) => THREE.Mesh
  add: (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x?: number, y?: number, z?: number) => THREE.Mesh
  canvasTex: (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => Tex
  rnd: (n: number) => number
  palette: string[]
  accent: string
  glowTex: THREE.Texture
  coarse: boolean
  maps: { floor: THREE.Texture; wall: THREE.Texture; rug: THREE.Texture }
  track: (t: Tex) => void
}
export type HouseApi = {
  update: (t: number, dt: number) => void
  lights: { gf: THREE.PointLight; tv: THREE.PointLight; kitchen: THREE.PointLight; porch: THREE.PointLight; moon: THREE.DirectionalLight }
  setDay: (day: boolean) => void
  sky: THREE.Object3D[]
  mats: { siding: THREE.MeshStandardMaterial; roof: THREE.MeshStandardMaterial; ground: THREE.Mesh }
  gf: THREE.Group
  tvG: THREE.Group
  tvScreen: THREE.Mesh
  proc: { sofa: THREE.Group; kitchen: THREE.Group; tv: THREE.Group; bookshelf: THREE.Group }
}

export function buildHouse(env: HouseEnv): HouseApi {
  const { scene, room, M, box, cyl, add, canvasTex, rnd, palette, glowTex, coarse, maps } = env
  const track = env.track
  const house = new THREE.Group()
  scene.add(house)
  const updaters: ((t: number, dt: number) => void)[] = []

  // ---------- materials ----------
  const siding = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#6f7f8f"
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = "rgba(0,0,0,.28)"
      g.fillRect(0, y, w, 3)
      g.fillStyle = "rgba(255,255,255,.05)"
      g.fillRect(0, y + 3, w, 4)
    }
    for (let i = 0; i < 300; i++) {
      g.fillStyle = `rgba(0,0,0,${rnd(i) * 0.06})`
      g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1 + rnd(i + 3) * 8, 1)
    }
  })
  siding.t.wrapS = siding.t.wrapT = THREE.RepeatWrapping
  siding.t.repeat.set(5, 3)
  track(siding)
  const sidingMat = new THREE.MeshStandardMaterial({ map: siding.t, roughness: 0.9 })
  const roofTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#3b3330"
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 16)
      for (let x = (y / 16) % 2 ? 0 : 16; x < w + 32; x += 32) {
        g.fillStyle = `hsl(18 12% ${16 + rnd(x * 3 + y) * 10}%)`
        g.fillRect(x - 15, y + 1, 30, 14)
      }
  })
  roofTex.t.wrapS = roofTex.t.wrapT = THREE.RepeatWrapping
  roofTex.t.repeat.set(6, 2)
  track(roofTex)
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex.t, roughness: 0.95 })
  const grassTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#1d3a24"
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `hsl(${105 + rnd(i) * 30} ${35 + rnd(i + 4) * 20}% ${14 + rnd(i + 7) * 14}%)`
      g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 1.5, 3 + rnd(i + 3) * 5)
    }
  })
  grassTex.t.wrapS = grassTex.t.wrapT = THREE.RepeatWrapping
  grassTex.t.repeat.set(36, 36)
  track(grassTex)
  const gfWall = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#b9ab94"
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${rnd(i) > 0.5 ? "255,250,235" : "60,40,20"},${rnd(i + 9) * 0.05})`
      g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2 + rnd(i + 5) * 6, 1 + rnd(i + 7) * 3)
    }
  })
  gfWall.t.wrapS = gfWall.t.wrapT = THREE.RepeatWrapping
  gfWall.t.repeat.set(6, 2)
  track(gfWall)
  const gfWallMat = new THREE.MeshStandardMaterial({ map: gfWall.t, roughness: 0.95 })
  const workWallMat = new THREE.MeshStandardMaterial({ map: maps.wall, roughness: 0.95 })
  const plaster = M(0xd8ccb6, 0.95)
  const trim = M(0x1a120c, 0.6)

  const walls = (parent: THREE.Object3D, w: number, h: number, d: number, mats: THREE.Material[], x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats)
    m.position.set(x, y, z)
    parent.add(m)
    return m
  }
  const plain = M(0x8a7f70, 0.95)
  const inner = (i: THREE.Material, o: THREE.Material, face: "px" | "nx" | "pz" | "nz") => {
    const arr: THREE.Material[] = [plain, plain, plain, plain, plain, plain]
    const idx = { px: 0, nx: 1, pz: 4, nz: 5 }
    const opp = { px: 1, nx: 0, pz: 5, nz: 4 }
    arr[idx[face]] = i
    arr[opp[face]] = o
    return arr
  }

  // ---------- floors with the stairwell hole ----------
  const HX0 = 10
  const HX1 = 14
  const HZ0 = 5
  const HZ1 = 16
  const slab = (y: number, mat: THREE.Material, down: boolean) => {
    const s = down ? 1 : -1
    const sh = new THREE.Shape()
    sh.moveTo(-16, s * -7)
    sh.lineTo(16, s * -7)
    sh.lineTo(16, s * 17)
    sh.lineTo(-16, s * 17)
    sh.lineTo(-16, s * -7)
    const hole = new THREE.Path()
    hole.moveTo(HX0, s * HZ0)
    hole.lineTo(HX0, s * HZ1)
    hole.lineTo(HX1, s * HZ1)
    hole.lineTo(HX1, s * HZ0)
    hole.lineTo(HX0, s * HZ0)
    sh.holes.push(hole)
    const g = new THREE.ShapeGeometry(sh)
    g.rotateX(down ? Math.PI / 2 : -Math.PI / 2)
    const m = new THREE.Mesh(g, mat)
    m.position.y = y
    return m
  }
  maps.floor.repeat.set(1 / 4.5, 1 / 4.5)
  const floorMesh = slab(0, new THREE.MeshStandardMaterial({ map: maps.floor, roughness: 0.78, metalness: 0.02 }), false)
  floorMesh.receiveShadow = true
  room.add(floorMesh)
  const ceilGF = slab(-0.5, plaster, true)
  house.add(ceilGF)
  box(house, 32.8, 0.5, 0.4, trim, 0, -0.25, 17.2) // slab edge
  box(house, 0.4, 0.5, 24.4, trim, -16.2, -0.25, 5)
  box(house, 0.4, 0.5, 24.4, trim, 16.2, -0.25, 5)
  // stairwell edges + railing
  box(house, 0.4, 0.5, HZ1 - HZ0, trim, HX0 - 0.2, -0.25, (HZ0 + HZ1) / 2)
  box(house, 0.4, 0.5, HZ1 - HZ0, trim, HX1 + 0.2, -0.25, (HZ0 + HZ1) / 2)
  const rail = M(0x2a1d14, 0.6)
  for (const x of [HX0 - 0.1, HX1 + 0.1]) {
    box(house, 0.12, 0.12, HZ1 - HZ0, rail, x, 3, (HZ0 + HZ1) / 2)
    for (let z = HZ0; z <= HZ1; z += 1.1) box(house, 0.1, 3, 0.1, rail, x, 1.5, z)
  }
  box(house, HX1 - HX0, 0.12, 0.12, rail, (HX0 + HX1) / 2, 3, HZ0)

  // ---------- walls (boxes so they're solid from outside, siding outside / paint inside) ----------
  // upstairs workroom
  walls(house, 0.4, 10, 24.4, inner(workWallMat, sidingMat, "px"), -16.2, 5, 5)
  walls(house, 0.4, 10, 24.4, inner(workWallMat, sidingMat, "nx"), 16.2, 5, 5)
  walls(house, 32.8, 10, 0.4, inner(workWallMat, sidingMat, "pz"), 0, 5, -7.2)
  // ground floor
  walls(house, 0.4, 10, 24.4, inner(gfWallMat, sidingMat, "px"), -16.2, -5, 5)
  walls(house, 0.4, 10, 24.4, inner(gfWallMat, sidingMat, "nx"), 16.2, -5, 5)
  walls(house, 32.8, 10, 0.4, inner(gfWallMat, sidingMat, "pz"), 0, -5, -7.2)
  // ground floor front wall: left part with the door opening, the rest is cut away
  const frontMat = inner(gfWallMat, sidingMat, "nz")
  frontMat[4] = sidingMat
  walls(house, 3.8, 9.8, 0.4, frontMat, -14.5, -5.1, 17.2)
  walls(house, 3.4, 9.8, 0.4, frontMat, -7.7, -5.1, 17.2)
  walls(house, 3.2, 3.2, 0.4, frontMat, -11, -1.6, 17.2)
  // upstairs wainscot + trim (inside)
  const wain = M(0x2c2119, 0.7)
  box(house, 32, 2.3, 0.15, wain, 0, 1.15, -6.95)
  box(house, 32, 0.14, 0.2, trim, 0, 2.33, -6.92)
  box(house, 0.15, 2.3, 24, wain, -15.95, 1.15, 5)
  box(house, 0.15, 2.3, 24, wain, 15.95, 1.15, 5)
  // upstairs front: a low balcony rail only (the wall is cut away)
  for (let x = -16; x <= 16; x += 2) box(house, 0.1, 3, 0.1, rail, x, 1.5, 17)
  box(house, 32, 0.14, 0.14, rail, 0, 3, 17)
  box(house, 32, 0.1, 0.1, rail, 0, 1.2, 17)
  // ground floor base trim
  box(house, 32, 0.5, 0.15, wain, 0, -9.75, -6.95)

  // ---------- ceiling (back half only), beams, roof ----------
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(32, 10.5), M(0x20170f, 1))
  ceil.rotation.x = Math.PI / 2
  ceil.position.set(0, 10, -1.75)
  house.add(ceil)
  for (let z = -5.5; z <= 3; z += 3) box(house, 32, 0.5, 0.5, M(0x2a1e15, 0.9), 0, 9.75, z)
  const roofBack = new THREE.Mesh(new THREE.BoxGeometry(33.6, 0.35, 6.9), roofMat)
  roofBack.position.set(0, 11.75, -4.9)
  roofBack.rotation.x = -0.543
  house.add(roofBack)
  const roofFront = new THREE.Mesh(new THREE.BoxGeometry(33.6, 0.35, 6.5), roofMat)
  roofFront.position.set(0, 11.75, 0.75)
  roofFront.rotation.x = 0.566
  house.add(roofFront)
  for (const x of [-16.2, 16.2]) {
    const tri = new THREE.Shape()
    tri.moveTo(-7.4, 0)
    tri.lineTo(-2, 3.5)
    tri.lineTo(3.4, 0)
    tri.lineTo(-7.4, 0)
    const gm = new THREE.ExtrudeGeometry(tri, { depth: 0.4, bevelEnabled: false })
    gm.rotateY(-Math.PI / 2)
    const m = new THREE.Mesh(gm, sidingMat)
    m.position.set(x + 0.2, 10, 0)
    house.add(m)
  }
  // exposed rafters along the cut front edge
  for (let x = -15; x <= 15; x += 3) {
    const r = box(house, 0.25, 0.25, 6.3, M(0x2a1e15, 0.9), x, 11.6, 0.65)
    r.rotation.x = 0.566
  }

  // ---------- ground + exterior ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: grassTex.t, roughness: 1 }))
  ground.rotation.x = -Math.PI / 2
  ground.position.set(0, -10, 20)
  ground.receiveShadow = true
  scene.add(ground)
  const stone = M(0x8a8f96, 0.9)
  for (let i = 0; i < 12; i++) box(house, 2.4, 0.12, 2.0, stone, -11 + Math.sin(i * 0.8) * 0.25, -9.94, 21 + i * 2.5).rotation.y = (rnd(i) - 0.5) * 0.12
  // door + steps + porch light
  const door = new THREE.Group()
  door.position.set(-12.4, -10, 17.2)
  door.rotation.y = 1.0
  house.add(door)
  box(door, 2.8, 6.6, 0.18, M(0x5a2f22, 0.55), 1.4, 3.3, 0)
  box(door, 2.2, 2.2, 0.06, M(0x4a2519, 0.55), 1.4, 4.6, 0.1)
  box(door, 2.2, 2.2, 0.06, M(0x4a2519, 0.55), 1.4, 1.8, 0.1)
  add(door, new THREE.SphereGeometry(0.12, 10, 10), M(0xd9b13a, 0.3, 0.9), 2.5, 3.2, 0.2)
  box(house, 3.6, 0.2, 0.3, M(0x2a1d14, 0.7), -11, -3.3, 17.5) // door header
  for (let i = 0; i < 3; i++) box(house, 4.4, 0.35, 1.2, stone, -11, -9.83 + i * 0.35, 18.3 + (2 - i) * 1.0).castShadow = true
  const porchGroup = new THREE.Group()
  porchGroup.position.set(-7.2, -4.6, 17.7)
  house.add(porchGroup)
  box(porchGroup, 0.5, 0.2, 0.5, M(0x1a1a1a, 0.5, 0.6), 0, 0.6, 0)
  cyl(porchGroup, 0.25, 0.35, 0.7, M(0xffe4b0, 0.3, 0, 0xffd28a, 2.2), 0, 0.1, 0.3, 12)
  const porchGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc27a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }))
  porchGlow.scale.set(4, 4, 1)
  porchGlow.position.set(0, 0.1, 0.4)
  porchGroup.add(porchGlow)
  const porch = new THREE.PointLight(0xffc98a, coarse ? 0 : 45, 14, 2)
  porch.position.set(-7.2, -5, 19)
  house.add(porch)
  // fence
  const fenceM = M(0xcfc6b4, 0.8)
  const fence = (x0: number, z0: number, x1: number, z1: number) => {
    const len = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.floor(len / 1.4)
    const ang = Math.atan2(x1 - x0, z1 - z0)
    for (let i = 0; i <= n; i++) {
      const f = i / n
      const p = box(house, 0.22, 2.2, 0.12, fenceM, x0 + (x1 - x0) * f, -8.9, z0 + (z1 - z0) * f)
      p.rotation.y = ang
    }
    for (const y of [-9.3, -8.2]) {
      const r = box(house, 0.1, 0.18, len, fenceM, (x0 + x1) / 2, y, (z0 + z1) / 2)
      r.rotation.y = ang
    }
  }
  fence(-26, 52, -14, 52)
  fence(-8, 52, 26, 52)
  fence(-26, 52, -26, 2)
  fence(26, 52, 26, 2)
  fence(-26, 2, -17, 2)
  fence(17, 2, 26, 2)
  // tree
  const tree = new THREE.Group()
  tree.position.set(23, -10, 14)
  house.add(tree)
  cyl(tree, 0.55, 0.85, 5.5, M(0x4a3425, 1), 0, 2.75, 0, 8)
  const leaf = [M(0x1f4d2a, 0.9), M(0x275c33, 0.9), M(0x1b4425, 0.9)]
  ;[
    [0, 7, 0, 3.2],
    [-1.8, 6, 0.8, 2.4],
    [1.9, 6.3, -0.6, 2.5],
    [0.2, 8.8, 0.3, 2.1],
  ].forEach((p, i) => add(tree, new THREE.IcosahedronGeometry(p[3], 1), leaf[i % 3], p[0], p[1], p[2]))
  for (const [x, z, s] of [[-20, 12, 1.1], [-21, 24, 0.9], [20, 30, 1]]) {
    add(house, new THREE.IcosahedronGeometry(1.3 * s, 1), leaf[0], x, -9, z)
  }

  // ---------- sky: stars, moon, distant city ----------
  const sky: THREE.Object3D[] = []
  const starN = 520
  const sp = new Float32Array(starN * 3)
  for (let i = 0; i < starN; i++) {
    const a = rnd(i) * Math.PI * 2
    const e = 0.12 + rnd(i + 1) * 1.3
    const r = 150
    sp[i * 3] = Math.cos(a) * Math.cos(e) * r
    sp[i * 3 + 1] = Math.sin(e) * r - 10
    sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r
  }
  const sg = new THREE.BufferGeometry()
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3))
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false, depthWrite: false }))
  scene.add(stars)
  sky.push(stars)
  const moonTex = canvasTex(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2)
    r.addColorStop(0, "rgba(255,255,245,1)")
    r.addColorStop(0.18, "rgba(250,250,235,1)")
    r.addColorStop(0.2, "rgba(200,215,255,.35)")
    r.addColorStop(1, "rgba(120,150,255,0)")
    g.fillStyle = r
    g.fillRect(0, 0, w, h)
  })
  track(moonTex)
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex.t, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }))
  moon.scale.set(34, 34, 1)
  moon.position.set(-60, 52, -110)
  scene.add(moon)
  sky.push(moon)
  const cityN = 320
  const cp = new Float32Array(cityN * 3)
  const cc = new Float32Array(cityN * 3)
  for (let i = 0; i < cityN; i++) {
    cp[i * 3] = (rnd(i) - 0.5) * 260
    cp[i * 3 + 1] = -9.6 + Math.pow(rnd(i + 1), 2.2) * 16
    cp[i * 3 + 2] = -120 - rnd(i + 2) * 30
    const c = new THREE.Color(rnd(i + 3) > 0.7 ? 0xbfd7ff : 0xffc27a)
    cc[i * 3] = c.r
    cc[i * 3 + 1] = c.g
    cc[i * 3 + 2] = c.b
  }
  const cg = new THREE.BufferGeometry()
  cg.setAttribute("position", new THREE.BufferAttribute(cp, 3))
  cg.setAttribute("color", new THREE.BufferAttribute(cc, 3))
  const city = new THREE.Points(cg, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, fog: false, depthWrite: false }))
  scene.add(city)
  sky.push(city)
  const ridge = new THREE.Shape()
  ridge.moveTo(-420, -30)
  for (let i = 0; i <= 80; i++) {
    const x = -420 + (i / 80) * 840
    ridge.lineTo(x, -6 + Math.sin(i * 0.37) * 3 + Math.sin(i * 0.11 + 1) * 6 + rnd(i + 40) * 2.5)
  }
  ridge.lineTo(420, -30)
  const hills = new THREE.Mesh(new THREE.ShapeGeometry(ridge), new THREE.MeshBasicMaterial({ color: 0x070b1a, fog: false }))
  hills.position.set(0, 0, -140)
  scene.add(hills)
  sky.push(hills)
  const fillLight = new THREE.DirectionalLight(0x8aa4e8, 0.45)
  fillLight.position.set(-20, 14, 60)
  scene.add(fillLight)

  const moonLight = new THREE.DirectionalLight(0x9db4ff, 0.7)
  moonLight.position.set(-40, 50, 40)
  moonLight.target.position.set(0, 0, 5)
  scene.add(moonLight, moonLight.target)

  // ---------- ground floor ----------
  const gf = new THREE.Group()
  gf.position.y = -10
  house.add(gf)
  const floorGF = new THREE.Mesh(new THREE.PlaneGeometry(32, 24), new THREE.MeshStandardMaterial({ color: 0x6a4a32, roughness: 0.6 }))
  floorGF.rotation.x = -Math.PI / 2
  floorGF.position.set(0, 0.01, 5)
  floorGF.receiveShadow = true
  floorGF.name = "floorGF"
  gf.add(floorGF)
  // kitchen tile
  const tile = canvasTex(256, 256, (g, w, h) => {
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        g.fillStyle = (x + y) % 2 ? "#d8d0c2" : "#b9b09f"
        g.fillRect(x * 32, y * 32, 32, 32)
      }
  })
  tile.t.wrapS = tile.t.wrapT = THREE.RepeatWrapping
  tile.t.repeat.set(2, 2)
  track(tile)
  const tileFloor = add(gf, new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: tile.t, roughness: 0.4 }), -11, 0.02, -2)
  tileFloor.rotation.x = -Math.PI / 2
  tileFloor.receiveShadow = true
  const rug = add(gf, new THREE.PlaneGeometry(11, 7.5), new THREE.MeshStandardMaterial({ map: maps.rug, roughness: 1 }), 3.5, 0.03, 2)
  rug.rotation.x = -Math.PI / 2
  rug.receiveShadow = true
  box(gf, 32, 0.5, 0.15, M(0x2c2119, 0.7), 0, 0.25, -6.95)
  box(gf, 0.15, 0.5, 24, M(0x2c2119, 0.7), -15.95, 0.25, 5)
  box(gf, 0.15, 0.5, 24, M(0x2c2119, 0.7), 15.95, 0.25, 5)

  // TV + console (opens "favourites")
  const tvG = new THREE.Group()
  tvG.userData.focus = "favorites"
  tvG.position.set(3, 0, -6.4)
  gf.add(tvG)
  const tvProc = new THREE.Group()
  tvG.add(tvProc)
  box(tvProc, 7.4, 1.5, 1.3, M(0x3a2a1d, 0.6), 0, 0.75, 0.2)
  box(tvProc, 6.9, 0.08, 1.2, M(0x20150d, 0.6), 0, 1.55, 0.2)
  box(tvProc, 0.2, 0.7, 0.2, M(0x111111, 0.4), 0, 1.9, 0.1)
  box(tvProc, 6.0, 3.5, 0.22, M(0x0b0b0d, 0.35, 0.3), 0, 3.85, 0.1)
  const slides = [
    { t: "CALL OF DUTY", s: "Favourite game", a: "#1c2b1c", b: "#3f5a2e" },
    { t: "MINECRAFT", s: "Favourite game", a: "#2d5a2a", b: "#6aa84f" },
    { t: "ELDEN RING", s: "Favourite game", a: "#1a140a", b: "#b8913a" },
    { t: "ARGENTINA", s: "National team", a: "#75aadb", b: "#ffffff" },
    { t: "BARCELONA", s: "Football club", a: "#a50044", b: "#004d98" },
  ]
  const tvTex = canvasTex(640, 360, () => {})
  track(tvTex)
  let slideIdx = -1
  const drawTV = (t: number) => {
    const idx = (((Math.floor(t / 2.6) % slides.length) + slides.length) % slides.length)
    const pr = (((t % 2.6) + 2.6) % 2.6) / 2.6
    const { g, c } = tvTex
    const s = slides[idx]
    if (idx !== slideIdx) slideIdx = idx
    const gr = g.createLinearGradient(0, 0, c.width, c.height)
    gr.addColorStop(0, s.a)
    gr.addColorStop(1, s.b)
    g.fillStyle = gr
    g.fillRect(0, 0, c.width, c.height)
    if (s.t === "ARGENTINA") {
      g.fillStyle = "#fff"
      g.fillRect(0, 120, c.width, 120)
      g.fillStyle = "#f6b40e"
      g.beginPath()
      g.arc(c.width / 2, 180, 26, 0, 6.3)
      g.fill()
    }
    if (s.t === "BARCELONA") {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#a50044" : "#004d98"
        g.fillRect(i * 80, 0, 80, c.height)
      }
    }
    g.fillStyle = "rgba(0,0,0,.35)"
    g.fillRect(0, 230, c.width, 130)
    g.fillStyle = "#fff"
    g.textAlign = "center"
    g.font = "700 58px 'Arial Narrow', Impact, sans-serif"
    g.fillText(s.t, c.width / 2, 296)
    g.font = "600 20px sans-serif"
    g.fillStyle = "rgba(255,255,255,.8)"
    g.fillText(s.s.toUpperCase() + "  ·  CLICK TO OPEN", c.width / 2, 332)
    g.fillStyle = env.accent
    g.fillRect(0, c.height - 6, c.width * pr, 6)
    tvTex.t.needsUpdate = true
  }
  drawTV(0)
  const tvScreen = add(tvG, new THREE.PlaneGeometry(5.8, 3.3), new THREE.MeshBasicMaterial({ map: tvTex.t, toneMapped: false, color: 0xcccccc }), 0, 3.85, 0.22)
  tvScreen.userData.glow = true
  // sofa
  const fabric = M(0x2d5a63, 0.95)
  const sofa = new THREE.Group()
  sofa.position.set(3.5, 0, 7)
  gf.add(sofa)
  box(sofa, 7.4, 1.0, 2.6, fabric, 0, 0.7, 0)
  box(sofa, 7.4, 1.8, 0.7, fabric, 0, 1.7, 1.0)
  for (const sx of [-1, 1]) box(sofa, 0.7, 1.7, 2.6, fabric, sx * 3.85, 1.0, 0)
  for (let i = -1; i <= 1; i++) box(sofa, 2.05, 0.4, 2.0, M(0x3a6e78, 0.95), i * 2.1, 1.4, -0.15)
  box(sofa, 0.9, 0.9, 0.3, M(0xe8b24a, 0.9), -2.6, 1.9, 0.5).rotation.z = 0.2
  // coffee table + football + controller
  box(gf, 3.0, 0.14, 1.5, M(0x6a4a32, 0.5), 3.5, 1.1, 3.4)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(gf, 0.14, 1.05, 0.14, M(0x2a1d14, 0.7), 3.5 + sx * 1.3, 0.55, 3.4 + sz * 0.6)
  const ballTex = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = "#f3f3f3"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#151515"
    for (const [x, y] of [[20, 20], [64, 14], [100, 22], [40, 48], [88, 50]]) {
      g.beginPath()
      for (let k = 0; k < 5; k++) g.lineTo(x + Math.cos((k / 5) * 6.28) * 9, y + Math.sin((k / 5) * 6.28) * 9)
      g.fill()
    }
  })
  track(ballTex)
  add(gf, new THREE.SphereGeometry(0.5, 20, 16), new THREE.MeshStandardMaterial({ map: ballTex.t, roughness: 0.5 }), -1.2, 0.5, 4.2)
  box(gf, 0.55, 0.12, 0.35, M(0x15161a, 0.4), 4.3, 1.24, 3.4)
  // bookshelf with books
  const shelfG = new THREE.Group()
  shelfG.position.set(-4.2, 0, -6.2)
  gf.add(shelfG)
  box(shelfG, 3.4, 6.8, 1.1, M(0x5a3d26, 0.7), 0, 3.4, 0)
  for (let r = 0; r < 5; r++) {
    box(shelfG, 3.2, 0.12, 1.0, M(0x3a2818, 0.7), 0, 0.3 + r * 1.35, 0.05)
    let x = -1.5
    for (let i = 0; i < 12 && x < 1.4; i++) {
      const w = 0.14 + rnd(r * 30 + i) * 0.14
      const h = 0.7 + rnd(r * 30 + i + 3) * 0.45
      box(shelfG, w, h, 0.7, M(`hsl(${Math.floor(rnd(r * 9 + i) * 360)} 35% ${28 + rnd(i + r) * 18}%)`, 0.85), x + w / 2, 0.4 + r * 1.35 + h / 2, 0.15)
      x += w + 0.03
    }
  }
  // floor lamp
  cyl(gf, 0.4, 0.45, 0.1, M(0x151515, 0.5), 9.2, 0.05, -5.4, 12)
  cyl(gf, 0.05, 0.05, 5.6, M(0x151515, 0.5), 9.2, 2.9, -5.4, 6)
  cyl(gf, 0.4, 0.7, 0.9, M(0xf2dcb0, 0.8, 0, 0xffd89a, 1.6), 9.2, 5.9, -5.4, 14)
  // kitchen
  const kit = new THREE.Group()
  gf.add(kit)
  const cab = M(0xe6e0d2, 0.55)
  box(kit, 8.2, 3.0, 1.7, cab, -9.5, 1.5, -6.0)
  box(kit, 8.4, 0.16, 1.9, M(0x2a2a2e, 0.35, 0.2), -9.5, 3.05, -6.0)
  box(kit, 1.6, 0.06, 1.1, M(0x1a1a1a, 0.4), -7.8, 3.15, -6.0)
  for (let i = 0; i < 4; i++) cyl(kit, 0.22, 0.22, 0.04, M(0x333333, 0.3, 0.5), -8.2 + (i % 2) * 0.8 - 0.0, 3.19, -6.3 + Math.floor(i / 2) * 0.55, 14)
  box(kit, 1.5, 0.05, 1.0, M(0xbfc3c9, 0.25, 0.9), -11.2, 3.15, -6.0)
  box(kit, 8.2, 2.6, 1.0, cab, -9.5, 6.6, -6.4)
  for (let i = 0; i < 4; i++) box(kit, 0.05, 2.4, 0.05, M(0x9aa0a8, 0.4, 0.8), -13 + i * 2.05, 6.6, -5.88)
  const fridge = box(kit, 2.3, 6.6, 2.1, M(0xcfd3d8, 0.35, 0.5), -14.6, 3.3, -5.7)
  void fridge
  box(kit, 0.08, 2.4, 0.12, M(0x8a8f96, 0.4, 0.8), -13.4, 4.2, -4.6)
  // table + stools
  cyl(kit, 1.6, 1.6, 0.18, M(0x8a6240, 0.55), -10.5, 2.6, 3.5, 24)
  cyl(kit, 0.12, 0.12, 2.5, M(0x2a1d14, 0.7), -10.5, 1.3, 3.5, 8)
  for (const a of [0.4, 2.0, 3.6, 5.2]) {
    const sx = -10.5 + Math.cos(a) * 2.3
    const sz = 3.5 + Math.sin(a) * 2.3
    cyl(kit, 0.5, 0.5, 0.15, M(0x9b2f2f, 0.7), sx, 1.7, sz, 14)
    cyl(kit, 0.06, 0.06, 1.7, M(0x1a1a1a, 0.5), sx, 0.85, sz, 6)
  }
  cyl(kit, 0.3, 0.3, 0.5, M(0xe8c15a, 0.6), -10.5, 2.95, 3.5, 12) // fruit bowl-ish
  // ground-floor window (night)
  const nightWin = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, "#0a1230")
    gr.addColorStop(1, "#27345a")
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(255,255,255,${0.3 + rnd(i) * 0.6})`
      g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h * 0.7, 2, 2)
    }
    g.fillStyle = "#090c18"
    g.fillRect(0, h * 0.78, w, h * 0.22)
    for (let i = 0; i < 18; i++) {
      g.fillStyle = rnd(i) > 0.5 ? "#ffc27a" : "#bfd7ff"
      g.fillRect(rnd(i + 5) * w, h * 0.8 + rnd(i + 6) * 20, 3, 3)
    }
  })
  track(nightWin)
  const win = new THREE.Group()
  win.position.set(-15.9, 5.2, 0)
  win.rotation.y = Math.PI / 2
  gf.add(win)
  add(win, new THREE.PlaneGeometry(3.4, 3.6), new THREE.MeshBasicMaterial({ map: nightWin.t, toneMapped: false }), 0, 0, 0.02)
  for (const [w, h, x, y] of [[3.8, 0.2, 0, 1.9], [3.8, 0.2, 0, -1.9], [0.2, 4, 1.8, 0], [0.2, 4, -1.8, 0], [0.12, 3.6, 0, 0], [3.4, 0.12, 0, 0]]) box(win, w, h, 0.12, M(0xe9e4d8, 0.5), x, y, 0)
  // stairs (with the railing already around the upstairs hole)
  const stairM = M(0x7a5634, 0.65)
  for (let i = 0; i < 10; i++) {
    const top = 1 + i
    box(gf, 4.0, 0.22, 1.0, stairM, 12, top - 0.11, 15.5 - i)
    box(gf, 4.0, top, 0.9, M(0x4a3422, 0.8), 12, top / 2 - 0.11, 15.5 - i - 0.05)
  }
  box(gf, 0.2, 10.6, 0.2, rail, 9.9, 5.3, 16)
  // lights
  const gfLamp = new THREE.PointLight(0xffd29a, 150, 26, 2)
  gfLamp.position.set(3, 8.2, 3)
  gf.add(gfLamp)
  const lampBulb = cyl(gf, 0.5, 0.9, 0.6, M(0x2a2a2a, 0.5, 0.6), 3, 8.9, 3, 18)
  void lampBulb
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc27a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }))
  lampGlow.scale.set(4, 4, 1)
  lampGlow.position.set(3, 8.4, 3)
  gf.add(lampGlow)
  const tvLight = new THREE.PointLight(0x9cc4ff, 34, 16, 2)
  tvLight.position.set(3, 4, -3.5)
  gf.add(tvLight)
  const kitchenLight = new THREE.PointLight(0xfff0d0, coarse ? 0 : 70, 16, 2)
  kitchenLight.position.set(-10, 8, -2)
  gf.add(kitchenLight)

  let lastTV = -1
  updaters.push((t) => {
    // TV refresh ~8 fps
    const tick = Math.floor(t * 8)
    if (tick !== lastTV) {
      lastTV = tick
      drawTV(t)
    }
    tvLight.intensity = 30 + Math.sin(t * 7) * 3 + Math.sin(t * 2.3) * 4
  })

  return {
    update: (t, dt) => updaters.forEach((u) => u(t, dt)),
    lights: { gf: gfLamp, tv: tvLight, kitchen: kitchenLight, porch, moon: moonLight },
    setDay: (day) => {
      moonLight.intensity = day ? 1.2 : 0.7
    },
    sky,
    mats: { siding: sidingMat, roof: roofMat, ground },
    gf,
    tvG,
    tvScreen,
    proc: { sofa, kitchen: kit, tv: tvProc, bookshelf: shelfG },
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Workroom decor and desk props
// ---------------------------------------------------------------------------------------------------------------
export type DecorEnv = HouseEnv & { stations: THREE.Group[]; leds: Mat[] }
export type DecorApi = { update: (t: number, dt: number) => void; fan: THREE.PointLight; proc: { plant: THREE.Group; sofa: THREE.Group; trophies: THREE.Group; ring: THREE.Group } }

export function buildDecor(env: DecorEnv): DecorApi {
  const { scene, room, M, box, cyl, add, canvasTex, rnd, palette, glowTex, coarse, stations, leds, track } = env
  const accentCol = new THREE.Color(env.accent)
  const ups: ((t: number, dt: number) => void)[] = []
  const steel = M(0xbfc3c9, 0.35, 0.8)
  const black = M(0x111214, 0.4, 0.3)

  // ----- LED strips under the ceiling edge -----
  const led = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: accentCol, emissiveIntensity: 1.7 })
  leds.push(led)
  box(room, 31.6, 0.08, 0.1, led, 0, 9.55, -6.85)
  box(room, 0.1, 0.08, 23.6, led, -15.85, 9.55, 5)
  box(room, 0.1, 0.08, 23.6, led, 15.85, 9.55, 5)
  

  // ----- Argentina flag + Barcelona scarf on the back wall, left corner -----
  const flag = canvasTex(300, 190, (g, w, h) => {
    g.fillStyle = "#75aadb"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#fff"
    g.fillRect(0, h / 3, w, h / 3)
    g.fillStyle = "#f6b40e"
    g.beginPath()
    g.arc(w / 2, h / 2, 17, 0, 6.3)
    g.fill()
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.28
      g.strokeStyle = "#f6b40e"
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(w / 2 + Math.cos(a) * 20, h / 2 + Math.sin(a) * 20)
      g.lineTo(w / 2 + Math.cos(a) * 30, h / 2 + Math.sin(a) * 30)
      g.stroke()
    }
  })
  track(flag)
  add(room, new THREE.PlaneGeometry(3.0, 1.9), new THREE.MeshStandardMaterial({ map: flag.t, roughness: 0.9, side: THREE.DoubleSide }), -14.2, 6.2, -6.88)
  box(room, 3.2, 0.1, 0.1, M(0x2a1d14, 0.6), -14.2, 7.2, -6.8)
  const scarf = canvasTex(80, 300, (g, w, h) => {
    for (let i = 0; i < 12; i++) {
      g.fillStyle = i % 2 ? "#a50044" : "#004d98"
      g.fillRect(0, i * 22, w, 22)
    }
    g.fillStyle = "#f2c200"
    g.fillRect(0, 0, w, 6)
    g.fillRect(0, h - 6, w, 6)
    for (let x = 0; x < w; x += 6) {
      g.fillStyle = "#e8e0c8"
      g.fillRect(x, h - 14, 3, 14)
    }
  })
  track(scarf)
  add(room, new THREE.PlaneGeometry(0.8, 3.4), new THREE.MeshStandardMaterial({ map: scarf.t, roughness: 1, side: THREE.DoubleSide }), -11.9, 5.6, -6.88)
  cyl(room, 0.05, 0.05, 0.9, M(0xb88a5a, 0.6), -11.9, 7.35, -6.8, 6).rotation.z = Math.PI / 2

  // ----- posters (anime-style art) above the drafting table -----
  const poster = (kind: number) =>
    canvasTex(300, 420, (g, w, h) => {
      if (kind === 0) {
        const gr = g.createLinearGradient(0, 0, 0, h)
        gr.addColorStop(0, "#27163f")
        gr.addColorStop(0.55, "#e0527a")
        gr.addColorStop(1, "#ffb36b")
        g.fillStyle = gr
        g.fillRect(0, 0, w, h)
        g.fillStyle = "#ffe9b0"
        g.beginPath()
        g.arc(w / 2, 190, 62, 0, 6.3)
        g.fill()
        g.fillStyle = "#1a0f2b"
        g.beginPath()
        g.moveTo(0, h)
        g.lineTo(0, 300)
        g.lineTo(80, 240)
        g.lineTo(150, 300)
        g.lineTo(230, 220)
        g.lineTo(w, 290)
        g.lineTo(w, h)
        g.fill()
        g.fillStyle = "#b0172e"
        g.fillRect(70, 120, 160, 10)
        g.fillRect(84, 140, 132, 8)
        g.fillRect(92, 120, 12, 120)
        g.fillRect(196, 120, 12, 120)
      } else if (kind === 1) {
        g.fillStyle = "#0a0f24"
        g.fillRect(0, 0, w, h)
        for (let i = 0; i < 22; i++) {
          const bw = 18 + rnd(i) * 26
          const bh = 90 + rnd(i + 3) * 200
          const bx = i * 14
          g.fillStyle = `hsl(${220 + rnd(i) * 40} 40% ${10 + rnd(i + 1) * 10}%)`
          g.fillRect(bx, h - bh, bw, bh)
          for (let k = 0; k < 14; k++) {
            g.fillStyle = rnd(i * 9 + k) > 0.5 ? "#ff4fd8" : "#37e8ff"
            g.fillRect(bx + 3 + rnd(k + i) * (bw - 8), h - bh + 8 + rnd(k * 3 + i) * (bh - 16), 3, 3)
          }
        }
        g.fillStyle = "#ff4fd8"
        g.font = "700 34px 'Arial Narrow', Impact, sans-serif"
        g.textAlign = "center"
        g.fillText("NEON NIGHT", w / 2, 60)
      } else {
        g.fillStyle = "#cfe6f2"
        g.fillRect(0, 0, w, h)
        g.strokeStyle = "#4a3426"
        g.lineWidth = 8
        g.beginPath()
        g.moveTo(w, 40)
        g.bezierCurveTo(200, 80, 140, 120, 60, 200)
        g.stroke()
        for (let i = 0; i < 70; i++) {
          g.fillStyle = `rgba(255,${170 + rnd(i) * 50},${195 + rnd(i + 2) * 40},.9)`
          g.beginPath()
          g.arc(70 + rnd(i + 1) * 230, 30 + rnd(i + 3) * 230, 4 + rnd(i + 5) * 7, 0, 6.3)
          g.fill()
        }
      }
    })
  const g3 = stations[3]
  ;[-0.9, 1.3].forEach((x, i) => {
    const pt = poster(i)
    track(pt)
    box(g3, 1.55, 2.2, 0.06, M(0x15100c, 0.5), x, 4.9, -1.42)
    add(g3, new THREE.PlaneGeometry(1.4, 2.05), new THREE.MeshStandardMaterial({ map: pt.t, roughness: 0.7 }), x, 4.9, -1.38)
  })
  const pt2 = poster(2)
  track(pt2)
  box(g3, 1.55, 2.2, 0.06, M(0x15100c, 0.5), -2.45, 4.9, -1.42)
  add(g3, new THREE.PlaneGeometry(1.4, 2.05), new THREE.MeshStandardMaterial({ map: pt2.t, roughness: 0.7 }), -2.45, 4.9, -1.38)

  // ----- coding bench props -----
  const g0 = stations[0]
  const keys = canvasTex(256, 96, (g, w, h) => {
    g.fillStyle = "#141519"
    g.fillRect(0, 0, w, h)
    for (let r = 0; r < 5; r++)
      for (let c = 0; c < 16; c++) {
        g.fillStyle = `hsl(${(c * 22 + r * 40) % 360} 85% 55%)`
        g.fillRect(6 + c * 15.4, 6 + r * 16.5, 12.4, 12.4)
        g.fillStyle = "#1d1f26"
        g.fillRect(8 + c * 15.4, 8 + r * 16.5, 8.4, 8.4)
      }
  })
  track(keys)
  const kb = add(g0, new THREE.PlaneGeometry(1.74, 0.6), new THREE.MeshBasicMaterial({ map: keys.t, toneMapped: false, color: 0xbbbbbb }), 0.1, 2.585, 0.55)
  kb.rotation.x = -Math.PI / 2
  box(g0, 1.84, 0.03, 0.66, led, 0.1, 2.5, 0.55)
  box(g0, 1.1, 0.02, 0.9, M(0x1a1b20, 0.9), -1.15, 2.51, 0.6) // mouse pad
  const mouse = box(g0, 0.18, 0.08, 0.3, M(0x25272c, 0.4), -1.15, 2.56, 0.6)
  mouse.rotation.y = 0.1
  // headphones on a stand
  cyl(g0, 0.28, 0.3, 0.06, black, -2.0, 2.53, -0.55, 12)
  cyl(g0, 0.04, 0.04, 0.9, black, -2.0, 2.98, -0.55, 6)
  const band = add(g0, new THREE.TorusGeometry(0.34, 0.045, 8, 20, Math.PI), M(0x1d1f26, 0.5), -2.0, 3.28, -0.55)
  void band
  for (const sx of [-1, 1]) cyl(g0, 0.18, 0.18, 0.14, M(0xb52d28, 0.5), -2.0 + sx * 0.34, 3.2, -0.55, 14).rotation.z = Math.PI / 2
  // energy drink can
  const can = canvasTex(128, 64, (g, w, h) => {
    g.fillStyle = "#101010"
    g.fillRect(0, 0, w, h)
    g.fillStyle = "#7cff3d"
    g.fillRect(0, 0, w, 10)
    g.fillRect(0, h - 10, w, 10)
    g.font = "700 26px sans-serif"
    g.textAlign = "center"
    g.fillStyle = "#9bff5e"
    g.fillText("VOLT", w / 2, 40)
  })
  track(can)
  const canM = add(g0, new THREE.CylinderGeometry(0.14, 0.14, 0.5, 16), new THREE.MeshStandardMaterial({ map: can.t, roughness: 0.3, metalness: 0.6 }), 1.0, 2.85, 0.1)
  canM.rotation.y = 2.4
  // mug steam
  const steam: THREE.Sprite[] = []
  for (let i = 0; i < 5; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xdfe8f0, transparent: true, opacity: 0.2, depthWrite: false }))
    sp.scale.set(0.35, 0.35, 1)
    g0.add(sp)
    steam.push(sp)
  }
  ups.push((t) => {
    steam.forEach((sp, i) => {
      const k = (t * 0.35 + i / steam.length) % 1
      sp.position.set(1.7 + Math.sin(t * 1.3 + i * 2) * 0.06 * k, 2.95 + k * 1.1, 0.6)
      sp.scale.setScalar(0.25 + k * 0.5)
      ;(sp.material as THREE.SpriteMaterial).opacity = 0.22 * (1 - k) * Math.min(1, k * 6)
    })
  })

  // ----- web design: graphics tablet -----
  const g1 = stations[1]
  const tab = new THREE.Group()
  tab.position.set(1.45, 2.53, 0.85)
  tab.rotation.y = -0.2
  g1.add(tab)
  box(tab, 1.25, 0.05, 0.8, M(0x16171b, 0.4, 0.3), 0, 0, 0)
  box(tab, 0.95, 0.012, 0.55, M(0x23252c, 0.3), 0.05, 0.03, 0)
  box(tab, 0.05, 0.04, 0.5, led, -0.55, 0.03, 0)
  const pen = cyl(tab, 0.018, 0.018, 0.55, M(0xe8e8ec, 0.4), 0.2, 0.06, 0.1, 8)
  pen.rotation.z = Math.PI / 2
  pen.rotation.y = 0.5

  // ----- video: phone on a stand + ring light -----
  const g2 = stations[2]
  cyl(g2, 0.25, 0.28, 0.05, black, 1.3, 2.52, 0.75, 12)
  cyl(g2, 0.03, 0.03, 0.7, black, 1.3, 2.86, 0.75, 6)
  const phoneTex = canvasTex(128, 224, (g, w, h) => {
    g.fillStyle = "#101216"
    g.fillRect(0, 0, w, h)
    const gr = g.createLinearGradient(0, 0, w, h)
    gr.addColorStop(0, "#ff5d8f")
    gr.addColorStop(1, "#6b4cff")
    g.fillStyle = gr
    g.fillRect(8, 8, w - 16, h - 60)
    g.fillStyle = "#ff3b3b"
    g.beginPath()
    g.arc(26, 26, 6, 0, 6.3)
    g.fill()
    g.fillStyle = "#fff"
    g.font = "700 14px sans-serif"
    g.fillText("REC 00:42", 38, 31)
    g.fillStyle = "#fff"
    g.beginPath()
    g.arc(w / 2, h - 26, 18, 0, 6.3)
    g.fill()
  })
  track(phoneTex)
  const phone = new THREE.Group()
  phone.position.set(1.3, 3.5, 0.75)
  phone.rotation.x = -0.12
  g2.add(phone)
  box(phone, 0.55, 0.95, 0.05, black, 0, 0, 0)
  add(phone, new THREE.PlaneGeometry(0.5, 0.88), new THREE.MeshBasicMaterial({ map: phoneTex.t, toneMapped: false, color: 0xcccccc }), 0, 0, 0.03)
  const ring = new THREE.Group()
  ring.position.set(3.0, 0, 0.6)
  g2.add(ring)
  cyl(ring, 0.06, 0.06, 4.6, steel, 0, 2.3, 0, 8)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.28
    const leg = box(ring, 0.08, 0.08, 1.1, steel, Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5)
    leg.rotation.y = -a + Math.PI / 2
  }
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4e0, emissiveIntensity: 2.2 })
  add(ring, new THREE.TorusGeometry(0.75, 0.07, 10, 40), ringMat, 0, 4.7, 0)
  const ringLight = new THREE.PointLight(0xfff0d8, coarse ? 0 : 20, 9, 2)
  ringLight.position.set(0, 4.7, 0.9)
  ring.add(ringLight)

  // ----- gaming-style props: plant, sofa corner, trophy shelf, camera, window, fan -----
  const plant = new THREE.Group()
  plant.position.set(-13.8, 0, 15.6)
  room.add(plant)
  cyl(plant, 0.8, 0.6, 1.3, M(0xc86a3a, 0.8), 0, 0.65, 0, 14)
  cyl(plant, 0.75, 0.75, 0.05, M(0x2a1d14, 1), 0, 1.3, 0, 14)
  const leafM = [M(0x2f7a4a, 0.7), M(0x3b8f58, 0.7), M(0x256a3c, 0.7)]
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.28 + rnd(i) * 0.4
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), leafM[i % 3])
    lf.scale.set(1, 0.12, 0.62)
    const r = 0.55 + rnd(i + 3) * 0.4
    lf.position.set(Math.cos(a) * r, 1.9 + rnd(i + 5) * 1.6, Math.sin(a) * r)
    lf.rotation.y = -a
    lf.rotation.z = 0.5 + rnd(i) * 0.3
    plant.add(lf)
  }
  // sofa corner along the left wall
  const sofa = new THREE.Group()
  sofa.position.set(-13.4, 0, 12.2)
  room.add(sofa)
  const fab = M(0x3b4a63, 0.95)
  box(sofa, 2.6, 1.0, 5.4, fab, 0, 0.7, 0)
  box(sofa, 0.7, 1.9, 5.4, fab, -1.0, 1.65, 0)
  for (const sz of [-1, 1]) box(sofa, 2.6, 1.6, 0.6, fab, 0, 1.1, sz * 2.9)
  for (let i = -1; i <= 1; i += 2) box(sofa, 1.9, 0.4, 2.3, M(0x4c5d7a, 0.95), 0.2, 1.4, i * 1.2)
  box(sofa, 0.35, 0.8, 0.8, M(0xe8b24a, 0.9), 0.5, 1.9, -1.8).rotation.x = 0.3
  box(sofa, 1.1, 0.12, 2.0, M(0x9b2f2f, 0.95), 1.0, 1.48, 1.4) // blanket
  cyl(room, 0.7, 0.7, 1.4, M(0x8a6240, 0.6), -10.0, 0.7, 12.2, 16) // side table
  cyl(room, 0.12, 0.12, 0.3, M(0xe8e2d4, 0.5), -10.0, 1.55, 12.2, 12)
  // trophy shelf on the right wall
  const ts = new THREE.Group()
  ts.position.set(15.5, 6.6, 10.5)
  room.add(ts)
  box(ts, 0.9, 0.14, 4.4, M(0x7a5634, 0.6), 0, 0, 0)
  for (let i = 0; i < 4; i++) {
    const z = -1.6 + i * 1.05
    cyl(ts, 0.28, 0.34, 0.14, M(0x2a2a2a, 0.5), 0, 0.14, z, 12)
    cyl(ts, 0.07, 0.07, 0.45, M(0xd9b13a, 0.3, 0.9), 0, 0.45, z, 8)
    cyl(ts, 0.34, 0.12, 0.5, M(0xd9b13a, 0.3, 0.9), 0, 0.92, z, 14)
  }
  box(ts, 0.9, 0.14, 4.4, M(0x7a5634, 0.6), 0, -1.5, 0)
  for (let i = 0; i < 5; i++) cyl(ts, 0.22, 0.22, 0.05, M(i % 2 ? 0xc0c0c8 : 0xd9a13a, 0.3, 0.9), 0.35, -1.0, -1.7 + i * 0.85, 16).rotation.z = Math.PI / 2
  // DSLR camera on the About shelf
  const cam = new THREE.Group()
  cam.position.set(-15.3, 5.55, 3.0)
  cam.rotation.y = 0.4
  room.add(cam)
  box(cam, 0.9, 0.55, 0.6, M(0x1b1c20, 0.5), 0, 0.28, 0)
  box(cam, 0.45, 0.14, 0.3, M(0x1b1c20, 0.5), 0, 0.62, 0)
  const lens = cyl(cam, 0.24, 0.24, 0.5, M(0x0e0f12, 0.3, 0.6), 0.65, 0.28, 0, 16)
  lens.rotation.z = Math.PI / 2
  const glass = cyl(cam, 0.18, 0.18, 0.05, M(0x1b2a55, 0.1, 0.9), 0.93, 0.28, 0, 16)
  glass.rotation.z = Math.PI / 2
  // moonlit window on the left wall
  const nightTex = canvasTex(256, 320, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, "#070d28")
    gr.addColorStop(1, "#2a3a66")
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(255,255,255,${0.3 + rnd(i) * 0.7})`
      g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h * 0.65, 2, 2)
    }
    g.fillStyle = "#f4f1dc"
    g.beginPath()
    g.arc(190, 70, 20, 0, 6.3)
    g.fill()
    g.fillStyle = "#070a14"
    for (let i = 0; i < 9; i++) g.fillRect(i * 30, h * 0.72 - rnd(i) * 40, 28, h)
    for (let i = 0; i < 40; i++) {
      g.fillStyle = rnd(i) > 0.5 ? "#ffc27a" : "#bfe0ff"
      g.fillRect(rnd(i + 8) * w, h * 0.78 + rnd(i + 9) * 50, 2, 2)
    }
  })
  track(nightTex)
  const win = new THREE.Group()
  win.position.set(-15.9, 5.8, 8.2)
  win.rotation.y = Math.PI / 2
  room.add(win)
  add(win, new THREE.PlaneGeometry(3.2, 4.0), new THREE.MeshBasicMaterial({ map: nightTex.t, toneMapped: false, color: 0xcccccc }), 0, 0, 0.02)
  for (const [w, h, x, y] of [[3.6, 0.22, 0, 2.05], [3.6, 0.22, 0, -2.05], [0.22, 4.3, 1.7, 0], [0.22, 4.3, -1.7, 0], [0.1, 4, 0, 0], [3.2, 0.1, 0, 0.3]]) box(win, w, h, 0.14, M(0x20170f, 0.5), x, y, 0.04)
  box(win, 4.0, 0.12, 0.3, M(0x7a5634, 0.6), 0, -2.2, 0.15)
  for (const sx of [-1, 1]) box(win, 0.9, 4.6, 0.12, M(0x7a2f2f, 1), sx * 1.95, 0.1, 0.22)
  const shaftTex = canvasTex(64, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h)
    gr.addColorStop(0, "rgba(150,180,255,.9)")
    gr.addColorStop(1, "rgba(150,180,255,0)")
    g.fillStyle = gr
    g.fillRect(0, 0, w, h)
    const mask = g.createLinearGradient(0, 0, w, 0)
    mask.addColorStop(0, "rgba(0,0,0,1)")
    mask.addColorStop(0.2, "rgba(0,0,0,0)")
    mask.addColorStop(0.8, "rgba(0,0,0,0)")
    mask.addColorStop(1, "rgba(0,0,0,1)")
    g.globalCompositeOperation = "destination-out"
    g.fillStyle = mask
    g.fillRect(0, 0, w, h)
  })
  track(shaftTex)
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 9), new THREE.MeshBasicMaterial({ map: shaftTex.t, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  shaft.position.set(-12.6, 3.7, 8.2)
  shaft.rotation.z = 0.62
  room.add(shaft)
  const moonSpot = new THREE.PointLight(0x9ab6ff, coarse ? 0 : 38, 16, 2)
  moonSpot.position.set(-14.5, 5.5, 8.2)
  room.add(moonSpot)
  // ceiling fan with a warm light
  const fan = new THREE.Group()
  fan.position.set(0, 9.4, 0.5)
  room.add(fan)
  cyl(fan, 0.05, 0.05, 0.6, black, 0, 0.5, 0, 6)
  cyl(fan, 0.5, 0.5, 0.3, M(0x2a2a2a, 0.4, 0.6), 0, 0, 0, 16)
  const blades = new THREE.Group()
  blades.position.y = -0.05
  fan.add(blades)
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Group()
    b.rotation.y = (i / 4) * 6.28
    blades.add(b)
    box(b, 1.9, 0.05, 0.46, M(0x7a5634, 0.6), 1.5, 0, 0).rotation.z = 0.05
  }
  cyl(fan, 0.4, 0.55, 0.45, M(0xf2dcb0, 0.8, 0, 0xffd89a, 1.4), 0, -0.4, 0, 16)
  const fanLight = new THREE.PointLight(0xffc98a, coarse ? 30 : 55, 20, 2)
  fanLight.position.set(0, 8.7, 0.5)
  room.add(fanLight)
  const fglow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc27a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }))
  fglow.scale.set(3.6, 3.6, 1)
  fglow.position.set(0, 8.9, 0.5)
  room.add(fglow)
  ups.push((t) => {
    blades.rotation.y = t * 2.2
  })
  void scene
  return { update: (t, dt) => ups.forEach((u) => u(t, dt)), fan: fanLight, proc: { plant, sofa, trophies: ts, ring } }
}

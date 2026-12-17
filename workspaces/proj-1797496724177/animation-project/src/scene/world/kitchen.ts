import * as THREE from 'three'
import { rbox, ball, cyl, bx, mk, toon, toonUnique, canvasTex, basic } from './toon'
import { buildDina, DINA } from './character'
import type { SceneState } from '../../animation/AnimationController'
import { clamp, hash, lerp, smooth } from '../../animation/math'

const COUNTER_TOP = 0.935
const ONION_X = 0.07 // garis potong
const O = new THREE.Vector3(0, 1.04, -0.05)

export function buildKitchen() {
  const root = new THREE.Group()
  // lantai & dinding
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), toon('#CDB89A')); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -1); root.add(floor)
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 6.4), toon('#EFECE6')); wall.position.set(0, 3.2, -1.6); root.add(wall)
  const tileTex = canvasTex(512, 128, (c) => {
    c.fillStyle = '#F7F3EA'; c.fillRect(0, 0, 512, 128)
    c.strokeStyle = '#D6D1C7'; c.lineWidth = 4
    for (let x = 0; x <= 512; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 128); c.stroke() }
    for (let y = 0; y <= 128; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke() }
  })
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.3), new THREE.MeshBasicMaterial({ map: tileTex })); tiles.position.set(0, 1.55, -1.59); root.add(tiles)
  // jendela hangat
  const win = bx(1.2, 1.4, 0.06, '#FFFFFF', 0.012); win.position.set(-2.0, 2.45, -1.56); root.add(win)
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), new THREE.MeshBasicMaterial({ color: '#FFF1B8' })); pane.position.set(-2.0, 2.45, -1.52); root.add(pane)
  const bar1 = bx(0.04, 1.2, 0.02, '#FFFFFF', 0.004); bar1.position.set(-2.0, 2.45, -1.5); root.add(bar1)
  const bar2 = bx(1.0, 0.04, 0.02, '#FFFFFF', 0.004); bar2.position.set(-2.0, 2.45, -1.5); root.add(bar2)
  // rak + toples
  const shelf = rbox(1.7, 0.05, 0.26, '#B98B5E', 0.015, 0.008); shelf.position.set(1.7, 2.35, -1.45); root.add(shelf)
  const jars = ['#E8B838', '#9FB191', '#E5546B', '#7CB9C9']
  jars.forEach((c, i) => { const j = cyl(0.1, 0.1, 0.22 + (i % 2) * 0.06, c, 0.008); j.position.set(1.15 + i * 0.36, 2.48 + (i % 2) * 0.03, -1.45); root.add(j); const lid = cyl(0.105, 0.105, 0.04, '#FFFFFF', 0.006); lid.position.set(1.15 + i * 0.36, 2.62 + (i % 2) * 0.06, -1.45); root.add(lid) })
  // meja dapur
  const base = rbox(4.2, 0.9, 0.8, '#D6D1C7', 0.03, 0.012); base.position.set(0, 0.45, 0.05); root.add(base)
  const slab = rbox(4.3, 0.06, 0.9, '#C8A97E', 0.02, 0.01); slab.position.set(0, 0.9, 0.05); root.add(slab)
  const clothTex = canvasTex(256, 256, (c) => {
    c.fillStyle = '#D8DEC9'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#9FB191'
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2 === 0) c.fillRect(x * 32, y * 32, 32, 32)
  })
  clothTex.wrapS = clothTex.wrapT = THREE.RepeatWrapping; clothTex.repeat.set(4, 1.5)
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.78), new THREE.MeshBasicMaterial({ map: clothTex })); cloth.rotation.x = -Math.PI / 2; cloth.position.set(0, COUNTER_TOP + 0.002, 0.05); root.add(cloth)
  // talenan + bayangan kontak
  const shadowTex = canvasTex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(40,30,30,0.5)'); g.addColorStop(1, 'rgba(40,30,30,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) })
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.7), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.set(0.02, COUNTER_TOP + 0.004, -0.04); root.add(sh)
  const board = rbox(0.66, 0.035, 0.42, '#D9A86A', 0.012, 0.008); board.position.set(0.04, COUNTER_TOP + 0.02, -0.05); root.add(board)
  // mangkuk bawang di kiri + panci di kanan
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon('#7CB9C9')); bowl.position.set(-1.0, COUNTER_TOP + 0.2, 0.0); bowl.material = new THREE.MeshToonMaterial({ color: '#7CB9C9', gradientMap: toon('#fff').gradientMap, side: THREE.DoubleSide }); root.add(bowl)
  for (let i = 0; i < 3; i++) { const o = ball(0.085, '#A8466E', 0.008); o.position.set(-1.0 + (i - 1) * 0.1, COUNTER_TOP + 0.1 + (i === 1 ? 0.07 : 0), 0.0 + (i % 2) * 0.03); root.add(o) }
  const pot = cyl(0.15, 0.15, 0.2, '#B9C3CC', 0.01); pot.position.set(1.15, COUNTER_TOP + 0.1, -0.12); root.add(pot)
  const potLid = cyl(0.155, 0.155, 0.025, '#9AA6B0', 0.008); potLid.position.set(1.15, COUNTER_TOP + 0.21, -0.12); root.add(potLid)

  // bawang
  const onion = new THREE.Group(); root.add(onion)
  const body = ball(0.09, '#A8466E', 0.007); onion.add(body)
  const tip = mk(new THREE.ConeGeometry(0.02, 0.06, 12), toon('#A8466E'), 0.005); tip.position.set(0, 0.095, 0); body.add(tip)
  const cutFace = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), toon('#F4DDE8')); cutFace.rotation.y = Math.PI / 2; onion.add(cutFace)
  const slices: THREE.Group[] = []
  for (let i = 0; i < 14; i++) {
    const g = new THREE.Group()
    const outer = mk(new THREE.CylinderGeometry(0.07, 0.07, 0.02, 20), toon('#A8466E'), 0.003); outer.rotation.z = Math.PI / 2
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.022, 20), toon('#F4DDE8')); inner.rotation.z = Math.PI / 2
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.024, 20), toon('#E7B9D1')); ring.rotation.z = Math.PI / 2
    g.add(outer, inner, ring)
    g.position.set(ONION_X + 0.03 + i * 0.03, COUNTER_TOP + 0.042 + (i % 3) * 0.004, -0.05 + (hash(i) - 0.5) * 0.03)
    g.rotation.y = (hash(i + 9) - 0.5) * 0.3
    g.visible = false; root.add(g); slices.push(g)
  }

  // uap bawang
  const vaporMat = new THREE.MeshBasicMaterial({ color: '#E3D2FF', transparent: true, opacity: 0.38, depthWrite: false })
  const vGeo = new THREE.SphereGeometry(1, 12, 8)
  const puffs: THREE.Mesh[] = []
  for (let i = 0; i < 44; i++) { const m = new THREE.Mesh(vGeo, vaporMat); m.visible = false; root.add(m); puffs.push(m) }

  const dina = buildDina(); root.add(dina.root)
  const faceTarget = new THREE.Vector3(0.02, 1.84, DINA.faceZ + 0.05)

  function update(s: SceneState) {
    root.visible = s.stage === 'kitchen'
    if (!root.visible) return
    const d = s.dina
    dina.update(d)
    // bawang
    const shrink = Math.max(0.28, 1 - d.chops * 0.12)
    body.scale.set(shrink, 1, 1)
    body.position.set(0, 0, 0)
    onion.position.set(ONION_X - 0.09 * shrink, O.y - 0.0, -0.05)
    cutFace.position.set(0.09 * shrink + 0.001, 0, 0)
    cutFace.scale.set(1, 1 - (1 - Math.min(1, shrink * 1.2)) * 0.3, 1)
    const n = Math.min(14, d.chops)
    slices.forEach((sl, i) => { sl.visible = i < n })
    // uap
    const v = s.vapor
    puffs.forEach((p, i) => {
      const life = 3.2
      const ph = ((s.t / life) + hash(i * 3.1)) % 1
      const on = i / puffs.length < v.amount
      p.visible = on
      if (!on) return
      const x0 = ONION_X + (hash(i + 1) - 0.5) * 0.12, y0 = O.y + 0.06
      const rise = ph * 0.9
      const sway = Math.sin(ph * 6 + i) * 0.05 * ph
      const px = x0 + sway, py = y0 + rise, pz = -0.05 + (hash(i + 5) - 0.5) * 0.1
      const k = smooth(ph) * v.toFace
      p.position.set(lerp(px, faceTarget.x + (hash(i) - 0.5) * 0.25, k), lerp(py, faceTarget.y + (hash(i + 2) - 0.5) * 0.14, k), lerp(pz, faceTarget.z + 0.1 + (hash(i + 4)) * 0.2, k))
      const sc = (0.012 + 0.02 * hash(i + 7)) * (0.4 + ph) * (1 - smooth((ph - 0.8) / 0.2))
      p.scale.setScalar(sc)
    })
  }
  return { root, update }
}

import * as THREE from 'three'
import { rbox, mk, toon, toonUnique, gradientBackdrop, bx, basic } from './toon'
import type { SceneState } from '../../animation/AnimationController'
import { clamp, hash, lerp, smooth } from '../../animation/math'

const COLS = [-1.35, -0.45, 0.45, 1.35]
const ROWS = [2.25, 1.35, 0.45, -0.45, -1.35, -2.25]
const KNIFE_T0 = 15.6, KNIFE_T1 = 18.4

export function buildCells() {
  const root = new THREE.Group()
  root.add(gradientBackdrop(40, 70, '#2C5566', '#142631', -3, 40, '#BDE9F2'))
  const cells: { g: THREE.Group; wall: THREE.Group; cyto: THREE.Mesh; vac: THREE.Mesh; cx: number; cy: number; tb: number; i: number; wallMat: THREE.MeshToonMaterial }[] = []
  COLS.forEach((cx, ci) => ROWS.forEach((cy, ri) => {
    const i = ci * ROWS.length + ri
    const g = new THREE.Group(); g.position.set(cx, cy, 0)
    const wallMat = toonUnique('#E9DDB8')
    const wall = mk(new THREE.BoxGeometry(0.82, 0.82, 0.22), wallMat, 0.018)
    const cyto = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.02), toon('#FFF6DE')); cyto.position.z = 0.115
    const vac = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), new THREE.MeshToonMaterial({ color: '#FFE27A', transparent: true, opacity: 0.75, gradientMap: toon('#fff').gradientMap })); vac.position.set(0, 0.12, 0.2)
    g.add(wall, cyto, vac); root.add(g)
    // inner column (|x|=0.45) pecah lebih dulu saat pisau lewat; kolom luar menyusul
    const knifeAtY = lerp(KNIFE_T0, KNIFE_T1, (2.7 - cy) / 5.4)
    const tb = knifeAtY + (Math.abs(cx) > 1 ? 1.0 : 0) + hash(i) * 0.25
    cells.push({ g, wall, cyto, vac, cx, cy, tb, i, wallMat })
  }))
  const N = cells.length
  const enz = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), toon('#FFC400'), N * 3)
  const sul = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), toon('#8E5BD6'), N * 3)
  const gas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#E3D2FF', transparent: true, opacity: 0.8, depthWrite: false }), N * 3)
  ;[enz, sul, gas].forEach((m) => { m.frustumCulled = false; root.add(m) })
  // pisau raksasa
  const blade = bx(0.12, 7.0, 1.2, '#CBD6DF', 0.02); root.add(blade)
  const edge = bx(0.03, 7.0, 1.22, '#F3F7FA', 0.0); root.add(edge)
  const dummy = new THREE.Object3D()

  function update(s: SceneState) {
    root.visible = s.stage === 'cells'
    if (!root.visible) return
    const t = s.t
    const kn = clamp((t - KNIFE_T0) / (KNIFE_T1 - KNIFE_T0))
    const kOut = smooth((t - 18.4) / 1.0)
    const ky = lerp(6.5, -2.9, smooth(kn)) + kOut * 6
    blade.position.set(0, ky + 3.5, 0.35); edge.position.set(0.0, ky + 3.5, 0.35)
    cells.forEach((c) => {
      const dmg = clamp((t - c.tb) / 0.5)
      const side = c.cx < 0 ? -1 : 1
      c.g.position.set(c.cx + side * 0.05 * dmg, c.cy, 0)
      c.g.rotation.z = side * 0.06 * dmg * (hash(c.i + 2) + 0.4)
      c.wallMat.color.set(dmg > 0 ? '#F3C9B8' : '#E9DDB8')
      c.vac.scale.setScalar(1 - smooth((t - c.tb - 0.1) / 0.4))
      c.vac.visible = c.vac.scale.x > 0.02
      const mixS = smooth((t - c.tb - 0.5) / 1.0)
      const burst = clamp((t - c.tb - 1.5) / 4.2)
      for (let k = 0; k < 3; k++) {
        const idx = c.i * 3 + k
        const a = hash(idx) * Math.PI * 2
        // enzim: awalnya mengumpul di vakuola
        const ex0 = c.cx + Math.cos(a) * 0.07, ey0 = c.cy + 0.12 + Math.sin(a) * 0.07
        const sx0 = c.cx + (k - 1) * 0.22, sy0 = c.cy - 0.24 + (k % 2) * 0.05
        const mx = c.cx + (hash(idx + 3) - 0.5) * 0.18, my = c.cy - 0.05 + (hash(idx + 5) - 0.5) * 0.12
        const shake = Math.sin(t * 20 + idx) * 0.01 * dmg
        const sc1 = (1 - smooth((t - c.tb - 1.4) / 0.4))
        dummy.position.set(lerp(ex0, mx, mixS) + shake, lerp(ey0, my, mixS), 0.2); dummy.scale.setScalar(0.075 * sc1); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); enz.setMatrixAt(idx, dummy.matrix)
        dummy.position.set(lerp(sx0, mx + 0.04, mixS) + shake, lerp(sy0, my, mixS), 0.2); dummy.scale.setScalar(0.08 * sc1); dummy.updateMatrix(); sul.setMatrixAt(idx, dummy.matrix)
        const gs = smooth((t - c.tb - 1.4) / 0.5) * (1 - smooth((burst - 0.65) / 0.35))
        dummy.position.set(mx + Math.sin(burst * 5 + idx) * 0.06, my + burst * (1.2 + k * 0.35), 0.25); dummy.scale.setScalar(0.2 * gs * (0.8 + 0.3 * hash(idx + 8))); dummy.updateMatrix(); gas.setMatrixAt(idx, dummy.matrix)
      }
    })
    enz.instanceMatrix.needsUpdate = true; sul.instanceMatrix.needsUpdate = true; gas.instanceMatrix.needsUpdate = true
  }
  return { root, update }
}

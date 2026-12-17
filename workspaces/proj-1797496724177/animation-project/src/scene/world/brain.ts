import * as THREE from 'three'
import { mk, ball, toon, toonUnique, gradientBackdrop } from './toon'
import type { SceneState } from '../../animation/AnimationController'
import { clamp, hash, lerp, smooth } from '../../animation/math'

function lump(g: THREE.IcosahedronGeometry, seed: number) {
  const p = g.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = Math.sin(v.x * 5 + seed) * Math.sin(v.y * 4.3 + 1) * Math.sin(v.z * 5.2 + seed * 2)
    v.multiplyScalar(1 + 0.09 * n)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}
export function buildBrain() {
  const root = new THREE.Group()
  root.add(gradientBackdrop(60, 80, '#242B52', '#0F1226', -5, 50, '#9FB4FF'))
  const brainMat = toonUnique('#F2A0B5')
  const brain = new THREE.Group(); brain.position.set(1.5, 0.35, 0)
  const outlineM = new THREE.MeshBasicMaterial({ color: '#3B2F2F', side: THREE.BackSide })
  for (const sx of [-1, 1]) {
    const geo = lump(new THREE.IcosahedronGeometry(1, 3), sx * 3)
    const m = new THREE.Mesh(geo, brainMat); m.scale.set(0.62, 0.82, 1.0); m.position.x = sx * 0.55
    const h = new THREE.Mesh(geo, outlineM); h.scale.set(0.62 * 1.035, 0.82 * 1.035, 1.0 * 1.035); h.position.x = sx * 0.55
    brain.add(m, h)
  }
  const stem = mk(new THREE.CapsuleGeometry(0.18, 0.5, 6, 12), toon('#E88AA3'), 0.02); stem.position.set(0, -0.85, -0.1); stem.rotation.x = 0.3; brain.add(stem)
  root.add(brain)
  // ikon mata kecil
  const eyeIcon = new THREE.Group(); eyeIcon.position.set(-4.2, -0.8, 0)
  const eb = ball(0.42, '#FBF8F3', 0.03); const ir = new THREE.Mesh(new THREE.SphereGeometry(0.425, 24, 12, 0, Math.PI * 2, 0, 0.55), toon('#5B7F95')); ir.rotation.x = Math.PI / 2
  const pu = new THREE.Mesh(new THREE.SphereGeometry(0.43, 20, 10, 0, Math.PI * 2, 0, 0.22), new THREE.MeshBasicMaterial({ color: '#17141E' })); pu.rotation.x = Math.PI / 2
  eyeIcon.add(eb, ir, pu); root.add(eyeIcon)
  // jalur saraf
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-3.8, -0.8, 0), new THREE.Vector3(-2.7, -1.3, 0.3), new THREE.Vector3(-1.5, -0.2, -0.2), new THREE.Vector3(-0.3, 0.3, 0.2), new THREE.Vector3(0.9, 0.3, 0.1)])
  const track = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, 0.05, 8), new THREE.MeshBasicMaterial({ color: '#6B4A38' })); root.add(track)
  const pulses: THREE.Mesh[] = []
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: '#FFC24A' })); root.add(m); pulses.push(m) }
  const rings: THREE.Mesh[] = []
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: '#FF4D4D', transparent: true, opacity: 0.8, depthWrite: false })); m.position.copy(brain.position); root.add(m); rings.push(m) }
  const tmp = new THREE.Vector3()
  function update(s: SceneState) {
    root.visible = s.stage === 'brain'
    if (!root.visible) return
    const b = s.brain, t = s.t
    brainMat.color.set('#F2A0B5').lerp(new THREE.Color('#FF5A5A'), b.flash * 0.85)
    const bs = 1 + 0.06 * Math.sin(t * 2) + b.flash * 0.1 * Math.sin(t * 22)
    brain.scale.setScalar(bs)
    pulses.forEach((m, i) => {
      const p = clamp(b.signal - i * 0.07)
      m.visible = b.signal > 0.01 && p < 0.999 && p > 0
      curve.getPoint(p, tmp); m.position.copy(tmp); m.scale.setScalar(0.12 - i * 0.02)
    })
    rings.forEach((m, i) => {
      const k = b.alert <= 0 ? 0 : ((t * 0.8 + i / 3) % 1)
      m.visible = b.alert > 0 && b.flash > 0.01
      m.scale.setScalar(1.2 + k * 1.6); (m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8 * b.flash
    })
    eyeIcon.rotation.z = Math.sin(t * 3) * 0.05
  }
  return { root, update }
}

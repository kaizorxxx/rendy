import * as THREE from 'three'
import { mk, ball, toon, toonUnique, gradientBackdrop, basic, rbox } from './toon'
import type { SceneState } from '../../animation/AnimationController'
import { clamp, hash, lerp, smooth } from '../../animation/math'

const D2R = Math.PI / 180
export function buildEye() {
  const root = new THREE.Group()
  root.add(gradientBackdrop(40, 70, '#F7E2D3', '#E9B9A2', -4, 30, '#FFFFFF'))
  // bola mata
  const scleraMat = toonUnique('#FBF8F3')
  const eyeball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), scleraMat)
  const hull = new THREE.Mesh(eyeball.geometry, new THREE.MeshBasicMaterial({ color: '#3B2F2F', side: THREE.BackSide })); hull.scale.setScalar(1.03)
  root.add(eyeball, hull)
  const iris = new THREE.Mesh(new THREE.SphereGeometry(1.004, 40, 20, 0, Math.PI * 2, 0, 0.52), toon('#5B7F95')); iris.rotation.x = Math.PI / 2; root.add(iris)
  const irisRing = new THREE.Mesh(new THREE.SphereGeometry(1.006, 40, 20, 0, Math.PI * 2, 0, 0.34), toon('#3F6177')); irisRing.rotation.x = Math.PI / 2; root.add(irisRing)
  const pupil = new THREE.Mesh(new THREE.SphereGeometry(1.008, 32, 16, 0, Math.PI * 2, 0, 0.2), new THREE.MeshBasicMaterial({ color: '#17141E' })); pupil.rotation.x = Math.PI / 2; root.add(pupil)
  const hl = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); hl.position.set(0.2, 0.22, 1.0); root.add(hl)
  // lapisan air mata
  const filmMat = new THREE.MeshBasicMaterial({ color: '#BDEBFF', transparent: true, opacity: 0.2, depthWrite: false })
  const film = new THREE.Mesh(new THREE.SphereGeometry(1.045, 40, 24), filmMat); film.renderOrder = 2; root.add(film)
  // ujung saraf (sensor) di kornea + serabut di sklera
  const endings: { g: THREE.Group; tipMat: THREE.MeshBasicMaterial }[] = []
  const endMat = new THREE.MeshBasicMaterial({ color: '#FFC48A' })
  for (let i = 0; i < 16; i++) {
    const ang = hash(i * 1.7) * Math.PI * 2, rad = (0.25 + hash(i + 3) * 0.55) * 0.75
    const dir = new THREE.Vector3(Math.sin(rad) * Math.cos(ang), Math.sin(rad) * Math.sin(ang), Math.cos(rad))
    const g = new THREE.Group(); g.position.copy(dir.clone().multiplyScalar(1.01)); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.1, 6), endMat); stem.position.y = 0.05
    const tipMat = new THREE.MeshBasicMaterial({ color: '#FFC48A' })
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), tipMat); tip.position.y = 0.105
    g.add(stem, tip); root.add(g); endings.push({ g, tipMat })
  }
  const fibreMat = new THREE.MeshBasicMaterial({ color: '#FFC48A' })
  const fibres: THREE.Mesh[] = []
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const pts: THREE.Vector3[] = []
    for (let k = 0; k <= 14; k++) { const th = lerp(0.5, 1.45, k / 14); pts.push(new THREE.Vector3(Math.sin(th) * Math.cos(a), Math.sin(th) * Math.sin(a), Math.cos(th)).multiplyScalar(1.012)) }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012, 6), fibreMat); root.add(m); fibres.push(m)
  }
  // molekul uap yang menempel
  const mols: { g: THREE.Group; dir: THREE.Vector3; start: THREE.Vector3 }[] = []
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group()
    const s = ball(0.07, '#F2C94C', 0.01); const o = ball(0.055, '#E5546B', 0.01); o.position.set(0.1, 0.05, 0)
    const c = ball(0.055, '#9AA3AE', 0.01); c.position.set(-0.11, -0.04, 0.02)
    g.add(s, o, c)
    const dir = new THREE.Vector3((hash(i + 1) - 0.5) * 0.9, (hash(i + 4) - 0.5) * 0.7, 1).normalize()
    mols.push({ g, dir, start: dir.clone().add(new THREE.Vector3(1.2 * (hash(i + 8) - 0.2), 0.4 * (hash(i + 9) - 0.5), 0.8)).normalize().multiplyScalar(5.2) })
    root.add(g)
  }
  // kelopak mata (cangkang bola)
  const skinMat = toonUnique('#E8B58E', { opacity: 1 })
  const lidGeo = new THREE.SphereGeometry(1.12, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2)
  const upper = new THREE.Group(), lower = new THREE.Group()
  const upMesh = new THREE.Mesh(lidGeo, skinMat), loMesh = new THREE.Mesh(lidGeo, skinMat)
  upper.add(upMesh); lower.add(loMesh)
  const edgeMat = new THREE.MeshBasicMaterial({ color: '#3B2F2F' })
  const edgeGeo = new THREE.TorusGeometry(1.12, 0.022, 8, 64); edgeGeo.rotateX(Math.PI / 2)
  upper.add(new THREE.Mesh(edgeGeo, edgeMat)); lower.add(new THREE.Mesh(edgeGeo, edgeMat))
  for (let i = 0; i < 11; i++) {
    const a = lerp(15, 165, i / 10) * D2R
    const l = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.26, 6), edgeMat)
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a))
    l.position.copy(dir.clone().multiplyScalar(1.2)); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().add(new THREE.Vector3(0, 0.45, 0)).normalize())
    upper.add(l)
  }
  root.add(upper, lower)
  const brow = rbox(2.4, 0.2, 0.3, '#3A2F4A', 0.08, 0.01); brow.position.set(0.1, 1.85, 0.2); brow.rotation.z = -0.06; root.add(brow)
  // kelenjar air mata + saluran
  const gland = new THREE.Group()
  const gMesh = mk(new THREE.SphereGeometry(1, 24, 16), toon('#F29A9A'), 0.04); gMesh.scale.set(0.55, 0.32, 0.3); gland.add(gMesh)
  gland.position.set(1.35, 1.4, 0.1); gland.rotation.z = -0.5
  root.add(gland)
  const ductCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(1.2, 1.25, 0.12), new THREE.Vector3(1.0, 1.05, 0.5), new THREE.Vector3(0.65, 0.95, 0.9)])
  const duct = new THREE.Mesh(new THREE.TubeGeometry(ductCurve, 24, 0.035, 8), toon('#F29A9A')); root.add(duct)
  const flowCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(1.2, 1.25, 0.12), new THREE.Vector3(1.0, 1.05, 0.5), new THREE.Vector3(0.65, 0.95, 0.95), new THREE.Vector3(0.2, 0.3, 1.1), new THREE.Vector3(0.0, -0.5, 1.1), new THREE.Vector3(0.0, -1.0, 1.0)])
  const flowDrops: THREE.Mesh[] = []
  const dropMat = new THREE.MeshBasicMaterial({ color: '#7CD8FF', transparent: true, opacity: 0.9 })
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), dropMat); m.visible = false; root.add(m); flowDrops.push(m) }
  // tetesan jatuh
  const falls: THREE.Mesh[] = []
  for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), dropMat); m.visible = false; root.add(m); falls.push(m) }
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.07, 32, 1, true, Math.PI * 1.05, Math.PI * 0.9), new THREE.MeshBasicMaterial({ color: '#7CD8FF', transparent: true, opacity: 0.0, side: THREE.DoubleSide }))
  pool.rotation.x = Math.PI / 2; pool.position.set(0, -0.78, 1.04); pool.scale.set(1, 1, 0.5); pool.visible = false

  const tmp = new THREE.Vector3()
  function update(s: SceneState) {
    root.visible = s.stage === 'eye'
    if (!root.visible) return
    const e = s.eye, t = s.t
    // kelopak
    const upAng = -(lerp(-2, 40, e.lidOpen) * 1) * D2R
    upper.rotation.x = -(0 * 1) + (lerp(0, -45, e.lidOpen) * D2R)
    lower.rotation.x = Math.PI + lerp(10, 30, e.lidOpen) * D2R * 0 + (lerp(-5, 30, e.lidOpen) * D2R) + (0 * upAng)
    skinMat.opacity = e.lidOpacity; skinMat.transparent = e.lidOpacity < 0.999; skinMat.depthWrite = e.lidOpacity > 0.5
    // sklera memerah + film
    scleraMat.color.set('#FBF8F3').lerp(new THREE.Color('#F7B8B8'), e.irritation * 0.6)
    filmMat.color.set('#BDEBFF').lerp(new THREE.Color('#FFE08A'), e.irritation * 0.7)
    filmMat.opacity = 0.18 + 0.3 * e.tear + 0.06 * Math.sin(t * 5) * e.irritation
    // molekul
    mols.forEach((m, i) => {
      const k = clamp(e.mol * 1.6 - hash(i + 20) * 0.6)
      const arrive = smooth(k)
      tmp.copy(m.start).lerp(m.dir.clone().multiplyScalar(1.16), arrive)
      m.g.position.copy(tmp); m.g.rotation.set(t * 2 + i, t * 1.4, i)
      const gone = clamp((k - 0.98) / 0.02)
      const sc = e.mol <= 0 ? 0 : (1 - 0.0 * gone) * (1 - smooth((t - 33.0) / 1.2))
      m.g.scale.setScalar(Math.max(0.0001, sc)); m.g.visible = sc > 0.01 && k > 0
    })
    // saraf
    endings.forEach((en, i) => {
      const p = 0.5 + 0.5 * Math.sin(t * 9 + i)
      const n = e.nerve
      en.tipMat.color.set('#FFC48A').lerp(new THREE.Color('#FF4A1C'), n * (0.5 + 0.5 * p))
      en.g.scale.setScalar(1 + n * 0.5 * p)
    })
    fibreMat.color.set('#FFC48A').lerp(new THREE.Color('#FF7A2E'), e.nerve)
    // kelenjar
    const gs = smooth(e.gland)
    gland.visible = gs > 0.01; duct.visible = gs > 0.01
    const pulse = 1 + 0.14 * Math.sin(t * 7) * gs
    gland.scale.setScalar(gs * pulse)
    flowDrops.forEach((m, i) => {
      const on = e.flow > 0.02
      m.visible = on
      if (!on) return
      const p = ((t * 0.45 + i / flowDrops.length) % 1)
      flowCurve.getPoint(p, tmp); m.position.copy(tmp)
      m.scale.set(0.07, 0.07 * 1.2, 0.07).multiplyScalar(0.6 + 0.6 * e.flow)
    })
    // tetes jatuh dari kelopak bawah
    falls.forEach((m, i) => {
      const on = e.drops > 0.02
      m.visible = on
      if (!on) return
      const ph = (t * 0.9 + hash(i + 40)) % 1
      const x = lerp(-0.7, 0.7, i / (falls.length - 1)) + (hash(i + 11) - 0.5) * 0.1
      m.position.set(x, -1.0 - ph * ph * 2.8, 0.95 - Math.abs(x) * 0.4)
      m.scale.set(0.09, 0.13, 0.09).multiplyScalar(e.drops * (1 - smooth((ph - 0.85) / 0.15)) * (0.8 + 0.4 * hash(i + 3)))
    })
  }
  return { root, update }
}

import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const OUTLINE = '#3B2F2F'
export const RAMP3 = [105, 185, 255]
export const RAMP2 = [215, 255]

const rampCache = new Map<string, THREE.DataTexture>()
export function ramp(steps: number[] = RAMP3) {
  const key = steps.join(',')
  let tex = rampCache.get(key)
  if (!tex) {
    const data = new Uint8Array(steps.length * 4)
    steps.forEach((v, i) => { data[i * 4] = v; data[i * 4 + 1] = v; data[i * 4 + 2] = v; data[i * 4 + 3] = 255 })
    tex = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat)
    tex.minFilter = THREE.NearestFilter
    tex.magFilter = THREE.NearestFilter
    tex.generateMipmaps = false
    tex.needsUpdate = true
    rampCache.set(key, tex)
  }
  return tex
}

const matCache = new Map<string, THREE.MeshToonMaterial>()
export function toon(color: string, steps: number[] = RAMP3) {
  const key = color + steps.join(',')
  let m = matCache.get(key)
  if (!m) { m = new THREE.MeshToonMaterial({ color, gradientMap: ramp(steps) }); matCache.set(key, m) }
  return m
}
/** Material unik (boleh diubah warna/opasitas per frame). */
export function toonUnique(color: string, opts: { opacity?: number; steps?: number[] } = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: ramp(opts.steps ?? RAMP3) })
  if (opts.opacity !== undefined) { m.transparent = true; m.opacity = opts.opacity }
  return m
}
export function basic(color: string, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })
}

export const outlineMat = new THREE.MeshBasicMaterial({ color: OUTLINE, side: THREE.BackSide })

/** Mesh + outline inverted-hull setebal `thick` (satuan dunia). */
export function mk(geo: THREE.BufferGeometry, mat: THREE.Material, thick = 0.012): THREE.Group {
  const g = new THREE.Group()
  const m = new THREE.Mesh(geo, mat)
  g.add(m)
  g.userData.body = m
  if (thick > 0) {
    geo.computeBoundingBox()
    const s = new THREE.Vector3(); geo.boundingBox!.getSize(s)
    const h = new THREE.Mesh(geo, outlineMat)
    h.scale.set((s.x + 2 * thick) / Math.max(s.x, 1e-4), (s.y + 2 * thick) / Math.max(s.y, 1e-4), (s.z + 2 * thick) / Math.max(s.z, 1e-4))
    g.add(h)
    g.userData.hull = h
  }
  return g
}
export const rbox = (w: number, h: number, d: number, color: string, r = 0.03, thick = 0.012, steps?: number[]) =>
  mk(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001)), toon(color, steps), thick)
export const ball = (r: number, color: string, thick = 0.01, steps?: number[]) =>
  mk(new THREE.SphereGeometry(r, 28, 18), toon(color, steps), thick)
export const cyl = (rt: number, rb: number, h: number, color: string, thick = 0.01, seg = 24) =>
  mk(new THREE.CylinderGeometry(rt, rb, h, seg), toon(color), thick)
export const bx = (w: number, h: number, d: number, color: string, thick = 0.01) =>
  mk(new THREE.BoxGeometry(w, h, d), toon(color), thick)

export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  draw(cv.getContext('2d')!)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  return t
}
export function gradientBackdrop(w: number, h: number, top: string, bottom: string, z: number, dots = 0, dotColor = '#ffffff') {
  const tex = canvasTex(256, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, top); g.addColorStop(1, bottom)
    c.fillStyle = g; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < dots; i++) {
      const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 256
      const y = ((Math.sin(i * 78.233) * 12345.6789) % 1 + 1) % 1 * 512
      const r = 2 + (((Math.sin(i * 3.1) * 999) % 1 + 1) % 1) * 10
      c.fillStyle = dotColor; c.globalAlpha = 0.08 + (((Math.sin(i * 7.7) * 555) % 1 + 1) % 1) * 0.16
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill()
    }
  })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, depthWrite: false }))
  m.position.z = z
  return m
}
/** Pasang quaternion kapsul/silinder (sumbu Y) dari titik a ke b. */
const UP = new THREE.Vector3(0, 1, 0)
export function between(obj: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  const d = new THREE.Vector3().subVectors(b, a)
  obj.position.copy(a).addScaledVector(d, 0.5)
  obj.quaternion.setFromUnitVectors(UP, d.normalize())
}

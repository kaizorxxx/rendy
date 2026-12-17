import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mk, rbox, ball, bx, toon, between, canvasTex } from './toon'
import type { FaceParams } from '../../animation/AnimationController'
import { clamp, lerp } from '../../animation/math'

export const SKIN = '#E5B084'
const HAIR = '#3A2F4A'
const SHIRT = '#E3A93C'
const APRON = '#4FA39A'

export const DINA = { shoulderY: 1.47, z: -0.62, headY: 1.8, faceZ: -0.62 + 0.255 }

function drawFace(c: CanvasRenderingContext2D, f: FaceParams, W: number, H: number) {
  c.clearRect(0, 0, W, H)
  c.fillStyle = SKIN; c.fillRect(0, 0, W, H)
  // blush
  c.fillStyle = 'rgba(242,125,114,0.55)'
  for (const x of [105, 407]) { c.beginPath(); c.ellipse(x, 300, 44, 24, 0, 0, Math.PI * 2); c.fill() }
  const ey = 215, ex = [150, 362]
  const closed = Math.max(f.blink, f.squint > 0.72 ? 1 : 0)
  const ry = 34 * (1 - closed) * (1 - 0.5 * f.squint)
  c.strokeStyle = '#3B2F2F'; c.fillStyle = '#2A2030'; c.lineCap = 'round'
  for (let i = 0; i < 2; i++) {
    const x = ex[i]
    if (ry > 5) {
      c.beginPath(); c.ellipse(x, ey, 27, ry, 0, 0, Math.PI * 2); c.fill()
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x - 8, ey - ry * 0.35, Math.min(9, ry * 0.3), 0, Math.PI * 2); c.fill(); c.fillStyle = '#2A2030'
    } else {
      c.lineWidth = 9; c.beginPath(); c.moveTo(x - 28, ey + 4); c.quadraticCurveTo(x, ey - 20, x + 28, ey + 4); c.stroke()
    }
    // alis
    c.lineWidth = 11
    const tilt = f.brow * 12 * (i === 0 ? 1 : -1)
    c.beginPath(); c.moveTo(x - 32, ey - 58 - (i === 0 ? 0 : 0) + tilt); c.lineTo(x + 32, ey - 62 - tilt); c.stroke()
  }
  // hidung
  c.fillStyle = 'rgba(200,141,99,0.9)'; c.beginPath(); c.ellipse(256, 275, 9, 6, 0, 0, Math.PI * 2); c.fill()
  // mulut
  c.lineWidth = 9; c.strokeStyle = '#3B2F2F'
  const sm = f.smile
  c.beginPath(); c.moveTo(226, 345); c.quadraticCurveTo(256, 345 + sm * 34, 286, 345); c.stroke()
  if (sm > 0.55) { c.fillStyle = '#C0504D'; c.beginPath(); c.moveTo(232, 348); c.quadraticCurveTo(256, 348 + sm * 40, 280, 348); c.quadraticCurveTo(256, 352, 232, 348); c.fill() }
  // air mata
  if (f.tear > 0.02) {
    const run = f.tear
    for (let i = 0; i < 2; i++) {
      const x = ex[i] + (i === 0 ? -6 : 6)
      const y0 = ey + 30 * (1 - closed * 0.4)
      c.fillStyle = 'rgba(150,215,255,0.85)'
      c.beginPath(); c.ellipse(ex[i], y0 - 2, 34 * Math.min(1, run + 0.2), 7 + 9 * run, 0, 0, Math.PI * 2); c.fill()
      if (run > 0.15) {
        const len = 28 + run * 210
        c.fillStyle = 'rgba(150,215,255,0.78)'
        c.beginPath(); c.roundRect(x - 7, y0, 14, len, 7); c.fill()
        c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(x - 3, y0 + 6, 3, len - 20)
        // tetes jatuh bergerak
        const ph = (f.t * 0.7 + i * 0.45) % 1
        const dy = y0 + len * 0.3 + ph * (len * 0.7)
        c.fillStyle = 'rgba(170,225,255,0.95)'
        c.beginPath(); c.ellipse(x, dy, 9, 13, 0, 0, Math.PI * 2); c.fill()
      }
    }
  }
}

function limb(len: number, r: number, color: string) {
  const g = mk(new THREE.CapsuleGeometry(r, len - 2 * r, 6, 14), toon(color), 0.009)
  return g
}

function solveIK(S: THREE.Vector3, T: THREE.Vector3, L1: number, L2: number, pole: THREE.Vector3) {
  const dir = new THREE.Vector3().subVectors(T, S)
  let d = dir.length()
  const maxd = L1 + L2 - 0.002
  if (d > maxd) { dir.multiplyScalar(maxd / d); d = maxd }
  const n = dir.clone().normalize()
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d)
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a))
  const p = pole.clone().sub(n.clone().multiplyScalar(pole.dot(n))).normalize()
  const E = S.clone().addScaledVector(n, a).addScaledVector(p, h)
  const Tn = S.clone().add(dir)
  return { E, T: Tn }
}

export function buildDina() {
  const root = new THREE.Group()
  const L1 = 0.42, L2 = 0.42
  // badan
  const torso = rbox(0.52, 0.64, 0.34, SHIRT, 0.1, 0.012); torso.position.set(0, 1.27, DINA.z); root.add(torso)
  const apron = rbox(0.4, 0.5, 0.03, APRON, 0.04, 0.008); apron.position.set(0, 1.2, DINA.z + 0.185); root.add(apron)
  for (const x of [-0.13, 0.13]) { const s = bx(0.04, 0.2, 0.03, APRON, 0.006); s.position.set(x, 1.5, DINA.z + 0.185); root.add(s) }
  // kepala
  const head = new THREE.Group(); head.position.set(0, DINA.headY, DINA.z); root.add(head)
  const skull = rbox(0.62, 0.56, 0.5, SKIN, 0.14, 0.012, [215, 255]); head.add(skull)
  const hairBack = rbox(0.7, 0.66, 0.54, HAIR, 0.16, 0.012); hairBack.position.set(0, 0.04, -0.06); head.add(hairBack)
  const fringe = rbox(0.68, 0.16, 0.14, HAIR, 0.06, 0.01); fringe.position.set(0, 0.255, 0.21); head.add(fringe)
  for (const x of [-0.325, 0.325]) { const s = rbox(0.1, 0.46, 0.34, HAIR, 0.04, 0.01); s.position.set(x, -0.1, 0.02); head.add(s) }
  const bun = ball(0.13, HAIR, 0.01); bun.position.set(0.0, 0.42, -0.08); head.add(bun)
  const bunTie = bx(0.2, 0.03, 0.2, '#E5546B', 0.005); bunTie.position.set(0, 0.32, -0.08); head.add(bunTie)
  // wajah (tekstur canvas diperbarui tiap frame)
  const FW = 512, FH = 460
  const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH
  const ctx = cv.getContext('2d')!
  const faceTex = new THREE.CanvasTexture(cv); faceTex.colorSpace = THREE.SRGBColorSpace
  const faceMat = new THREE.MeshToonMaterial({ map: faceTex, gradientMap: toon(SKIN, [215, 255]).gradientMap })
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.52), faceMat)
  face.position.set(0, -0.015, 0.2555); head.add(face)

  // lengan
  const mkArm = (sleeve: boolean) => {
    const up = limb(L1, 0.058, SHIRT), fore = limb(L2, 0.05, SKIN), hand = ball(0.058, SKIN, 0.008)
    root.add(up, fore, hand); return { up, fore, hand, sleeve }
  }
  const armR = mkArm(true), armL = mkArm(true)
  // pisau
  const knife = new THREE.Group(); root.add(knife)
  const handle = bx(0.024, 0.028, 0.11, '#5B3A29', 0.004); handle.position.set(0, 0.0, -0.03); knife.add(handle)
  const blade = bx(0.01, 0.075, 0.26, '#D6DEE6', 0.004); blade.position.set(0, -0.03, 0.17); knife.add(blade)

  const shR = new THREE.Vector3(0.31, DINA.shoulderY, DINA.z + 0.02)
  const shL = new THREE.Vector3(-0.31, DINA.shoulderY, DINA.z + 0.02)

  function setArm(a: ReturnType<typeof mkArm>, S: THREE.Vector3, T: THREE.Vector3, pole: THREE.Vector3) {
    const { E, T: Tn } = solveIK(S, T, L1, L2, pole)
    between(a.up, S, E); between(a.fore, E, Tn); a.hand.position.copy(Tn)
    return Tn
  }

  function update(d: { face: FaceParams; nod: number; chopA: number; chopU: number; chops: number; wipe: number; sway: number }) {
    drawFace(ctx, d.face, FW, FH); faceTex.needsUpdate = true
    head.rotation.x = d.nod
    head.rotation.z = d.sway
    torso.rotation.z = d.sway * 0.5
    // tangan kanan: memotong
    const u = d.chopU
    const h = u < 0.7 ? Math.sin((u / 0.7) * Math.PI / 2) : Math.cos(((u - 0.7) / 0.3) * Math.PI / 2)
    const lift = lerp(0.1, h * 0.13, d.chopA) // idle: pisau sedikit terangkat
    const tR = new THREE.Vector3(0.1, 1.085 + lift, -0.12)
    const handR = setArm(armR, shR, tR, new THREE.Vector3(0.8, 0.45, -0.25))
    knife.position.copy(handR)
    knife.rotation.set(-0.45 * (d.chopA * h) - 0.05, 0, 0)
    // tangan kiri: menahan bawang / mengusap mata
    const wob = Math.sin(d.face.t * 9) * 0.03 * d.wipe
    const tHold = new THREE.Vector3(-0.1, 1.09, -0.05)
    const tWipe = new THREE.Vector3(-0.2 + wob, 1.78, -0.36)
    const tL = tHold.clone().lerp(tWipe, d.wipe)
    setArm(armL, shL, tL, new THREE.Vector3(-0.8, 0.3, -0.35))
  }
  return { root, update }
}

import { SHOTS, STAGES, MOODS, type Shot, type StageId, type Mood } from './Keyframes'
import { clamp, lerp, lerp3, add3, smooth, pw, seg, type V3 } from './math'

export interface FaceParams { blink: number; squint: number; tear: number; smile: number; brow: number; t: number }
export interface SceneState {
  t: number
  shot: Shot
  shotIdx: number
  stage: StageId
  mood: Mood
  cam: { pos: V3; look: V3; fov: number; shake: number }
  dina: { face: FaceParams; nod: number; chopA: number; chopU: number; chops: number; wipe: number; sway: number }
  vapor: { amount: number; toFace: number }
  eye: { lidOpen: number; lidOpacity: number; tear: number; irritation: number; nerve: number; mol: number; cutaway: number; gland: number; flow: number; drops: number }
  brain: { signal: number; flash: number; alert: number }
}

const CHOP_SEGS: [number, number][] = [[0.3, 10.0], [11.4, 15.3], [23.0, 29.0]]
const CHOP_HZ = 3

function chopCount(t: number) {
  let n = 0
  for (const [a, b] of CHOP_SEGS) n += Math.floor(clamp((t - a) * CHOP_HZ, 0, (b - a) * CHOP_HZ))
  return n
}
function chopPhase(t: number) {
  for (const [a, b] of CHOP_SEGS) if (t >= a && t < b) return ((t - a) * CHOP_HZ) % 1
  return 0
}

export function shotIndexAt(t: number) {
  for (let i = 0; i < SHOTS.length; i++) if (t < SHOTS[i].t1) return i
  return SHOTS.length - 1
}

/** Fungsi murni: waktu (detik) -> state scene. Tidak memakai jam sistem, random, atau input pengguna. */
export function evaluate(t: number): SceneState {
  const shotIdx = shotIndexAt(t)
  const shot = SHOTS[shotIdx]
  const u = smooth((t - shot.t0) / (shot.t1 - shot.t0))
  const origin = STAGES[shot.stage]
  const pos = add3(origin, lerp3(shot.from.p, shot.to.p, u))
  const look = add3(origin, lerp3(shot.from.l, shot.to.l, u))
  const fov = lerp(shot.from.fov, shot.to.fov, u)

  const chopA = seg(t, CHOP_SEGS, 0.3)
  const cyc = t % 3.3
  const blink = cyc < 0.16 ? Math.sin((cyc / 0.16) * Math.PI) : 0
  const tear = pw(t, [[0, 0], [3, 0], [8, 0.8], [11.4, 0.6], [27, 0.55], [35, 1], [50, 1], [59.5, 0.85]])
  const squint = pw(t, [[0, 0], [2.5, 0], [5, 0.7], [9.6, 0.45], [12, 0.3], [27, 0.35], [30, 0.8], [48, 0.9], [52, 0.5], [59.5, 0.3]])
  const smile = pw(t, [[0, 0.1], [5, -0.3], [7.7, -0.1], [8.5, 0.7], [11, 0.7], [13, 0.2], [30, -0.3], [44, -0.5], [48, -0.2], [50, 0.5], [59.5, 0.9]])
  const brow = pw(t, [[0, 0], [4, 0.2], [7, 0.8], [9, 0.2], [27, 0.3], [30, 0.9], [48, 0.8], [52, 0.2], [59.5, 0]])
  const wipe = seg(t, [[48.6, 52.2]], 0.5)

  const mol = clamp((t - 30.2) / 2.0)
  const irritation = clamp((t - 32) / 1.5) * (1 - smooth((t - 44) / 6) * 0.6)
  const nerve = smooth((t - 33.2) / 1.2) * (1 - smooth((t - 41.3) / 1.0) * 0.7)
  const cut = pw(t, [[41.3, 0], [42.0, 1], [44.2, 1], [45.0, 0]])
  const lidOpen = pw(t, [[0, 1], [30, 1], [32, 0.85], [34, 0.55], [40, 0.6], [41.3, 1], [45, 0.9], [48, 0.7], [59.5, 0.7]])

  return {
    t, shot, shotIdx, stage: shot.stage, mood: MOODS[shot.mood],
    cam: { pos, look, fov, shake: shot.shake ?? 0.4 },
    dina: {
      face: { blink, squint, tear, smile, brow, t },
      nod: 0.04 + 0.18 * chopA - 0.05 * wipe,
      chopA, chopU: chopPhase(t), chops: chopCount(t), wipe,
      sway: Math.sin(t * 1.3) * 0.012,
    },
    vapor: {
      amount: pw(t, [[0, 0], [0.8, 0.5], [8, 0.7], [11, 0.35], [11.4, 0.5], [15.3, 0.5], [22, 0.3], [23, 1], [28, 1], [29.5, 0.6], [31, 0], [47, 0], [48.5, 0.3], [53, 0.3], [59.5, 0.2]]),
      toFace: pw(t, [[0, 0], [4, 0.2], [7, 0.9], [10, 0.5], [23, 0.3], [26, 0.9], [30, 1], [31, 0.5], [53, 0.5], [59.5, 0.5]]),
    },
    eye: {
      lidOpen, lidOpacity: 1 - 0.88 * cut, tear: pw(t, [[30, 0.2], [41, 0.35], [44, 0.6], [48, 1], [59.5, 1]]),
      irritation, nerve, mol, cutaway: cut,
      gland: clamp((t - 41.3) / 1.5) * (1 - smooth((t - 48.6) / 1.0)),
      flow: smooth((t - 42.0) / 2.0) * (1 - smooth((t - 48.6) / 1.0)),
      drops: smooth((t - 44.8) / 1.0) * (1 - smooth((t - 48.6) / 0.6)),
    },
    brain: {
      signal: clamp((t - 35.5) / 2.3),
      flash: t < 37.9 ? 0 : Math.max(0, 1 - (t - 37.9) / 3.0) * smooth((t - 37.9) / 0.15),
      alert: clamp((t - 37.9) / 3.0),
    },
  }
}

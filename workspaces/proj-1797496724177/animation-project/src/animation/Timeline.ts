import narration from '../data/narration.json'

/** Sumber tunggal durasi: panjang audio narasi (src/data/narration.json, dihasilkan scripts/align.py). */
export const FPS_DEFAULT = 30
export const DURATION_FRAMES: number = narration.durationFrames
export const DURATION_SEC: number = narration.durationSec
export const WIDTH = 1080
export const HEIGHT = 1920
export const CAPTIONS = narration.captions as { text: string; start: number; end: number }[]
export const ENVELOPE = narration.envelope as number[]

export const secToFrame = (s: number, fps = FPS_DEFAULT) => Math.round(s * fps)
export const frameToSec = (f: number, fps = FPS_DEFAULT) => f / fps

export function getTimelineInfo() {
  return {
    durationFrames: DURATION_FRAMES,
    durationSeconds: DURATION_SEC,
    fpsDefault: FPS_DEFAULT,
    width: WIDTH,
    height: HEIGHT,
    aspectRatio: '9:16',
  }
}

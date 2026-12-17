import { DURATION_FRAMES, DURATION_SEC, WIDTH, HEIGHT, FPS_DEFAULT } from '../animation/Timeline'

export interface RenderParams { render: boolean; scale: number; width: number; height: number }

export function readParams(): RenderParams {
  const q = new URLSearchParams(window.location.search)
  const scale = Math.min(1, Math.max(0.2, parseFloat(q.get('scale') || '1')))
  return { render: q.get('render') === '1', scale, width: WIDTH, height: HEIGHT }
}

export const RENDER_INFO = {
  name: 'Kenapa Bawang Bikin Nangis',
  renderer: 'threejs',
  width: WIDTH,
  height: HEIGHT,
  fps: FPS_DEFAULT,
  durationFrames: DURATION_FRAMES,
  durationSeconds: DURATION_SEC,
  aspectRatio: '9:16',
  audio: 'audio/narration.wav',
}

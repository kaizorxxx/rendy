/**
 * FrameController: satu-satunya sumber "waktu" untuk seluruh scene dan overlay.
 * Scene tidak pernah membaca jam sistem; semuanya dihitung dari frameIndex / fps.
 */
type Listener = (t: number) => void

class FrameController {
  frame = 0
  fps = 30
  t = 0
  ready = false
  private listeners = new Set<Listener>()
  setFrame(frameIndex: number, fps: number) {
    this.frame = frameIndex
    this.fps = fps
    this.setTime(frameIndex / fps)
  }
  setTime(t: number) {
    this.t = t
    this.listeners.forEach((l) => l(t))
  }
  subscribe(l: Listener) {
    this.listeners.add(l)
    l(this.t)
    return () => { this.listeners.delete(l) }
  }
  getSnapshot = () => this.t
}
export const frameController = new FrameController()

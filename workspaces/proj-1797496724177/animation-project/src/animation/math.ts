export type V3 = [number, number, number]
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (x: number) => { x = clamp(x); return x * x * (3 - 2 * x) }
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
/** Pseudo-random deterministik (tanpa Math.random). */
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
/** Interpolasi mulus antar titik [waktu, nilai]. */
export const pw = (t: number, pts: [number, number][]) => {
  if (t <= pts[0][0]) return pts[0][1]
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1], [t1, v1] = pts[i]
      return lerp(v0, v1, smooth((t - t0) / (t1 - t0)))
    }
  }
  return pts[pts.length - 1][1]
}
/** Keanggotaan 0..1 dalam rentang waktu, dengan fade in/out. */
export const seg = (t: number, ranges: [number, number][], fade = 0.3) =>
  Math.max(0, ...ranges.map(([a, b]) => smooth((t - a) / fade) * smooth((b - t) / fade)))
export const easeOutBack = (x: number) => { x = clamp(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2) }

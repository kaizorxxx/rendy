/**
 * Render headless: Vite preview -> Chromium (WebGL software) -> window.__RENDER__.renderFrame(i, fps)
 * -> screenshot per frame -> FFmpeg (video + narasi) -> out/animation.mp4
 *
 * Opsi:  --start N  --end N (eksklusif)  --scale 0.5  --out out/x.mp4  --png  --frames-only  --keep-frames
 * Env:   CHROME_PATH=/path/ke/chromium  (opsional)
 */
import { chromium } from 'playwright'
import { preview } from 'vite'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const arg = (k: string, d?: string) => { const i = process.argv.indexOf('--' + k); return i >= 0 ? (process.argv[i + 1] ?? 'true') : d }
const flag = (k: string) => process.argv.includes('--' + k)

const cfg = JSON.parse(fs.readFileSync('render.config.json', 'utf8'))
const fps: number = cfg.output.fps
const W: number = cfg.output.width, H: number = cfg.output.height
const scale = parseFloat(arg('scale', '1')!)
const ext = flag('png') ? 'png' : 'jpg'
const framesDir = '.frames'
const outFile = arg('out', 'out/animation.mp4')!

async function main() {
  if (!fs.existsSync('dist/index.html')) {
    console.log('dist/ belum ada -> menjalankan build...')
    const r = spawnSync('npm', ['run', 'build'], { stdio: 'inherit', shell: true })
    if (r.status !== 0) process.exit(r.status ?? 1)
  }
  const server = await preview({ preview: { port: 4173, strictPort: false, open: false } })
  const url = server.resolvedUrls?.local?.[0] ?? 'http://localhost:4173/'
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-dev-shm-usage'],
  })
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: scale })
  page.on('pageerror', (e) => console.error('pageerror:', e.message))
  await page.goto(`${url}?render=1&scale=${scale}`)
  await page.waitForFunction('window.__RENDER__ && window.__RENDER__.ready === true', null, { timeout: 120000 })
  await page.evaluate('document.fonts.ready')
  const info = await page.evaluate('window.__RENDER__.info') as { durationFrames: number }
  const start = parseInt(arg('start', '0')!), end = Math.min(parseInt(arg('end', String(info.durationFrames))!), info.durationFrames)
  console.log(`Durasi terdeteksi: ${info.durationFrames} frame @ ${fps} fps = ${(info.durationFrames / fps).toFixed(2)} dtk; render ${start}..${end - 1}`)
  fs.rmSync(framesDir, { recursive: true, force: true }); fs.mkdirSync(framesDir, { recursive: true })
  const t0 = Date.now()
  for (let i = start; i < end; i++) {
    await page.evaluate(([f, r]) => (window as any).__RENDER__.renderFrame(f, r), [i, fps])
    const file = path.join(framesDir, String(i - start).padStart(5, '0') + '.' + ext)
    await page.screenshot({ path: file, type: ext === 'png' ? 'png' : 'jpeg', quality: ext === 'png' ? undefined : 94, clip: { x: 0, y: 0, width: W, height: H } })
    if ((i - start) % 15 === 0) console.log(`frame ${i}/${end - 1}  (${((Date.now() - t0) / 1000 / (i - start + 1)).toFixed(2)} dtk/frame)`)
  }
  await browser.close(); await server.close()
  if (flag('frames-only')) return console.log('Frame tersimpan di .frames/')
  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  const audio = cfg.output.audio
  const args = ['-y', '-framerate', String(fps), '-i', path.join(framesDir, `%05d.${ext}`)]
  if (fs.existsSync(audio) && start === 0) args.push('-i', audio)
  args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-b:v', '6M', '-vf', `scale=${W}:${H}:flags=lanczos`)
  if (args.includes(audio)) args.push('-c:a', 'aac', '-b:a', '160k', '-shortest')
  args.push('-movflags', '+faststart', outFile)
  const r = spawnSync('ffmpeg', args, { stdio: 'inherit' })
  if (r.status !== 0) process.exit(r.status ?? 1)
  if (!flag('keep-frames')) fs.rmSync(framesDir, { recursive: true, force: true })
  console.log('Selesai ->', outFile)
}
main().catch((e) => { console.error(e); process.exit(1) })

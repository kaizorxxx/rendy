import { useEffect, useMemo, useRef, useState } from 'react'
import Scene from './scene/Scene'
import Overlays from './Overlays'
import { frameController } from './rendering/FrameController'
import { RENDER_INFO, readParams } from './rendering/RenderConfig'
import { DURATION_SEC, WIDTH, HEIGHT } from './animation/Timeline'

const nextFrames = (n: number) => new Promise<void>((res) => { const step = (k: number) => (k <= 0 ? res() : requestAnimationFrame(() => step(k - 1))); step(n) })

declare global { interface Window { __RENDER__?: any } }

export default function App() {
  const params = useMemo(readParams, [])
  const [scale, setScale] = useState(1)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const audio = useRef<HTMLAudioElement>(null)

  // API untuk sistem rendering (headless): renderFrame deterministik, tanpa jam sistem.
  useEffect(() => {
    window.__RENDER__ = {
      info: RENDER_INFO,
      get ready() { return frameController.ready },
      async renderFrame(frameIndex: number, fps: number) {
        frameController.setFrame(frameIndex, fps)
        await nextFrames(2)
      },
    }
    if (params.render) document.fonts?.ready
  }, [params.render])

  useEffect(() => {
    if (params.render) return
    const fit = () => setScale(Math.min(window.innerWidth / WIDTH, (window.innerHeight - 56) / HEIGHT))
    fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit)
  }, [params.render])

  // preview interaktif: sinkron ke audio
  useEffect(() => {
    if (params.render || !playing) return
    let raf = 0
    const loop = () => {
      const a = audio.current
      const tt = a ? a.currentTime : 0
      frameController.setTime(tt); setT(tt)
      if (tt >= DURATION_SEC - 0.02) { setPlaying(false); return }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [playing, params.render])

  const seek = (v: number) => { if (audio.current) audio.current.currentTime = v; frameController.setTime(v); setT(v) }
  const toggle = () => { const a = audio.current; if (!a) return; if (playing) { a.pause(); setPlaying(false) } else { if (a.currentTime >= DURATION_SEC - 0.05) a.currentTime = 0; a.play().catch(() => {}); setPlaying(true) } }

  return (
    <div className={'viewport' + (params.render ? ' render' : '')}>
      <div className="stage" style={params.render ? undefined : { transform: `scale(${scale})` }}>
        <Scene dpr={params.scale} />
        <Overlays />
      </div>
      {!params.render && (
        <div className="ctrl">
          <button onClick={toggle}>{playing ? 'Jeda' : 'Putar'}</button>
          <input type="range" min={0} max={DURATION_SEC} step={1 / 30} value={t} onChange={(e) => seek(parseFloat(e.target.value))} />
          <span>{t.toFixed(2)} / {DURATION_SEC.toFixed(1)} dtk</span>
          <audio ref={audio} src="audio/narration.wav" preload="auto" />
        </div>
      )}
    </div>
  )
}

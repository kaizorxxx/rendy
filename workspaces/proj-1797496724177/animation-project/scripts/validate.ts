import fs from 'node:fs'

let bad = 0
const ok = (c: boolean, m: string) => { console.log((c ? 'OK   ' : 'GAGAL') + ' ' + m); if (!c) bad++ }
const cfg = JSON.parse(fs.readFileSync('render.config.json', 'utf8'))
const nar = JSON.parse(fs.readFileSync(cfg.output.durationSource, 'utf8'))
for (const f of ['package.json', 'tsconfig.json', 'vite.config.ts', 'index.html', 'README.md', cfg.entry, cfg.output.audio, 'scripts/render.ts', 'src/rendering/FrameController.ts', 'src/animation/Timeline.ts'])
  ok(fs.existsSync(f), `file ada: ${f}`)
ok(cfg.renderer === 'threejs', 'renderer = threejs')
ok(Math.abs(cfg.output.durationSeconds - nar.durationSec) < 0.01, `durasi config (${cfg.output.durationSeconds}s) = narasi (${nar.durationSec}s)`)
ok(cfg.output.durationFrames === Math.ceil(nar.durationSec * cfg.output.fps), `durationFrames ${cfg.output.durationFrames} = ceil(durasi*fps)`)
ok(nar.durationSec <= 60, 'durasi <= 60 dtk')
ok(cfg.output.width * 16 === cfg.output.height * 9, 'rasio 9:16')
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
ok(!!pkg.scripts.render && !!pkg.scripts.build && !!pkg.scripts.dev, 'script dev/build/render tersedia')
const last = nar.captions[nar.captions.length - 1]
ok(last.end <= nar.durationFrames + 3, 'caption terakhir berada dalam durasi')
process.exit(bad ? 1 : 0)

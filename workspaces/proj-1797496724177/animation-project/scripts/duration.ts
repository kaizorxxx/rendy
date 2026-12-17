import fs from 'node:fs'
const n = JSON.parse(fs.readFileSync('src/data/narration.json', 'utf8'))
console.log(JSON.stringify({ durationSeconds: n.durationSec, durationFrames: n.durationFrames, fpsDefault: n.fps }, null, 2))

import { useEffect } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { Objects, useWorld } from './Objects'
import { createLights } from './Lighting'
import { applyCamera } from './Camera'
import { evaluate } from '../animation/AnimationController'
import { frameController } from '../rendering/FrameController'

function World() {
  const { gl, scene, camera, size } = useThree()
  const world = useWorld()
  useEffect(() => {
    const lights = createLights()
    scene.add(lights.group)
    scene.background = new THREE.Color('#EFECE6')
    const draw = (t: number) => {
      const s = evaluate(t)
      lights.apply(s.mood, STAGE_ORIGIN(s))
      scene.background = new THREE.Color(s.mood.bg)
      world.update(s)
      applyCamera(camera as THREE.PerspectiveCamera, s)
      gl.render(scene, camera)
    }
    const off = frameController.subscribe(draw)
    frameController.ready = true
    return () => { off(); scene.remove(lights.group); frameController.ready = false }
  }, [gl, scene, camera, world, size.width, size.height])
  return <Objects world={world} />
}
import { STAGES } from '../animation/Keyframes'
const STAGE_ORIGIN = (s: ReturnType<typeof evaluate>) => STAGES[s.stage]

export default function Scene({ dpr }: { dpr: number }) {
  return (
    <Canvas
      frameloop="never"
      dpr={dpr}
      resize={{ offsetSize: true }}
      gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }}
      camera={{ fov: 34, near: 0.05, far: 300, position: [0, 1.5, 4] }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <World />
    </Canvas>
  )
}

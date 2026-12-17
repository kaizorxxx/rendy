import { useMemo } from 'react'
import { buildKitchen } from './world/kitchen'
import { buildCells } from './world/cells'
import { buildEye } from './world/eye'
import { buildBrain } from './world/brain'
import { STAGES } from '../animation/Keyframes'
import type { SceneState } from '../animation/AnimationController'
import * as THREE from 'three'

export function createWorld() {
  const root = new THREE.Group()
  const kitchen = buildKitchen(), cells = buildCells(), eye = buildEye(), brain = buildBrain()
  const place = (g: THREE.Group, o: [number, number, number]) => { g.position.set(...o); root.add(g) }
  place(kitchen.root, STAGES.kitchen); place(cells.root, STAGES.cells); place(eye.root, STAGES.eye); place(brain.root, STAGES.brain)
  return {
    root,
    update(s: SceneState) { kitchen.update(s); cells.update(s); eye.update(s); brain.update(s) },
  }
}

export function Objects({ world }: { world: ReturnType<typeof createWorld> }) {
  return <primitive object={world.root} />
}
export function useWorld() { return useMemo(() => createWorld(), []) }

import * as THREE from 'three'
import type { SceneState } from '../animation/AnimationController'

/** Kamera sepenuhnya ditentukan state (posisi, target, fov) + getaran halus deterministik. */
export function applyCamera(cam: THREE.PerspectiveCamera, s: SceneState) {
  const { pos, look, fov, shake } = s.cam
  const t = s.t
  const k = 0.0035 * shake
  cam.position.set(pos[0] + Math.sin(t * 1.9) * k, pos[1] + Math.sin(t * 2.7 + 1) * k, pos[2] + Math.sin(t * 1.3 + 2) * k)
  cam.fov = fov
  cam.near = 0.05; cam.far = 300
  cam.lookAt(look[0], look[1], look[2])
  cam.updateProjectionMatrix()
}

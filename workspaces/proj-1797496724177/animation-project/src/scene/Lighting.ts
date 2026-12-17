import * as THREE from 'three'
import type { Mood } from '../animation/Keyframes'
import type { V3 } from '../animation/math'

export function createLights() {
  const group = new THREE.Group()
  const amb = new THREE.AmbientLight('#fff', 0.7)
  const hemi = new THREE.HemisphereLight('#fff', '#888', 0.3)
  const key = new THREE.DirectionalLight('#fff', 1.2)
  const rim = new THREE.DirectionalLight('#fff', 0.8)
  group.add(amb, hemi, key, key.target, rim, rim.target)
  function apply(m: Mood, origin: V3) {
    amb.color.set(m.amb); amb.intensity = m.ambI
    hemi.color.set(m.hemiSky); hemi.groundColor.set(m.hemiGround); hemi.intensity = m.hemiI
    const o = new THREE.Vector3(...origin)
    key.color.set(m.key); key.intensity = m.keyI; key.position.set(...m.keyPos).add(o); key.target.position.copy(o)
    rim.color.set(m.rim); rim.intensity = m.rimI; rim.position.set(...m.rimPos).add(o); rim.target.position.copy(o)
    key.target.updateMatrixWorld(); rim.target.updateMatrixWorld()
  }
  return { group, apply }
}

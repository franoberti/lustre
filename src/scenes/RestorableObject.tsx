import { useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import '../shaders/cleaningMaterial'
import { useGameStore } from '../state/useGameStore'
import { createCleanTexture, createDirtyTexture } from './proceduralTextures'
import { useCleaningMask } from './useCleaningMask'

const TRIM_COLOR = '#2f2115'
const ACCENT_COLOR = '#9c7a3f'

// Objeto procedural de prototipo: una tetera armada combinando primitivas
// (esferas, cilindros, toro). Cuando haya assets .glb (Poly Haven / Kenney.nl),
// este grupo se reemplaza por un <primitive object={gltf.scene} /> cargado con
// useGLTF de drei, manteniendo la misma posición/escala general.
//
// Solo el cuerpo principal (la esfera) participa de la mecánica de limpieza
// por máscara — es la superficie más grande y la que mejor demuestra el
// shader. Las piezas chicas (asa, pico, base, tapa) quedan como guarnición
// fija; extenderles la misma máscara es un paso natural más adelante.
export function RestorableObject() {
  const setProgress = useGameStore((state) => state.setProgress)
  const isPainting = useRef(false)

  const dirtyTexture = useMemo(() => createDirtyTexture(), [])
  const cleanTexture = useMemo(() => createCleanTexture(), [])
  const { maskTexture, paintAt } = useCleaningMask(setProgress)

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (useGameStore.getState().screen !== 'playing') return
    event.stopPropagation()
    ;(event.target as Element).setPointerCapture(event.pointerId)
    isPainting.current = true
    if (event.uv) paintAt(event.uv.x, event.uv.y)
  }

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!isPainting.current || !event.uv) return
    event.stopPropagation()
    paintAt(event.uv.x, event.uv.y)
  }

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    isPainting.current = false
    ;(event.target as Element).releasePointerCapture(event.pointerId)
  }

  return (
    <group position={[0, -0.4, 0]}>
      {/* Cuerpo — superficie limpiable */}
      <mesh
        castShadow
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        position={[0, 0.5, 0]}
      >
        <sphereGeometry args={[0.6, 64, 64]} />
        <cleaningMaterial
          uDirtyMap={dirtyTexture}
          uCleanMap={cleanTexture}
          uMaskMap={maskTexture}
        />
      </mesh>

      {/* Base */}
      <mesh castShadow receiveShadow position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.35, 0.45, 0.15, 32]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Cuello */}
      <mesh castShadow receiveShadow position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.22, 0.28, 0.18, 32]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Tapa */}
      <mesh castShadow receiveShadow position={[0, 1.2, 0]}>
        <sphereGeometry args={[0.24, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.65} metalness={0.15} />
      </mesh>

      {/* Perilla de la tapa */}
      <mesh castShadow receiveShadow position={[0, 1.38, 0]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color={ACCENT_COLOR} roughness={0.4} metalness={0.4} />
      </mesh>

      {/* Pico */}
      <mesh
        castShadow
        receiveShadow
        position={[0.62, 0.68, 0]}
        rotation={[0, 0, -0.9]}
      >
        <cylinderGeometry args={[0.05, 0.11, 0.55, 20]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Asa */}
      <mesh
        castShadow
        receiveShadow
        position={[-0.64, 0.6, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.28, 0.055, 16, 32, Math.PI * 1.35]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.7} metalness={0.1} />
      </mesh>
    </group>
  )
}

import { useEffect, useMemo, useRef } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { startBrushSound, stopBrushSound } from '../audio/audioEngine'
import '../shaders/cleaningMaterial'
import { useGameStore } from '../state/useGameStore'
import { createCleanTexture, createDirtyTexture, createSparkleMap } from './proceduralTextures'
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
  // Dedos touch activos en toda la página (no solo sobre el mesh), para
  // distinguir "un dedo limpiando" de "dos dedos orbitando la cámara".
  const activeTouchIds = useRef<Set<number>>(new Set())

  const dirtyTexture = useMemo(() => createDirtyTexture(), [])
  const cleanTexture = useMemo(() => createCleanTexture(), [])
  const sparkleMap = useMemo(() => createSparkleMap(), [])
  const { maskTexture, beginStroke, continueStroke } = useCleaningMask(setProgress)

  useEffect(() => {
    // Escucha a nivel window (no solo el mesh) porque el segundo dedo de un
    // gesto de orbitar puede caer en cualquier parte de la pantalla.
    const onWindowPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return
      if (activeTouchIds.current.size > 0 && isPainting.current) {
        // Llegó un segundo dedo mientras se limpiaba: corta el trazo y le
        // cede el gesto a OrbitControls (orbitar/zoom con dos dedos).
        isPainting.current = false
        stopBrushSound()
      }
      activeTouchIds.current.add(event.pointerId)
    }
    const onWindowPointerEnd = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return
      activeTouchIds.current.delete(event.pointerId)
    }
    window.addEventListener('pointerdown', onWindowPointerDown)
    window.addEventListener('pointerup', onWindowPointerEnd)
    window.addEventListener('pointercancel', onWindowPointerEnd)
    return () => {
      window.removeEventListener('pointerdown', onWindowPointerDown)
      window.removeEventListener('pointerup', onWindowPointerEnd)
      window.removeEventListener('pointercancel', onWindowPointerEnd)
    }
  }, [])

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (useGameStore.getState().screen !== 'playing') return
    // Con mouse, solo el botón izquierdo (button === 0) limpia — el derecho
    // y el del medio quedan reservados para OrbitControls (orbitar/zoom).
    if (event.pointerType === 'mouse' && event.button !== 0) return
    // El listener de window para este mismo touch todavía no corrió (el
    // mesh está más adentro en el árbol y recibe el evento primero), así
    // que un size > 0 acá significa "ya había otro dedo antes que este".
    if (event.pointerType === 'touch' && activeTouchIds.current.size > 0) return
    event.stopPropagation()
    ;(event.target as Element).setPointerCapture(event.pointerId)
    isPainting.current = true
    startBrushSound()
    if (event.uv) beginStroke(event.uv.x, event.uv.y)
  }

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!isPainting.current || !event.uv) return
    event.stopPropagation()
    continueStroke(event.uv.x, event.uv.y)
  }

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    isPainting.current = false
    stopBrushSound()
    ;(event.target as Element).releasePointerCapture(event.pointerId)
  }

  // El navegador puede cancelar el puntero a mitad de un trazo (el sistema
  // se lo lleva para un gesto propio, la pestaña pierde foco, etc.).
  const handlePointerCancel = () => {
    isPainting.current = false
    stopBrushSound()
  }

  return (
    <group position={[0, -0.4, 0]}>
      {/* Cuerpo — superficie limpiable */}
      <mesh
        castShadow
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        position={[0, 0.5, 0]}
      >
        <sphereGeometry args={[0.6, 64, 64]} />
        <cleaningMaterial
          uDirtyMap={dirtyTexture}
          uCleanMap={cleanTexture}
          uMaskMap={maskTexture}
          uSparkleMap={sparkleMap}
        />
      </mesh>

      {/* Base — el radio de arriba tapa la unión con la esfera (y=0.125,
          radio≈0.468 ahí). Además, el polo inferior de la esfera está en
          y=-0.1 (0.5 de centro - 0.6 de radio): la base tiene que llegar
          hasta más abajo que eso o ese "culito" de la esfera queda
          colgando sin nada que lo tape por debajo. Antes no se notaba
          porque la cámara no dejaba mirar desde ahí, pero con paneo libre
          sí. */}
      <mesh castShadow receiveShadow position={[0, 0, 0]}>
        <cylinderGeometry args={[0.48, 0.58, 0.25, 32]} />
        <meshStandardMaterial color={TRIM_COLOR} roughness={0.7} metalness={0.1} />
      </mesh>

      {/* Cuello — abajo (radio 0.4) tapa la unión con el cuerpo, igual que
          la base (esfera mide ≈0.385 de radio en y=0.96). Arriba (radio
          0.22) tiene que ser angosto para calzar con el borde de la tapa
          (radio ≈0.237 en y≈1.16, donde termina el cuello) — con el mismo
          radio ancho de abajo en todo el cuello, quedaba un plato/collar
          sobresaliendo debajo de la tapa en vez de una transición suave. */}
      <mesh castShadow receiveShadow position={[0, 1.06, 0]}>
        <cylinderGeometry args={[0.22, 0.4, 0.2, 32]} />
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

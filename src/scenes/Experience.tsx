import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import { useGameStore } from '../state/useGameStore'
import { RestorableObject } from './RestorableObject'

const OBJECT_TARGET: [number, number, number] = [0, 0.5, 0]

export function Experience() {
  const objectKey = useGameStore((state) => state.objectKey)

  return (
    <Canvas
      shadows
      camera={{ position: [0, 1.1, 3], fov: 40 }}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    >
      <color attach="background" args={['#2b2420']} />

      <ambientLight intensity={0.45} color="#ffe8cf" />
      <directionalLight
        castShadow
        position={[2.5, 3.5, 2]}
        intensity={1.6}
        color="#fff1de"
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-2, 1, -1.5]} intensity={0.35} color="#ffb37a" />

      <RestorableObject key={objectKey} />

      <mesh receiveShadow position={[0, -0.85, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3, 48]} />
        <meshStandardMaterial color="#3a2f28" roughness={0.9} />
      </mesh>

      {/* Click izquierdo / un dedo quedan libres para la herramienta de
          limpieza; la cámara orbita con click derecho (mouse) o con dos
          dedos (touch, que también permite pellizcar para hacer zoom). */}
      <OrbitControls
        target={OBJECT_TARGET}
        enablePan={false}
        minDistance={1.8}
        maxDistance={4.5}
        minPolarAngle={0.5}
        maxPolarAngle={Math.PI / 2 - 0.05}
        mouseButtons={{
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        }}
        touches={{
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        }}
      />

      {/* Bloom con umbral alto: solo agarra los highlights especulares del
          metal ya limpio (ver cleaningMaterial.ts), no la escena entera —
          si no, cualquier superficie clara "brilla" y se pierde el efecto
          de "esto ya está pulido" que se busca. */}
      <EffectComposer>
        <Bloom luminanceThreshold={0.82} luminanceSmoothing={0.25} intensity={0.5} mipmapBlur />
      </EffectComposer>
    </Canvas>
  )
}

import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import * as THREE from 'three'
import { useGameStore } from '../state/useGameStore'
import { RestorableObject } from './RestorableObject'

// Un poco más abajo que el centro geométrico del cuerpo: el objeto tiene
// más "peso" (base + cuello + tapa) debajo/encima del ecuador de la
// esfera que a los costados, así que centrar el target en la esfera sola
// dejaba la base fuera de cuadro al hacer zoom máximo.
const OBJECT_TARGET: [number, number, number] = [0, 0.35, 0]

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

      {/* Entorno sintético (Lightformers generados en código, sin archivo
          .hdr externo — mismo criterio "procedural primero" que el resto
          del proyecto) para que la guarnición metálica (asa, pico, base)
          tenga reflejos reales en vez de solo responder a las luces
          directas. No afecta el shader custom del cuerpo, que no muestrea
          el entorno — solo a los meshStandardMaterial de las piezas fijas. */}
      <Environment resolution={256} environmentIntensity={0.6}>
        <Lightformer
          form="rect"
          color="#ffb877"
          intensity={2.2}
          position={[3, 4, -2]}
          scale={[6, 4, 1]}
          target={[0, 0.5, 0]}
        />
        <Lightformer
          form="rect"
          color="#7a90a8"
          intensity={0.5}
          position={[-4, 2, 3]}
          scale={[5, 3, 1]}
          target={[0, 0.5, 0]}
        />
        <Lightformer
          form="ring"
          color="#ffe3b8"
          intensity={1.1}
          position={[0, 3.5, 2.5]}
          scale={2.5}
          target={[0, 0.5, 0]}
        />
      </Environment>

      <RestorableObject key={objectKey} />

      <mesh receiveShadow position={[0, -0.85, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[3, 48]} />
        <meshStandardMaterial color="#3a2f28" roughness={0.9} />
      </mesh>

      {/* Click izquierdo / un dedo quedan libres para la herramienta de
          limpieza. Cámara (mouse): click derecho arrastra = orbitar,
          click del medio arrastra = paneo, rueda = zoom (el zoom con
          rueda no depende de mouseButtons, ya funciona solo). Shift/Ctrl +
          click derecho también panea (lo agrega gratis OrbitControls al
          tener enablePan activado). Así se puede acercar todo lo que se
          quiera y recorrer el objeto sin perder de vista ninguna parte —
          antes achicaba el zoom máximo para que siempre entrara todo el
          objeto en cámara, pero esto es más flexible: "navegar" en vez de
          estar atado a un encuadre fijo. */}
      <OrbitControls
        target={OBJECT_TARGET}
        enablePan
        minDistance={1.8}
        maxDistance={4.5}
        minPolarAngle={0.5}
        maxPolarAngle={Math.PI / 2 - 0.05}
        mouseButtons={{
          MIDDLE: THREE.MOUSE.PAN,
          RIGHT: THREE.MOUSE.ROTATE,
        }}
        touches={{
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        }}
      />

      {/* Bloom con umbral alto y radio angosto: solo agarra los highlights
          especulares puntuales del metal ya limpio (ver cleaningMaterial.ts).
          La primera versión (threshold 0.82, intensity 0.5, mipmapBlur) se
          esparcía como un lavado sobre todo el objeto y tapaba el relieve —
          mipmapBlur da un halo ancho, exactamente lo que no queremos acá. */}
      <EffectComposer>
        <Bloom luminanceThreshold={0.95} luminanceSmoothing={0.15} intensity={0.25} mipmapBlur={false} />
      </EffectComposer>
    </Canvas>
  )
}

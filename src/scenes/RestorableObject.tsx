// Objeto procedural de prototipo: una tetera armada combinando primitivas
// (cilindro + esferas + toro). Cuando haya assets .glb (Poly Haven / Kenney.nl),
// este grupo se reemplaza por un <primitive object={gltf.scene} /> cargado con
// useGLTF de drei, manteniendo la misma posición/escala general.
export function RestorableObject() {
  return (
    <group position={[0, -0.4, 0]}>
      {/* Cuerpo */}
      <mesh castShadow receiveShadow position={[0, 0.5, 0]}>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color="#b5652f" roughness={0.55} metalness={0.15} />
      </mesh>

      {/* Base */}
      <mesh castShadow receiveShadow position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.35, 0.45, 0.15, 32]} />
        <meshStandardMaterial color="#8f4c24" roughness={0.6} metalness={0.15} />
      </mesh>

      {/* Cuello */}
      <mesh castShadow receiveShadow position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.22, 0.28, 0.18, 32]} />
        <meshStandardMaterial color="#b5652f" roughness={0.55} metalness={0.15} />
      </mesh>

      {/* Tapa */}
      <mesh castShadow receiveShadow position={[0, 1.2, 0]}>
        <sphereGeometry args={[0.24, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#9a5528" roughness={0.5} metalness={0.2} />
      </mesh>

      {/* Perilla de la tapa */}
      <mesh castShadow receiveShadow position={[0, 1.38, 0]}>
        <sphereGeometry args={[0.06, 16, 16]} />
        <meshStandardMaterial color="#e0b070" roughness={0.4} metalness={0.4} />
      </mesh>

      {/* Pico */}
      <mesh
        castShadow
        receiveShadow
        position={[0.62, 0.68, 0]}
        rotation={[0, 0, -0.9]}
      >
        <cylinderGeometry args={[0.05, 0.11, 0.55, 20]} />
        <meshStandardMaterial color="#b5652f" roughness={0.55} metalness={0.15} />
      </mesh>

      {/* Asa */}
      <mesh
        castShadow
        receiveShadow
        position={[-0.64, 0.6, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[0.28, 0.055, 16, 32, Math.PI * 1.35]} />
        <meshStandardMaterial color="#8f4c24" roughness={0.6} metalness={0.15} />
      </mesh>
    </group>
  )
}

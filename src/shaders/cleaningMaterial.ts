import { shaderMaterial } from '@react-three/drei'
import { extend, type ThreeElement } from '@react-three/fiber'
import * as THREE from 'three'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D uDirtyMap;
  uniform sampler2D uCleanMap;
  uniform sampler2D uMaskMap;
  uniform vec3 uLightDirection;
  uniform float uAmbient;

  varying vec2 vUv;
  varying vec3 vWorldNormal;

  void main() {
    float mask = texture2D(uMaskMap, vUv).r;
    vec3 dirty = texture2D(uDirtyMap, vUv).rgb;
    vec3 clean = texture2D(uCleanMap, vUv).rgb;
    vec3 base = mix(dirty, clean, mask);

    // Direccional simple en espacio mundo: no dependemos de las luces de la
    // escena para que la mezcla sucio/limpio se vea siempre bien iluminada,
    // incluso mientras la cámara orbita.
    float diffuse = max(dot(normalize(vWorldNormal), normalize(uLightDirection)), 0.0);
    vec3 lit = base * (uAmbient + diffuse * (1.0 - uAmbient));

    gl_FragColor = vec4(lit, 1.0);
  }
`

export const CleaningMaterialImpl = shaderMaterial(
  {
    uDirtyMap: null as THREE.Texture | null,
    uCleanMap: null as THREE.Texture | null,
    uMaskMap: null as THREE.Texture | null,
    uLightDirection: new THREE.Vector3(0.6, 0.8, 0.5).normalize(),
    uAmbient: 0.45,
  },
  vertexShader,
  fragmentShader,
)

extend({ CleaningMaterial: CleaningMaterialImpl })

declare module '@react-three/fiber' {
  interface ThreeElements {
    cleaningMaterial: ThreeElement<typeof CleaningMaterialImpl>
  }
}

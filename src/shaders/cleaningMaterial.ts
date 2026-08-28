import { shaderMaterial } from '@react-three/drei'
import { extend, type ThreeElement } from '@react-three/fiber'
import * as THREE from 'three'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// Nota: "cameraPosition" no se declara ni se pasa como uniform propio —
// three.js lo agrega automáticamente a todos los shaders (ver
// WebGLProgram.js), declararlo de nuevo acá sería un error de compilación
// por redefinición.
const fragmentShader = /* glsl */ `
  uniform sampler2D uDirtyMap;
  uniform sampler2D uCleanMap;
  uniform sampler2D uMaskMap;
  uniform sampler2D uSparkleMap;
  uniform vec3 uLightDirection;
  uniform float uAmbient;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    float mask = texture2D(uMaskMap, vUv).r;
    vec3 dirty = texture2D(uDirtyMap, vUv).rgb;
    vec3 clean = texture2D(uCleanMap, vUv).rgb;
    vec3 base = mix(dirty, clean, mask);

    vec3 normal = normalize(vWorldNormal);
    vec3 lightDir = normalize(uLightDirection);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);

    // Direccional simple en espacio mundo: no dependemos de las luces de la
    // escena para que la mezcla sucio/limpio se vea siempre bien iluminada,
    // incluso mientras la cámara orbita.
    float diffuse = max(dot(normal, lightDir), 0.0);
    vec3 lit = base * (uAmbient + diffuse * (1.0 - uAmbient));

    // Especular: sucio queda mate (casi sin brillo), limpio se comporta
    // como metal pulido — es lo que más vende "esto ya está restaurado"
    // a simple vista, más que el color en sí.
    vec3 halfDir = normalize(lightDir + viewDir);
    float specAngle = max(dot(normal, halfDir), 0.0);
    float shininess = mix(6.0, 80.0, mask);
    // Textura de grano fino: sin esto el brillo limpio se ve como
    // plástico perfecto; con ella, como metal pulido a mano.
    float sparkle = texture2D(uSparkleMap, vUv * 6.0).r;
    float specular = pow(specAngle, shininess) * mix(0.03, 0.8, mask) * mix(0.6, 1.0, sparkle);
    lit += specular * vec3(1.0, 0.97, 0.9);

    // Fresnel: un borde de luz sutil solo donde ya está limpio (mask alto).
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
    lit += fresnel * mask * 0.12 * vec3(1.0, 0.9, 0.75);

    gl_FragColor = vec4(lit, 1.0);
  }
`

export const CleaningMaterialImpl = shaderMaterial(
  {
    uDirtyMap: null as THREE.Texture | null,
    uCleanMap: null as THREE.Texture | null,
    uMaskMap: null as THREE.Texture | null,
    uSparkleMap: null as THREE.Texture | null,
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

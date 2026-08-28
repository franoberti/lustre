import { shaderMaterial } from '@react-three/drei'
import { extend, type ThreeElement } from '@react-three/fiber'
import * as THREE from 'three'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;
  varying vec3 vWorldTangent;
  varying vec3 vWorldBitangent;

  void main() {
    vUv = uv;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);

    // Tangente/bitangente calculadas analíticamente a partir de la normal
    // local — válido porque el cuerpo es una esfera centrada en el origen
    // (normal local == posición local normalizada). Más simple y directo
    // que depender de un atributo "tangent" precomputado en la geometría.
    // Cerca de los polos (normal casi paralela al eje "up") el cross
    // product de referencia degenera a casi cero; se cambia el eje de
    // referencia ahí para no terminar normalizando un vector nulo (NaN).
    vec3 localNormal = normalize(position);
    vec3 referenceUp = vec3(0.0, 1.0, 0.0);
    if (abs(dot(localNormal, referenceUp)) > 0.999) {
      referenceUp = vec3(1.0, 0.0, 0.0);
    }
    vec3 localTangent = normalize(cross(referenceUp, localNormal));
    vec3 localBitangent = cross(localNormal, localTangent);
    vWorldTangent = normalize(mat3(modelMatrix) * localTangent);
    vWorldBitangent = normalize(mat3(modelMatrix) * localBitangent);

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
  varying vec3 vWorldTangent;
  varying vec3 vWorldBitangent;

  // Debe coincidir con el "size" de createDirtyTexture() en
  // proceduralTextures.ts (512 por defecto).
  const float DIRTY_MAP_TEXEL = 1.0 / 512.0;

  void main() {
    float mask = texture2D(uMaskMap, vUv).r;
    // Las texturas se generan con canvas 2D (colores ya "de pantalla",
    // sRGB), pero desde que hay postprocesado (EffectComposer/Bloom en
    // Experience.tsx) toda la escena pasa por una conversión final de
    // lineal a sRGB antes de mostrarse — los materiales estándar de three
    // ya cuentan con eso, este shader custom no. Sin decodificar acá, el
    // color pasa por esa curva de gamma DOS veces y sale aclarado y
    // desaturado. Se decodifica a lineal al muestrear (aproximado con
    // pow 2.2) para que la única conversión a sRGB sea la del final.
    vec3 dirty = pow(texture2D(uDirtyMap, vUv).rgb, vec3(2.2));
    vec3 clean = pow(texture2D(uCleanMap, vUv).rgb, vec3(2.2));
    vec3 base = mix(dirty, clean, mask);

    // Relieve: se deriva de la propia textura sucia (más oscuro = más
    // "grumo" de mugre/óxido) en vez de generar un mapa de altura aparte
    // — así el bump y el color de la suciedad siempre coinciden. Se mide
    // por diferencias finitas (cuánto cambia el brillo hacia U y hacia V)
    // y se usa para inclinar la normal en el espacio tangente de la
    // esfera. Limpio queda casi sin relieve (pulido); sucio, marcado.
    float heightCenter = dot(texture2D(uDirtyMap, vUv).rgb, vec3(0.299, 0.587, 0.114));
    float heightU = dot(texture2D(uDirtyMap, vUv + vec2(DIRTY_MAP_TEXEL, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float heightV = dot(texture2D(uDirtyMap, vUv + vec2(0.0, DIRTY_MAP_TEXEL)).rgb, vec3(0.299, 0.587, 0.114));
    float dHdu = heightU - heightCenter;
    float dHdv = heightV - heightCenter;
    float bumpStrength = mix(9.0, 0.5, mask);

    vec3 T = normalize(vWorldTangent);
    vec3 B = normalize(vWorldBitangent);
    vec3 flatNormal = normalize(vWorldNormal);
    vec3 normal = normalize(flatNormal - T * dHdu * bumpStrength - B * dHdv * bumpStrength);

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
    float shininess = mix(6.0, 110.0, mask);
    // Textura de grano fino: sin esto el brillo limpio se ve como una
    // mancha lisa (lee como "pintado encima"); con un contraste fuerte
    // (0.15 a 1.0, no 0.6 a 1.0) quedan motitas oscuras visibles adentro
    // del highlight, como metal pulido a mano, no plástico ni pintura.
    float sparkle = texture2D(uSparkleMap, vUv * 6.0).r;
    float specular = pow(specAngle, shininess) * mix(0.02, 0.35, mask) * mix(0.15, 1.0, sparkle);
    // Tinte cobrizo (rojizo), no dorado — (1.0, 0.8, 0.5) leía más a
    // bronce/oro que a cobre; el cobre real es más rojo que amarillo.
    lit += specular * vec3(1.0, 0.62, 0.4);

    // Fresnel: un borde de luz sutil solo donde ya está limpio (mask alto).
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 3.0);
    lit += fresnel * mask * 0.08 * vec3(1.0, 0.78, 0.6);

    // Sin este clamp, especular+fresnel pueden sumar muy por encima de 1.0
    // en los highlights — el post-procesado de bloom (ver Experience.tsx)
    // lee esos picos sin techo y los esparce como un lavado parejo sobre
    // todo el objeto, tapando el relieve y aplanando el contraste
    // sucio/limpio.
    lit = clamp(lit, 0.0, 1.3);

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
    // Bajado de 0.45: con ese piso, ambient+diffuse por sí solos ya
    // acercaban el cobre limpio a blanco sin necesitar especular. Más
    // contraste entre luz/sombra también ayuda a que no se vea "plano".
    uAmbient: 0.32,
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

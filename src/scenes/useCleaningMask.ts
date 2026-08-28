import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { updateBrushSound } from '../audio/audioEngine'

const MASK_SIZE = 384
// Más chico que antes: un pincel más fino obliga a pasar el paño de
// verdad por toda la superficie en vez de limpiar media tetera de un
// solo manotazo.
const BRUSH_RADIUS = 16
// Un texel cuenta como "limpio" a partir de este valor (0-255). Con esto el
// progreso mide cuánta SUPERFICIE fue tocada, no el brillo promedio — con
// promedio, una zona repasada muchas veces (bien saturada) puede compensar
// una zona nunca tocada y el cartel de "restaurado" salta con un parche
// todavía sucio a la vista.
//
// El shader mezcla sucio/limpio directamente con este valor de máscara
// (mix(dirty, clean, mask)), así que un umbral bajo (140/255 ≈ 55%) contaba
// como "listo" un texel que todavía se ve ~45% sucio en pantalla. Con 215
// (≈84%) recién cuenta cuando ya se ve predominantemente limpio.
const CLEAN_PIXEL_THRESHOLD = 215

// El cuerpo es una esfera completa, pero el cuello y la base (piezas fijas)
// tapan sus polos, y los límites de OrbitControls impiden ver directamente
// desde arriba/abajo — esa zona nunca es alcanzable con el mouse. Si el
// progreso se midiera sobre el 100% del UV, el 100% de limpieza sería
// físicamente imposible. Por eso el progreso solo se mide sobre la franja
// central (el "cinturón" visible y alcanzable del cuerpo).
const REACHABLE_V_MIN = 0.18
const REACHABLE_V_MAX = 0.68
// v=0 es el polo superior y v=1 el inferior, pero el canvas de la máscara
// se pinta con la Y invertida (ver paintAt), así que la franja se invierte acá.
const SAMPLE_SOURCE_Y = Math.round((1 - REACHABLE_V_MAX) * MASK_SIZE)
const SAMPLE_SOURCE_HEIGHT = Math.round((REACHABLE_V_MAX - REACHABLE_V_MIN) * MASK_SIZE)

// Tamaño del canvas donde se precalcula el "dab" (la estampa del paño).
// Suficiente margen para que los blobs que se desparraman del centro no se
// corten en el borde.
const DAB_SIZE = Math.ceil(BRUSH_RADIUS * 2.8)
// Distancia entre estampas al interpolar un trazo — más chico que
// BRUSH_RADIUS para que se solapen y no queden huecos en un arrastre rápido.
const STAMP_SPACING = BRUSH_RADIUS * 0.3
// Si el salto entre dos eventos de puntero es más grande que esto, no se
// interpola: la U de la esfera da la vuelta en 0/1, así que un trazo que
// cruza esa costura (o salta de un lado a otro por la curvatura cerca del
// silueta) mediría un salto de UV enorme — interpolarlo dibujaría una
// franja larga y falsa cruzando la textura entera.
const MAX_INTERP_DISTANCE = MASK_SIZE * 0.25
// Cuánto se estira una estampa en la dirección del arrastre según la
// velocidad (distancia recorrida en ese evento de puntero) — un roce lento
// deja una marca redonda, un pasada rápida deja una raya de paño.
const MAX_STRETCH = 2.4

// Una sola estampa orgánica (varios blobs suaves superpuestos y un par de
// "hilachas" finas, no un círculo perfecto) generada una vez y reusada con
// rotación/escala aleatoria en cada toque — se ve como un trapo real, no
// como un sello.
function createDabStamp(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = DAB_SIZE
  canvas.height = DAB_SIZE
  const ctx = canvas.getContext('2d')!
  const center = DAB_SIZE / 2

  const blobCount = 7
  for (let i = 0; i < blobCount; i++) {
    const angle = (i / blobCount) * Math.PI * 2 + Math.random() * 0.6
    const dist = Math.random() * BRUSH_RADIUS * 0.35
    const bx = center + Math.cos(angle) * dist
    const by = center + Math.sin(angle) * dist
    const radius = BRUSH_RADIUS * (0.4 + Math.random() * 0.45)

    const gradient = ctx.createRadialGradient(bx, by, 0, bx, by, radius)
    gradient.addColorStop(0, 'rgba(255,255,255,0.9)')
    gradient.addColorStop(0.7, 'rgba(255,255,255,0.5)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(bx, by, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  // Hilachas finas radiando del borde, para romper el contorno redondo.
  const frayCount = 5
  for (let i = 0; i < frayCount; i++) {
    const angle = Math.random() * Math.PI * 2
    const startR = BRUSH_RADIUS * 0.5
    const endR = BRUSH_RADIUS * (0.85 + Math.random() * 0.3)
    const sx = center + Math.cos(angle) * startR
    const sy = center + Math.sin(angle) * startR
    const ex = center + Math.cos(angle) * endR
    const ey = center + Math.sin(angle) * endR
    ctx.strokeStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.2})`
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(sx, sy)
    ctx.lineTo(ex, ey)
    ctx.stroke()
  }

  return canvas
}

export function useCleaningMask(onProgress: (value: number) => void) {
  const canvas = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = MASK_SIZE
    c.height = MASK_SIZE
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, MASK_SIZE, MASK_SIZE)
    return c
  }, [])

  const dabStamp = useMemo(() => createDabStamp(), [])

  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas)
    t.minFilter = THREE.LinearFilter
    t.magFilter = THREE.LinearFilter
    return t
  }, [canvas])

  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress

  const lastPoint = useRef<{ x: number; y: number } | null>(null)

  const api = useMemo(() => {
    const ctx = canvas.getContext('2d')!

    const measureProgress = () => {
      // Se lee directo de la máscara a resolución completa — nada de
      // achicar con drawImage, que promedia (suaviza) píxeles vecinos al
      // escalar y puede "esconder" un parche chico todavía sucio dentro
      // del promedio con sus vecinos ya limpios.
      const { data } = ctx.getImageData(0, SAMPLE_SOURCE_Y, MASK_SIZE, SAMPLE_SOURCE_HEIGHT)
      const pixelCount = data.length / 4
      let cleanPixels = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] >= CLEAN_PIXEL_THRESHOLD) cleanPixels++
      }
      const coverage = cleanPixels / pixelCount
      onProgressRef.current(coverage)
    }

    const uvToMaskXY = (u: number, v: number) => ({ x: u * MASK_SIZE, y: (1 - v) * MASK_SIZE })

    // angle/stretch alinean y alargan la estampa con la dirección del
    // arrastre (una raya de paño en vez de un punto); sin ellos (primer
    // toque de un trazo) queda una marca redonda con rotación al azar.
    const stampAt = (x: number, y: number, angle?: number, stretch = 1) => {
      const rotation = angle ?? Math.random() * Math.PI * 2
      const jitter = 0.85 + Math.random() * 0.3
      ctx.save()
      // Menos opaco que antes: un solo roce ligero no deja el punto
      // perfectamente limpio de una — hace falta pasar el paño un par de
      // veces, como al frotar de verdad.
      ctx.globalAlpha = 0.55 + Math.random() * 0.2
      ctx.translate(x, y)
      ctx.rotate(rotation)
      ctx.scale(jitter * stretch, jitter * 0.8)
      ctx.drawImage(dabStamp, -DAB_SIZE / 2, -DAB_SIZE / 2)
      ctx.restore()
    }

    const beginStroke = (u: number, v: number) => {
      const point = uvToMaskXY(u, v)
      lastPoint.current = point
      stampAt(point.x, point.y)
      texture.needsUpdate = true
      measureProgress()
    }

    const continueStroke = (u: number, v: number) => {
      const point = uvToMaskXY(u, v)
      const prev = lastPoint.current ?? point
      const dx = point.x - prev.x
      const dy = point.y - prev.y
      const distance = Math.hypot(dx, dy)
      if (distance > MAX_INTERP_DISTANCE) {
        stampAt(point.x, point.y)
      } else {
        const angle = Math.atan2(dy, dx)
        const stretch = Math.min(1 + distance / (BRUSH_RADIUS * 2.5), MAX_STRETCH)
        const steps = Math.max(1, Math.ceil(distance / STAMP_SPACING))
        for (let i = 1; i <= steps; i++) {
          const t = i / steps
          stampAt(prev.x + dx * t, prev.y + dy * t, angle + (Math.random() - 0.5) * 0.2, stretch)
        }
        // El volumen del frotado sigue la velocidad real del arrastre en
        // vez de sonar siempre igual mientras se mantiene apretado.
        updateBrushSound(distance / (BRUSH_RADIUS * 3.5))
      }
      lastPoint.current = point
      texture.needsUpdate = true
      measureProgress()
    }

    return { beginStroke, continueStroke }
  }, [canvas, dabStamp, texture])

  return { maskTexture: texture, ...api }
}

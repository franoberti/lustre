import { useMemo, useRef } from 'react'
import * as THREE from 'three'

const MASK_SIZE = 256
const BRUSH_RADIUS = 26
// Un texel cuenta como "limpio" a partir de este valor (0-255). Con esto el
// progreso mide cuánta SUPERFICIE fue tocada, no el brillo promedio — con
// promedio, una zona repasada muchas veces (bien saturada) puede compensar
// una zona nunca tocada y el cartel de "restaurado" salta con un parche
// todavía sucio a la vista.
const CLEAN_PIXEL_THRESHOLD = 140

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
const DAB_SIZE = Math.ceil(BRUSH_RADIUS * 2.6)
// Distancia entre estampas al interpolar un trazo — más chico que
// BRUSH_RADIUS para que se solapen y no queden huecos en un arrastre rápido.
const STAMP_SPACING = BRUSH_RADIUS * 0.35
// Si el salto entre dos eventos de puntero es más grande que esto, no se
// interpola: la U de la esfera da la vuelta en 0/1, así que un trazo que
// cruza esa costura (o salta de un lado a otro por la curvatura cerca del
// silueta) mediría un salto de UV enorme — interpolarlo dibujaría una
// franja larga y falsa cruzando la textura entera.
const MAX_INTERP_DISTANCE = MASK_SIZE * 0.25

// Una sola estampa orgánica (varios blobs suaves superpuestos, no un
// círculo perfecto) generada una vez y reusada con rotación/escala
// aleatoria en cada toque — se ve como un paño real, no como un sello.
function createDabStamp(): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = DAB_SIZE
  canvas.height = DAB_SIZE
  const ctx = canvas.getContext('2d')!
  const center = DAB_SIZE / 2

  const blobCount = 6
  for (let i = 0; i < blobCount; i++) {
    const angle = (i / blobCount) * Math.PI * 2 + Math.random() * 0.6
    const dist = Math.random() * BRUSH_RADIUS * 0.3
    const bx = center + Math.cos(angle) * dist
    const by = center + Math.sin(angle) * dist
    const radius = BRUSH_RADIUS * (0.55 + Math.random() * 0.35)

    const gradient = ctx.createRadialGradient(bx, by, 0, bx, by, radius)
    gradient.addColorStop(0, 'rgba(255,255,255,0.85)')
    gradient.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = gradient
    ctx.beginPath()
    ctx.arc(bx, by, radius, 0, Math.PI * 2)
    ctx.fill()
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

    const stampAt = (x: number, y: number) => {
      const angle = Math.random() * Math.PI * 2
      const scale = 0.85 + Math.random() * 0.3
      ctx.save()
      ctx.globalAlpha = 0.85 + Math.random() * 0.15
      ctx.translate(x, y)
      ctx.rotate(angle)
      ctx.scale(scale, scale)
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
        const steps = Math.max(1, Math.ceil(distance / STAMP_SPACING))
        for (let i = 1; i <= steps; i++) {
          const t = i / steps
          stampAt(prev.x + dx * t, prev.y + dy * t)
        }
      }
      lastPoint.current = point
      texture.needsUpdate = true
      measureProgress()
    }

    return { beginStroke, continueStroke }
  }, [canvas, dabStamp, texture])

  return { maskTexture: texture, ...api }
}

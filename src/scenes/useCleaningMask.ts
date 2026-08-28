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

  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas)
    t.minFilter = THREE.LinearFilter
    t.magFilter = THREE.LinearFilter
    return t
  }, [canvas])

  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress

  const api = useMemo(() => {
    const ctx = canvas.getContext('2d')!

    const measureProgress = () => {
      // Se lee directo de la máscara a resolución completa — nada de
      // achicar con drawImage, que promedia (suaviza) píxeles vecinos al
      // escalar y puede "esconder" un parche chico todavía sucio dentro
      // del promedio con sus vecinos ya limpios.
      const { data } = ctx.getImageData(
        0,
        SAMPLE_SOURCE_Y,
        MASK_SIZE,
        SAMPLE_SOURCE_HEIGHT,
      )
      const pixelCount = data.length / 4
      let cleanPixels = 0
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] >= CLEAN_PIXEL_THRESHOLD) cleanPixels++
      }
      const coverage = cleanPixels / pixelCount
      onProgressRef.current(coverage)
    }

    const paintAt = (u: number, v: number) => {
      const x = u * MASK_SIZE
      const y = (1 - v) * MASK_SIZE
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, BRUSH_RADIUS)
      gradient.addColorStop(0, 'rgba(255,255,255,0.9)')
      gradient.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(x, y, BRUSH_RADIUS, 0, Math.PI * 2)
      ctx.fill()
      texture.needsUpdate = true
      measureProgress()
    }

    return { paintAt }
  }, [canvas, texture])

  return { maskTexture: texture, ...api }
}

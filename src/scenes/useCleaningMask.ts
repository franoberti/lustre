import { useMemo, useRef } from 'react'
import * as THREE from 'three'

const MASK_SIZE = 256
const SAMPLE_SIZE = 48
const BRUSH_RADIUS = 26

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
const SAMPLE_SOURCE_Y = (1 - REACHABLE_V_MAX) * MASK_SIZE
const SAMPLE_SOURCE_HEIGHT = (REACHABLE_V_MAX - REACHABLE_V_MIN) * MASK_SIZE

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

  const sampleCanvas = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = SAMPLE_SIZE
    c.height = SAMPLE_SIZE
    return c
  }, [])

  const onProgressRef = useRef(onProgress)
  onProgressRef.current = onProgress

  const api = useMemo(() => {
    const ctx = canvas.getContext('2d')!
    const sampleCtx = sampleCanvas.getContext('2d')!

    const measureProgress = () => {
      sampleCtx.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
      sampleCtx.drawImage(
        canvas,
        0,
        SAMPLE_SOURCE_Y,
        MASK_SIZE,
        SAMPLE_SOURCE_HEIGHT,
        0,
        0,
        SAMPLE_SIZE,
        SAMPLE_SIZE,
      )
      const { data } = sampleCtx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE)
      let total = 0
      for (let i = 0; i < data.length; i += 4) {
        total += data[i]
      }
      const coverage = total / (data.length / 4) / 255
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
  }, [canvas, sampleCanvas, texture])

  return { maskTexture: texture, ...api }
}

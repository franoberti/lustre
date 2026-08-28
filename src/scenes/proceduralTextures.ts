import * as THREE from 'three'

// Texturas generadas por procedimiento para no depender de archivos externos
// en el prototipo. Cuando haya arte definitivo, reemplazar por
// THREE.TextureLoader().load('/textures/objeto-sucio.png') y
// '/textures/objeto-limpio.png' (public/textures ya está preparado para eso).

function makeCanvas(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return { canvas, ctx: canvas.getContext('2d')! }
}

function speckle(
  ctx: CanvasRenderingContext2D,
  size: number,
  count: number,
  radius: [number, number],
  color: (alpha: number) => string,
) {
  for (let i = 0; i < count; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = radius[0] + Math.random() * (radius[1] - radius[0])
    const alpha = 0.05 + Math.random() * 0.2
    ctx.fillStyle = color(alpha)
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function createCleanTexture(size = 512) {
  const { canvas, ctx } = makeCanvas(size)

  const gradient = ctx.createLinearGradient(0, 0, size, size)
  gradient.addColorStop(0, '#e0a161')
  gradient.addColorStop(0.5, '#c98a4b')
  gradient.addColorStop(1, '#b5732f')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  speckle(ctx, size, 500, [1, 3], (a) => `rgba(255, 220, 180, ${a})`)
  speckle(ctx, size, 300, [1, 2], (a) => `rgba(120, 70, 30, ${a * 0.6})`)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

export function createDirtyTexture(size = 512) {
  const { canvas, ctx } = makeCanvas(size)

  ctx.fillStyle = '#4b3a2c'
  ctx.fillRect(0, 0, size, size)

  speckle(ctx, size, 900, [2, 6], (a) => `rgba(30, 22, 16, ${a})`)
  speckle(ctx, size, 400, [3, 9], (a) => `rgba(90, 60, 30, ${a * 0.7})`)
  speckle(ctx, size, 250, [1, 3], (a) => `rgba(150, 110, 60, ${a * 0.5})`)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

// Ruido fino en escala de grises: modula el brillo especular del shader
// de limpieza (src/shaders/cleaningMaterial.ts) para que el highlight de
// las zonas limpias lea como metal pulido a mano, no como plástico liso.
export function createSparkleMap(size = 128) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const imageData = ctx.createImageData(size, size)
  for (let i = 0; i < imageData.data.length; i += 4) {
    // Promedio de dos random(): grano más parejo que un ruido plano, sin
    // caer en manchas grandes.
    const value = Math.round(((Math.random() + Math.random()) / 2) * 255)
    imageData.data[i] = value
    imageData.data[i + 1] = value
    imageData.data[i + 2] = value
    imageData.data[i + 3] = 255
  }
  ctx.putImageData(imageData, 0, 0)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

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

// Ruido de valor con interpolación suave entre una grilla de puntos
// aleatorios — da parches orgánicos tipo nube, a diferencia de puntos
// random puros (que se ven "granulados") o de círculos repetidos (que se
// leen como lunares en vez de mugre real).
function valueNoiseLayer(size: number, cellSize: number): Float32Array {
  const gridSize = Math.ceil(size / cellSize) + 2
  const grid: number[][] = []
  for (let y = 0; y < gridSize; y++) {
    grid.push(Array.from({ length: gridSize }, () => Math.random()))
  }
  const smoothstep = (t: number) => t * t * (3 - 2 * t)
  const field = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const gy = y / cellSize
    const y0 = Math.floor(gy)
    const ty = smoothstep(gy - y0)
    for (let x = 0; x < size; x++) {
      const gx = x / cellSize
      const x0 = Math.floor(gx)
      const tx = smoothstep(gx - x0)
      const v00 = grid[y0][x0]
      const v10 = grid[y0][x0 + 1]
      const v01 = grid[y0 + 1][x0]
      const v11 = grid[y0 + 1][x0 + 1]
      const vx0 = v00 + (v10 - v00) * tx
      const vx1 = v01 + (v11 - v01) * tx
      field[y * size + x] = vx0 + (vx1 - vx0) * ty
    }
  }
  return field
}

// Suma varias capas de ruido a distinta escala (manchas grandes + parches
// medianos + grano fino) para un resultado fractal, no un solo tamaño de
// mancha repetido.
function fractalNoise(size: number, octaves: Array<[cellSize: number, weight: number]>): Float32Array {
  const result = new Float32Array(size * size)
  let totalWeight = 0
  for (const [cellSize, weight] of octaves) {
    const layer = valueNoiseLayer(size, cellSize)
    for (let i = 0; i < result.length; i++) result[i] += layer[i] * weight
    totalWeight += weight
  }
  for (let i = 0; i < result.length; i++) result[i] /= totalWeight
  return result
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

// Vetas de chorreado (agua/óxido escurriendo), vende la idea de suciedad
// acumulada con el tiempo en vez de "pintada pareja". La primera versión
// eran rectángulos de bordes duros — se leían como rayas sueltas encima
// de la mugre, no como parte de ella. Ahora son más anchas, bien
// desenfocadas (ctx.filter blur) y menos opacas, para que se fundan con
// el ruido de fondo en vez de destacar como una línea.
function drawDripStains(ctx: CanvasRenderingContext2D, size: number) {
  ctx.save()
  ctx.filter = `blur(${Math.round(size * 0.012)}px)`
  const count = 3 + Math.floor(Math.random() * 3)
  for (let i = 0; i < count; i++) {
    const x = Math.random() * size
    const startY = Math.random() * size * 0.45
    const length = size * (0.2 + Math.random() * 0.35)
    const width = size * (0.02 + Math.random() * 0.025)
    const gradient = ctx.createLinearGradient(x, startY, x, startY + length)
    gradient.addColorStop(0, 'rgba(18, 13, 9, 0.16)')
    gradient.addColorStop(1, 'rgba(18, 13, 9, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(x - width / 2, startY, width, length)
  }
  ctx.restore()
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

  // Cobre más oscuro/saturado que la primera versión (#e0a161 etc.): una
  // vez sumados ambient+diffuse+especular, esos tonos leían casi blancos
  // en pantalla — bajar el piso de color es más confiable que perseguir
  // el problema solo ajustando las luces.
  const gradient = ctx.createLinearGradient(0, 0, size, size)
  gradient.addColorStop(0, '#b8763a')
  gradient.addColorStop(0.5, '#a5652a')
  gradient.addColorStop(1, '#8f5722')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)

  speckle(ctx, size, 500, [1, 3], (a) => `rgba(220, 180, 140, ${a * 0.7})`)
  speckle(ctx, size, 300, [1, 2], (a) => `rgba(90, 50, 20, ${a * 0.6})`)

  const texture = new THREE.CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}

export function createDirtyTexture(size = 512) {
  const { canvas, ctx } = makeCanvas(size)

  // Tres escalas de ruido sumadas: manchas grandes de óxido/hollín,
  // parches medianos y grano fino — un solo octave se ve repetitivo,
  // la suma se lee como mugre acumulada de verdad.
  const noise = fractalNoise(size, [
    [size / 3, 1],
    [size / 9, 0.6],
    [size / 28, 0.3],
  ])

  const dust = { r: 75, g: 58, b: 44 } // polvo/tierra base (el #4b3a2c anterior)
  const rust = { r: 122, g: 62, b: 34 } // óxido cálido
  const soot = { r: 26, g: 20, b: 15 } // hollín/mugre oscura acumulada

  const imageData = ctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) {
    const n = noise[i]
    let r: number
    let g: number
    let b: number
    if (n < 0.5) {
      // Polvo base con algo de óxido asomando.
      const t = n / 0.5
      r = lerp(dust.r, rust.r, t * 0.55)
      g = lerp(dust.g, rust.g, t * 0.55)
      b = lerp(dust.b, rust.b, t * 0.55)
    } else {
      // De óxido a hollín concentrado en las zonas más "sucias" del ruido.
      const t = (n - 0.5) / 0.5
      r = lerp(rust.r, soot.r, t)
      g = lerp(rust.g, soot.g, t)
      b = lerp(rust.b, soot.b, t)
    }
    const idx = i * 4
    imageData.data[idx] = r
    imageData.data[idx + 1] = g
    imageData.data[idx + 2] = b
    imageData.data[idx + 3] = 255
  }
  ctx.putImageData(imageData, 0, 0)

  drawDripStains(ctx, size)
  // Grano fino encima de todo, para que de cerca no se vea perfectamente liso.
  speckle(ctx, size, 350, [1, 2.5], (a) => `rgba(18, 13, 9, ${a * 0.45})`)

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

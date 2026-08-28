// Motor de audio mínimo con Web Audio API nativa — todos los sonidos son
// sintetizados en código (osciladores + ruido filtrado), sin archivos de
// audio externos, siguiendo el mismo criterio "procedural primero" que ya
// se usa para la geometría y las texturas del objeto 3D.
//
// El AudioContext se crea recién en la primera interacción real del
// usuario (los navegadores bloquean el audio hasta un gesto), así que
// cada función pública llama a ensureContext() antes de sonar.

let audioContext: AudioContext | null = null
let masterGain: GainNode | null = null
let noiseBuffer: AudioBuffer | null = null
let muted = false

let brushSource: AudioBufferSourceNode | null = null
let brushFilter: BiquadFilterNode | null = null
let brushGain: GainNode | null = null
let brushLfoA: OscillatorNode | null = null
let brushLfoB: OscillatorNode | null = null

// Un roce real de tela es continuo, no una serie de golpecitos por más
// que estén bien espaciados — por eso el sonido de frotado vuelve a ser
// un loop, pero esta vez su intensidad sigue la velocidad real del
// arrastre (updateBrushSound) en vez de sonar siempre igual mientras se
// mantiene apretado el botón, que es lo que lo hacía sentir "tosco"/
// mecánico la primera vez.
const BRUSH_IDLE_GAIN = 0.012
const BRUSH_MAX_GAIN = 0.1

function ensureContext(): AudioContext {
  if (!audioContext) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    audioContext = new Ctor()
    masterGain = audioContext.createGain()
    masterGain.gain.value = muted ? 0 : 1
    masterGain.connect(audioContext.destination)
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume()
  }
  return audioContext
}

// Ruido apenas integrado (entre blanco y marrón): conserva bastante más
// agudo que un marrón cerrado, para que el filtro pasa-banda de cada
// pincelada pueda sacarle un "shh" de tela, no un golpe sordo grave.
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer
  const length = ctx.sampleRate * 2
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let smoothed = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    smoothed = (smoothed + white * 0.08) / 1.08
    data[i] = smoothed * 2.2
  }
  noiseBuffer = buffer
  return buffer
}

export function setMuted(value: boolean) {
  muted = value
  if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 1, audioContext.currentTime, 0.05)
  }
}

export function playClick() {
  const ctx = ensureContext()
  if (!masterGain) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.value = 720
  gain.gain.setValueAtTime(0.0001, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.09)
  osc.connect(gain)
  gain.connect(masterGain)
  osc.start()
  osc.stop(ctx.currentTime + 0.1)
}

// Arpegio cálido (C5-E5-G5-C6) para el momento de "restaurado" — sin
// batería ni nada estridente, un brillo breve.
export function playRestoredChime() {
  const ctx = ensureContext()
  if (!masterGain) return
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((freq, i) => {
    const start = ctx.currentTime + i * 0.09
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9)
    osc.connect(gain)
    gain.connect(masterGain!)
    osc.start(start)
    osc.stop(start + 1)
  })
}

export function startBrushSound() {
  const ctx = ensureContext()
  if (!masterGain || brushSource) return

  brushSource = ctx.createBufferSource()
  brushSource.buffer = getNoiseBuffer(ctx)
  brushSource.loop = true

  brushFilter = ctx.createBiquadFilter()
  brushFilter.type = 'bandpass'
  brushFilter.frequency.value = 1800
  brushFilter.Q.value = 0.9

  // Dos LFOs a frecuencias sin relación armónica (0.55Hz y 3.9Hz): la
  // combinación nunca cae en un ciclo corto y predecible, así el timbre
  // "respira" en vez de tener el bamboleo parejo que sonaba a hélice.
  brushLfoA = ctx.createOscillator()
  brushLfoA.frequency.value = 0.55
  const lfoGainA = ctx.createGain()
  lfoGainA.gain.value = 450
  brushLfoA.connect(lfoGainA)
  lfoGainA.connect(brushFilter.frequency)

  brushLfoB = ctx.createOscillator()
  brushLfoB.frequency.value = 3.9
  const lfoGainB = ctx.createGain()
  lfoGainB.gain.value = 220
  brushLfoB.connect(lfoGainB)
  lfoGainB.connect(brushFilter.frequency)

  brushGain = ctx.createGain()
  brushGain.gain.setValueAtTime(0.0001, ctx.currentTime)
  brushGain.gain.exponentialRampToValueAtTime(BRUSH_IDLE_GAIN, ctx.currentTime + 0.1)

  brushSource.connect(brushFilter)
  brushFilter.connect(brushGain)
  brushGain.connect(masterGain)

  brushSource.start()
  brushLfoA.start()
  brushLfoB.start()
}

// speed: 0 (quieto, apenas apoyado) a 1 (arrastre rápido) — sube y baja
// el volumen del loop en tiempo real según el movimiento real del mouse/
// dedo, para que el sonido responda a CÓMO se limpia y no sea un "on/off"
// parejo mientras se mantiene el botón apretado.
export function updateBrushSound(speed: number) {
  if (!brushGain || !audioContext) return
  const clamped = Math.min(Math.max(speed, 0), 1)
  const target = BRUSH_IDLE_GAIN + clamped * (BRUSH_MAX_GAIN - BRUSH_IDLE_GAIN)
  brushGain.gain.setTargetAtTime(target, audioContext.currentTime, 0.07)
}

export function stopBrushSound() {
  if (!brushSource || !brushGain || !audioContext) return
  const ctx = audioContext
  const source = brushSource
  const lfoA = brushLfoA
  const lfoB = brushLfoB
  const gain = brushGain

  gain.gain.cancelScheduledValues(ctx.currentTime)
  gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12)

  window.setTimeout(() => {
    source.stop()
    source.disconnect()
    lfoA?.stop()
    lfoA?.disconnect()
    lfoB?.stop()
    lfoB?.disconnect()
  }, 180)

  brushSource = null
  brushFilter = null
  brushGain = null
  brushLfoA = null
  brushLfoB = null
}

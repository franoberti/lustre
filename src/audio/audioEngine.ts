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

let scrubSource: AudioBufferSourceNode | null = null
let scrubFilter: BiquadFilterNode | null = null
let scrubGain: GainNode | null = null
let scrubLfo: OscillatorNode | null = null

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

// Ruido "marrón" (integral de ruido blanco): más suave y cálido que el
// ruido blanco puro, se acerca más a la textura de un paño que a estática.
function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer
  const length = ctx.sampleRate * 2
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let brown = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    brown = (brown + white * 0.02) / 1.02
    data[i] = brown * 3.5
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

export function startScrubbing() {
  const ctx = ensureContext()
  if (!masterGain || scrubSource) return

  scrubSource = ctx.createBufferSource()
  scrubSource.buffer = getNoiseBuffer(ctx)
  scrubSource.loop = true

  scrubFilter = ctx.createBiquadFilter()
  scrubFilter.type = 'bandpass'
  scrubFilter.frequency.value = 1200
  scrubFilter.Q.value = 0.7

  // LFO lento variando la frecuencia del filtro: rompe el tono estático
  // del loop de ruido, se siente más como un frotado irregular a mano.
  scrubLfo = ctx.createOscillator()
  scrubLfo.frequency.value = 5 + Math.random() * 3
  const lfoGain = ctx.createGain()
  lfoGain.gain.value = 300
  scrubLfo.connect(lfoGain)
  lfoGain.connect(scrubFilter.frequency)

  scrubGain = ctx.createGain()
  scrubGain.gain.setValueAtTime(0.0001, ctx.currentTime)
  scrubGain.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 0.06)

  scrubSource.connect(scrubFilter)
  scrubFilter.connect(scrubGain)
  scrubGain.connect(masterGain)

  scrubSource.start()
  scrubLfo.start()
}

export function stopScrubbing() {
  if (!scrubSource || !scrubGain || !audioContext) return
  const ctx = audioContext
  const source = scrubSource
  const lfo = scrubLfo
  const gain = scrubGain

  gain.gain.cancelScheduledValues(ctx.currentTime)
  gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1)

  window.setTimeout(() => {
    source.stop()
    source.disconnect()
    lfo?.stop()
    lfo?.disconnect()
  }, 150)

  scrubSource = null
  scrubFilter = null
  scrubGain = null
  scrubLfo = null
}

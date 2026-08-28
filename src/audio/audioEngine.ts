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

let lastDabTime = -Infinity
// Piso entre pinceladas sonoras: aunque el trazo interpole muchas estampas
// visuales por evento de puntero (para que no queden huecos), el oído no
// necesita un sonido por cada una. Se randomiza en cada pincelada (ver
// playBrushDab) — un piso FIJO hace que un trazo continuo caiga siempre
// al mismo intervalo, y un patrón perfectamente periódico suena a hélice
// de helicóptero, no a un trapo pasando por la superficie.
let nextDabGap = 0.07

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

// Un soplido corto y suave por cada pincelada real (llamado desde
// stampAt en useCleaningMask, sincronizado con la estampa visual) — nada
// de loop de fondo.
export function playBrushDab() {
  const ctx = ensureContext()
  if (!masterGain) return
  if (ctx.currentTime - lastDabTime < nextDabGap) return
  lastDabTime = ctx.currentTime
  // Se randomiza para la PRÓXIMA pincelada, no la actual — un trazo
  // continuo cae en intervalos irregulares (50-120ms) en vez de un tictac
  // parejo, que es lo que el oído lee como "hélice".
  nextDabGap = 0.05 + Math.random() * 0.07

  const buffer = getNoiseBuffer(ctx)
  const duration = 0.12 + Math.random() * 0.08
  const offset = Math.random() * Math.max(0, buffer.duration - duration - 0.05)

  const source = ctx.createBufferSource()
  source.buffer = buffer

  // Pasa-banda arriba de los graves: un "shh" de roce, no un golpe sordo
  // (un lowpass grave y periódico es exactamente lo que suena a rotor).
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1600 + Math.random() * 1400
  filter.Q.value = 0.6 + Math.random() * 0.4

  const gain = ctx.createGain()
  const now = ctx.currentTime
  const peak = 0.09 + Math.random() * 0.04
  gain.gain.setValueAtTime(0.0001, now)
  // Ataque más lento que antes: menos "golpe" percusivo, más soplido.
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.04)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  source.connect(filter)
  filter.connect(gain)
  gain.connect(masterGain)
  source.start(now, offset, duration + 0.05)
  source.stop(now + duration + 0.1)
}

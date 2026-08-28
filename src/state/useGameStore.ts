import { create } from 'zustand'
import { playRestoredChime, setMuted as setAudioMuted, stopBrushSound } from '../audio/audioEngine'

export type GameScreen = 'start' | 'playing' | 'restored'

// 0.99 y no 1.0: deja un margen mínimo por si quedan huecos de un par de
// píxeles imposibles de acertar a pixel-perfecto con un pincel orgánico,
// pero ya no tolera un parche sucio visible (antes era 0.95 = hasta 5%
// de la franja alcanzable podía seguir sucia y ya se marcaba "listo").
const RESTORED_THRESHOLD = 0.985

interface GameState {
  screen: GameScreen
  progress: number
  /** Cambia en cada reinicio para forzar el remount de RestorableObject
   *  (máscara y texturas nuevas, sin estado pegado del objeto anterior). */
  objectKey: number
  activeTool: 'cloth'
  muted: boolean
  setProgress: (value: number) => void
  startGame: () => void
  restartObject: () => void
  toggleMuted: () => void
}

export const useGameStore = create<GameState>((set) => ({
  screen: 'start',
  progress: 0,
  objectKey: 0,
  activeTool: 'cloth',
  muted: false,
  setProgress: (value) =>
    set((state) => {
      if (state.screen !== 'playing') return state
      const restored = value >= RESTORED_THRESHOLD
      if (restored) {
        stopBrushSound()
        playRestoredChime()
      }
      return { progress: value, screen: restored ? 'restored' : 'playing' }
    }),
  startGame: () => set({ screen: 'playing', progress: 0 }),
  restartObject: () =>
    set((state) => ({ screen: 'playing', progress: 0, objectKey: state.objectKey + 1 })),
  toggleMuted: () =>
    set((state) => {
      const muted = !state.muted
      setAudioMuted(muted)
      return { muted }
    }),
}))

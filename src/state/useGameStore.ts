import { create } from 'zustand'
import { playRestoredChime, setMuted as setAudioMuted, stopBrushSound } from '../audio/audioEngine'

export type GameScreen = 'start' | 'playing' | 'restored'

const RESTORED_THRESHOLD = 0.95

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

import { motion } from 'framer-motion'
import { playClick } from '../../audio/audioEngine'
import { useGameStore } from '../../state/useGameStore'

export function StartScreen() {
  const startGame = useGameStore((state) => state.startGame)

  const handleStart = () => {
    playClick()
    startGame()
  }

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-ember-950/90 px-6 text-center backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.h1
        className="font-display text-5xl font-medium tracking-tight text-ember-100 sm:text-6xl"
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.5 }}
      >
        Lustre
      </motion.h1>
      <motion.p
        className="max-w-sm text-sm text-ember-200/85"
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        Restaurá objetos antiguos, capa por capa. Sin apuro, sin límite de tiempo.
      </motion.p>
      <motion.button
        type="button"
        onClick={handleStart}
        className="min-h-11 rounded-full bg-ember-700 px-8 py-3 text-base font-medium text-ember-50 shadow-lg shadow-ember-900/40 transition outline-none hover:bg-ember-650 focus-visible:ring-2 focus-visible:ring-ember-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ember-950"
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.45, duration: 0.5 }}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.97 }}
      >
        Empezar
      </motion.button>
    </motion.div>
  )
}

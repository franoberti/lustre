import { motion } from 'framer-motion'
import { useGameStore } from '../../state/useGameStore'

export function StartScreen() {
  const startGame = useGameStore((state) => state.startGame)

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[#1c1611]/90 px-6 text-center backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.h1
        className="text-5xl font-semibold tracking-wide text-amber-100"
        initial={{ y: 16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.5 }}
      >
        Lustre
      </motion.h1>
      <motion.p
        className="max-w-sm text-sm text-amber-200/70"
        initial={{ y: 12, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        Restaurá objetos antiguos, capa por capa. Sin apuro, sin límite de tiempo.
      </motion.p>
      <motion.button
        type="button"
        onClick={startGame}
        className="rounded-full bg-amber-600 px-8 py-3 text-base font-medium text-amber-50 shadow-lg shadow-amber-900/40 transition hover:bg-amber-500"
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

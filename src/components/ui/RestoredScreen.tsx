import { motion } from 'framer-motion'
import { playClick } from '../../audio/audioEngine'
import { useGameStore } from '../../state/useGameStore'

export function RestoredScreen() {
  const restartObject = useGameStore((state) => state.restartObject)

  const handleRestart = () => {
    playClick()
    restartObject()
  }

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-ember-950/40 px-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        className="flex flex-col items-center gap-4 rounded-2xl border border-ember-400/30 bg-ember-900/95 px-10 py-8 text-center shadow-2xl shadow-ember-900/40"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.5, ease: 'easeOut' }}
      >
        <h2 className="font-display text-3xl font-medium text-ember-100">¡Restaurado!</h2>
        <p className="max-w-xs text-sm text-ember-200/85">
          Le devolviste el brillo a la pieza. Podés volver a ensuciarla y empezar de nuevo.
        </p>
        <motion.button
          type="button"
          onClick={handleRestart}
          className="mt-2 min-h-11 rounded-full bg-ember-700 px-6 py-3 text-sm font-medium text-ember-50 transition outline-none hover:bg-ember-650 focus-visible:ring-2 focus-visible:ring-ember-300 focus-visible:ring-offset-2 focus-visible:ring-offset-ember-900"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
        >
          Reiniciar
        </motion.button>
      </motion.div>
    </motion.div>
  )
}

import { motion } from 'framer-motion'
import { useGameStore } from '../../state/useGameStore'

export function RestoredScreen() {
  const restartObject = useGameStore((state) => state.restartObject)

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center bg-black/40 px-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <motion.div
        className="flex flex-col items-center gap-4 rounded-2xl border border-amber-400/30 bg-[#241b13]/95 px-10 py-8 text-center shadow-2xl shadow-amber-900/40"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.5, ease: 'easeOut' }}
      >
        <h2 className="text-2xl font-semibold text-amber-100">¡Restaurado!</h2>
        <p className="max-w-xs text-sm text-amber-200/70">
          Le devolviste el brillo a la pieza. Podés volver a ensuciarla y empezar de nuevo.
        </p>
        <motion.button
          type="button"
          onClick={restartObject}
          className="mt-2 rounded-full bg-amber-600 px-6 py-2.5 text-sm font-medium text-amber-50 transition hover:bg-amber-500"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
        >
          Reiniciar
        </motion.button>
      </motion.div>
    </motion.div>
  )
}

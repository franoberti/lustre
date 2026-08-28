import { motion } from 'framer-motion'
import { useGameStore } from '../../state/useGameStore'

export function ProgressHud() {
  const progress = useGameStore((state) => state.progress)
  const restartObject = useGameStore((state) => state.restartObject)

  return (
    <motion.div
      className="absolute inset-x-0 top-6 flex justify-center"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35 }}
    >
      <div className="flex w-64 flex-col items-center gap-2 rounded-full bg-black/30 px-5 py-3 backdrop-blur-sm">
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-amber-400"
            animate={{ width: `${progress * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>
        <div className="flex w-full items-center justify-between px-1">
          <span className="text-xs font-medium tracking-wide text-amber-100/80">
            {Math.round(progress * 100)}% restaurado
          </span>
          <button
            type="button"
            onClick={restartObject}
            className="text-xs text-amber-200/50 underline-offset-2 transition hover:text-amber-100 hover:underline"
          >
            reiniciar
          </button>
        </div>
      </div>
    </motion.div>
  )
}

import { motion } from 'framer-motion'
import { playClick } from '../../audio/audioEngine'
import { useGameStore } from '../../state/useGameStore'

export function ProgressHud() {
  const progress = useGameStore((state) => state.progress)
  const restartObject = useGameStore((state) => state.restartObject)

  const handleRestart = () => {
    playClick()
    restartObject()
  }

  return (
    <motion.div
      className="absolute inset-x-0 top-6 flex justify-center"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35 }}
    >
      {/* w-56 en mobile, no w-64: a 256px de ancho la cápsula centrada roza
          o pisa el botón de mute (top-4 right-4, 44px) en pantallas de
          ~360-375px, el ancho más común de Android/iPhone. */}
      <div className="flex w-56 flex-col items-center gap-2 rounded-full bg-ember-950/50 px-5 py-3 backdrop-blur-sm sm:w-64">
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-ember-400"
            animate={{ width: `${progress * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>
        <div className="flex w-full items-center justify-between px-1">
          <span className="text-xs font-medium tracking-wide text-ember-100/90">
            {Math.round(progress * 100)}% restaurado
          </span>
          <button
            type="button"
            onClick={handleRestart}
            className="-m-2 rounded p-2 text-xs text-ember-200/80 underline-offset-2 outline-none transition hover:text-ember-100 hover:underline focus-visible:ring-2 focus-visible:ring-ember-300"
          >
            reiniciar
          </button>
        </div>
      </div>
    </motion.div>
  )
}

import { AnimatePresence, MotionConfig } from 'framer-motion'
import { MuteToggle } from './components/ui/MuteToggle'
import { ProgressHud } from './components/ui/ProgressHud'
import { RestoredScreen } from './components/ui/RestoredScreen'
import { StartScreen } from './components/ui/StartScreen'
import { Experience } from './scenes/Experience'
import { useGameStore } from './state/useGameStore'

function App() {
  const screen = useGameStore((state) => state.screen)

  return (
    // reducedMotion="user" respeta prefers-reduced-motion del sistema:
    // framer-motion recorta transforms/posición pero conserva las
    // transiciones de opacidad, así el cambio de pantalla se sigue notando.
    <MotionConfig reducedMotion="user">
      <div className="relative h-screen w-screen overflow-hidden bg-ember-950">
        <Experience />
        <MuteToggle />

        <AnimatePresence>{screen === 'playing' && <ProgressHud key="hud" />}</AnimatePresence>

        <AnimatePresence mode="wait">
          {screen === 'start' && <StartScreen key="start" />}
          {screen === 'restored' && <RestoredScreen key="restored" />}
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}

export default App

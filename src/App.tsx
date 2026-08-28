import { AnimatePresence } from 'framer-motion'
import { ProgressHud } from './components/ui/ProgressHud'
import { RestoredScreen } from './components/ui/RestoredScreen'
import { StartScreen } from './components/ui/StartScreen'
import { Experience } from './scenes/Experience'
import { useGameStore } from './state/useGameStore'

function App() {
  const screen = useGameStore((state) => state.screen)

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-neutral-900">
      <Experience />

      <AnimatePresence>{screen === 'playing' && <ProgressHud key="hud" />}</AnimatePresence>

      <AnimatePresence mode="wait">
        {screen === 'start' && <StartScreen key="start" />}
        {screen === 'restored' && <RestoredScreen key="restored" />}
      </AnimatePresence>
    </div>
  )
}

export default App

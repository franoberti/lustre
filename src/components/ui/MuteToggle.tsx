import { playClick } from '../../audio/audioEngine'
import { useGameStore } from '../../state/useGameStore'

export function MuteToggle() {
  const muted = useGameStore((state) => state.muted)
  const toggleMuted = useGameStore((state) => state.toggleMuted)

  const handleClick = () => {
    playClick()
    toggleMuted()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={muted ? 'Activar sonido' : 'Silenciar'}
      aria-pressed={muted}
      className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-ember-950/50 text-ember-100 outline-none backdrop-blur-sm transition hover:bg-ember-950/70 focus-visible:ring-2 focus-visible:ring-ember-300"
    >
      {muted ? (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
          <path
            d="M4 9v6h4l5 5V4L8 9H4Z"
            fill="currentColor"
          />
          <path
            d="m16 9 4 6M20 9l-4 6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true">
          <path d="M4 9v6h4l5 5V4L8 9H4Z" fill="currentColor" />
          <path
            d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      )}
    </button>
  )
}

import { FullLogo, Spinner } from '../components/ui'

// Opening screen, shown while the app starts and checks if the learner is signed in.
export default function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-forest-900 text-white">
      <FullLogo className="w-80 max-w-[85vw]" />
      <div className="mt-6 text-gold-500">
        <Spinner />
      </div>
    </div>
  )
}

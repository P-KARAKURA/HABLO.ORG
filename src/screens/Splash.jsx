import { Logo, Spinner } from '../components/ui'

// Opening screen, shown while the app starts and checks if the learner is signed in.
export default function Splash() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-forest-900 text-white">
      <div className="grid size-24 place-items-center rounded-3xl bg-forest-700 shadow-lg">
        <span className="text-5xl font-black text-gold-500">H</span>
      </div>
      <Logo className="text-5xl" />
      <p className="text-forest-100">Learn. Progress. Succeed.</p>
      <div className="mt-6 text-gold-500">
        <Spinner />
      </div>
    </div>
  )
}

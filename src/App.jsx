import { useHashRoute } from './lib/useHashRoute'
import { useProgress } from './lib/progress'
import Home from './components/Home'
import LessonPage from './components/LessonPage'

export default function App() {
  const route = useHashRoute()
  const progress = useProgress()

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-forest-900 px-4 py-3 text-white">
        <a href="#/" className="text-2xl font-black tracking-wide">
          HAB<span className="text-gold-500">LO</span>
        </a>
        <span className="text-xs text-forest-100">Learn. Progress. Succeed.</span>
      </header>
      <main className="flex-1 p-4">
        {route.page === 'lesson' ? (
          <LessonPage lessonId={route.lessonId} stepNumber={route.step} progress={progress} />
        ) : (
          <Home progress={progress} />
        )}
      </main>
    </div>
  )
}

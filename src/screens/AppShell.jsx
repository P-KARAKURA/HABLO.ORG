import { Logo } from '../components/ui'
import { useAttendance } from '../lib/teacher'

const TABS = [
  { page: 'home', href: '#/', label: 'Home', icon: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z' },
  { page: 'courses', href: '#/courses', label: 'Courses', icon: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zm0 16V5m4 1h8' },
  { page: 'tests', href: '#/tests', label: 'Tests', icon: 'M9 4h6m-6 0a1 1 0 0 0-1 1v1h8V5a1 1 0 0 0-1-1M8 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2m-7 9 2 2 4-4' },
  { page: 'progress', href: '#/progress', label: 'Progress', icon: 'M4 20V10m6 10V4m6 16v-7m4 7H2' },
  { page: 'profile', href: '#/profile', label: 'Profile', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0' },
]

// Which tab is lit for each page.
const TAB_FOR = { home: 'home', courses: 'courses', course: 'courses', lesson: 'courses', certificate: 'courses', direct: 'courses', tests: 'tests', test: 'tests', progress: 'progress', profile: 'profile' }

const block = (e) => e.preventDefault()

export default function AppShell({ page, children }) {
  const active = TAB_FOR[page] ?? 'home'
  // Attendance for the teacher: about once a minute while the learner has HABLO open.
  useAttendance(true)
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-forest-50">
      <header className="print:hidden sticky top-[env(safe-area-inset-top)] z-10 flex items-center justify-between bg-forest-900 px-4 py-3 text-white">
        <a href="#/" aria-label="HABLOCLASS home"><Logo className="text-2xl" /></a>
        <span className="hidden text-xs text-forest-100 min-[400px]:inline">Speak, Connect and Grow.</span>
      </header>
      {/* No copy and paste in lessons and tests: learners type and speak their own answers. */}
      <main className="flex-1 p-4 pb-24 select-none" onCopy={block} onCut={block} onPaste={block} onContextMenu={block} onDragStart={block} onDrop={block}>
        {children}
      </main>
      <nav className="print:hidden fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-md border-t border-forest-100 bg-white pb-[env(safe-area-inset-bottom)]" aria-label="Main">
        {TABS.map((t) => (
          <a
            key={t.page}
            href={t.href}
            aria-current={active === t.page ? 'page' : undefined}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${active === t.page ? 'text-forest-700' : 'text-slate-500'}`}
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            {t.label}
            {active === t.page && <span className="h-1 w-6 rounded-full bg-gold-500" />}
          </a>
        ))}
      </nav>
    </div>
  )
}

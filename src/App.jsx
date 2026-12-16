import { useEffect, useState } from 'react'
import { AuthProvider, useAuth } from './lib/auth'
import { ProgressProvider } from './lib/progress'
import { AFTER_SIGN_IN, go, useHashRoute } from './lib/useHashRoute'
import { hasServer } from './lib/backend'
import { platform } from './lib/platform'
import { saveStudentProfile } from './lib/teacher'
import Splash from './screens/Splash'
import Welcome from './screens/Welcome'
import SignUp from './screens/SignUp'
import LogIn from './screens/LogIn'
import ForgotPassword from './screens/ForgotPassword'
import NewPassword from './screens/NewPassword'
import Onboarding from './screens/Onboarding'
import AppShell from './screens/AppShell'
import Home from './screens/Home'
import Courses from './screens/Courses'
import LockedCourses from './components/LockedCourses'
import CoursePage from './screens/CoursePage'
import UnitPage from './screens/UnitPage'
import ProgressScreen from './screens/Progress'
import Profile from './screens/Profile'
import Certificate from './screens/Certificate'
import Direct from './screens/Direct'
import TestPage, { TestsList } from './screens/Tests'
import TeacherLogIn, { TEACHER_RETURN } from './screens/teacher/TeacherLogIn'
import TeacherDashboard from './screens/teacher/TeacherDashboard'

const SIGNED_OUT_PAGES = { welcome: Welcome, signup: SignUp, login: LogIn, forgot: ForgotPassword }
const SPLASH_MS = 1200

function Router() {
  const { status, user, recovering } = useAuth()
  const { page, params } = useHashRoute()
  const [splashDone, setSplashDone] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setSplashDone(true), SPLASH_MS)
    return () => clearTimeout(t)
  }, [])

  // The teacher dashboard lives on the website only (any browser, phone or computer), not in the installed apps.
  const teacherPage = page === 'teacher' && platform === 'web' && hasServer

  // Signed-out learners only see the welcome and sign-in pages; signed-in learners never see them.
  const signedOutPage = page in SIGNED_OUT_PAGES
  useEffect(() => {
    if (teacherPage) return
    if (status === 'signedOut' && !signedOutPage) go('/welcome')
    if (status === 'signedIn' && signedOutPage) go('/')
    // Coming back from Google or an email link leaves tokens in the address; tidy it.
    if (status === 'signedIn' && window.location.hash.includes('access_token')) go('/')
    // A learner who chose job practice on the opening screen goes straight to it after signing in.
    const after = sessionStorage.getItem(AFTER_SIGN_IN)
    if (status === 'signedIn' && after) {
      sessionStorage.removeItem(AFTER_SIGN_IN)
      go(after)
    }
    // A teacher who logged in with Google on the dashboard goes back to it.
    if (status === 'signedIn' && sessionStorage.getItem(TEACHER_RETURN)) {
      sessionStorage.removeItem(TEACHER_RETURN)
      go('/teacher')
    }
  }, [status, signedOutPage, teacherPage])

  // Keep the learner's name and email on the server so teachers know who is who.
  useEffect(() => {
    if (status === 'signedIn' && !teacherPage) saveStudentProfile(user)
  }, [status, user, teacherPage])

  if (status === 'loading' || !splashDone) return <Splash />

  if (teacherPage) return status === 'signedIn' ? <TeacherDashboard params={params} /> : <TeacherLogIn />

  if (status === 'signedOut') {
    const Page = SIGNED_OUT_PAGES[page] ?? Welcome
    return <div className="mx-auto max-w-md">{<Page />}</div>
  }

  if (recovering) return <div className="mx-auto max-w-md"><NewPassword /></div>
  if (!user.onboarded) return <div className="mx-auto max-w-md"><Onboarding /></div>

  let content
  switch (page) {
    case 'courses':
      content = (
        <>
          <Courses />
          <LockedCourses />
        </>
      )
      break
    case 'course':
      content = <CoursePage courseId={params[0]} />
      break
    case 'lesson':
      content = <UnitPage unitId={params[0]} stepNumber={Math.max(1, Number(params[1]) || 1)} />
      break
    case 'progress':
      content = <ProgressScreen />
      break
    case 'profile':
      content = <Profile />
      break
    case 'direct':
      content = <Direct kind={params[0]} />
      break
    case 'tests':
      content = <TestsList />
      break
    case 'test':
      content = <TestPage key={params[0]} testId={params[0]} />
      break
    case 'certificate':
      content = <Certificate courseId={params[0]} />
      break
    default:
      content = <Home />
  }
  return <AppShell page={page}>{content}</AppShell>
}

export default function App() {
  return (
    <AuthProvider>
      <ProgressProvider>
        <Router />
      </ProgressProvider>
    </AuthProvider>
  )
}

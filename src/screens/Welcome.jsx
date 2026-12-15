import { useState } from 'react'
import { Alert, FullLogo } from '../components/ui'
import GoogleButton from './GoogleButton'
import { AFTER_SIGN_IN } from '../lib/useHashRoute'

// Job practice from the opening screen: sign up first, then go straight to it.
const startDirect = (kind) => sessionStorage.setItem(AFTER_SIGN_IN, `/direct/${kind}`)

export default function Welcome() {
  const [error, setError] = useState(null)
  return (
    <div className="flex min-h-dvh flex-col bg-forest-900 text-white">
      <div className="flex flex-1 flex-col justify-center px-6 pt-12">
        <FullLogo className="mx-auto w-72 max-w-full" />
        <h1 className="mt-10 text-3xl leading-tight font-bold">Speak English with confidence.</h1>
        <ul className="mt-6 space-y-3 text-forest-100">
          <li className="flex gap-3"><span className="text-gold-500">●</span> Learn grammar through Aesop's fables</li>
          <li className="flex gap-3"><span className="text-gold-500">●</span> Practise and take a quiz after every story</li>
          <li className="flex gap-3"><span className="text-gold-500">●</span> Record a 45-second speaking test</li>
          <li className="flex gap-3"><span className="text-gold-500">●</span> Watch your progress grow</li>
        </ul>
        <div className="mt-8 space-y-3 rounded-2xl bg-white/10 p-4">
          <p className="font-semibold text-gold-500">Looking for a job? Start here, no course needed:</p>
          <a href="#/signup" onClick={() => startDirect('interview')} className="flex min-h-12 items-center gap-3 rounded-xl bg-white px-4 font-semibold text-forest-900 active:bg-forest-50">
            <span aria-hidden="true">💼</span> Job interview practice
          </a>
          <a href="#/signup" onClick={() => startDirect('exam')} className="flex min-h-12 items-center gap-3 rounded-xl bg-white px-4 font-semibold text-forest-900 active:bg-forest-50">
            <span aria-hidden="true">📝</span> Job English exam
          </a>
        </div>
      </div>
      <div className="space-y-3 rounded-t-3xl bg-forest-50 px-6 pt-6 pb-8 text-slate-900">
        {error && <Alert>{error}</Alert>}
        <GoogleButton onError={setError} />
        <a href="#/signup" className="flex min-h-12 w-full items-center justify-center rounded-xl bg-gold-500 px-5 font-semibold text-forest-900 active:bg-gold-700">
          Create an account
        </a>
        <a href="#/login" className="flex min-h-12 w-full items-center justify-center rounded-xl px-5 font-semibold text-forest-700">
          I already have an account
        </a>
      </div>
    </div>
  )
}

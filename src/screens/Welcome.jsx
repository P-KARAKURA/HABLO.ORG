import { useState } from 'react'
import { Alert, Logo } from '../components/ui'
import GoogleButton from './GoogleButton'

export default function Welcome() {
  const [error, setError] = useState(null)
  return (
    <div className="flex min-h-dvh flex-col bg-forest-900 text-white">
      <div className="flex flex-1 flex-col justify-center px-6 pt-12">
        <Logo className="text-5xl" />
        <p className="mt-2 text-lg text-gold-500">Learn. Progress. Succeed.</p>
        <h1 className="mt-10 text-3xl leading-tight font-bold">Speak English with confidence.</h1>
        <ul className="mt-6 space-y-3 text-forest-100">
          <li className="flex gap-3"><span className="text-gold-500">●</span> Learn grammar through short HABLO fables</li>
          <li className="flex gap-3"><span className="text-gold-500">●</span> Practise and take a quiz after every story</li>
          <li className="flex gap-3"><span className="text-gold-500">●</span> Record a 45-second speaking test</li>
          <li className="flex gap-3"><span className="text-gold-500">●</span> Watch your progress grow</li>
        </ul>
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

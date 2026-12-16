import { FullLogo } from '../components/ui'

export default function AuthLayout({ title, subtitle, children, back = '#/welcome' }) {
  return (
    <div className="flex min-h-dvh flex-col bg-forest-50">
      <div className="bg-forest-900 px-5 pt-5 pb-8 text-white">
        {back && <a href={back} className="text-sm text-forest-100" aria-label="Back">← Back</a>}
        <div className="mt-2 flex justify-center">
          <FullLogo className="w-56 max-w-[70vw]" />
        </div>
        <h1 className="mt-6 text-2xl font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-forest-100">{subtitle}</p>}
      </div>
      <div className="-mt-4 flex-1 rounded-t-3xl bg-forest-50 px-5 pt-6 pb-10">{children}</div>
    </div>
  )
}

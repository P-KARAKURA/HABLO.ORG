// Shared building blocks. Keep buttons big: learners use small phone screens.
export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-forest-700 text-white active:bg-forest-900 disabled:bg-slate-300',
    gold: 'bg-gold-500 text-forest-900 active:bg-gold-700 disabled:bg-slate-300',
    ghost: 'bg-white text-forest-700 border border-forest-100 active:bg-forest-50',
  }
  return (
    <button
      className={`min-h-12 rounded-xl px-5 font-semibold disabled:cursor-not-allowed ${styles[variant]} ${className}`}
      {...props}
    />
  )
}

export function Card({ className = '', ...props }) {
  return <div className={`rounded-2xl bg-white p-4 shadow-sm ${className}`} {...props} />
}

export function ProgressBar({ value }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-forest-100" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-gold-500 transition-all" style={{ width: `${value}%` }} />
    </div>
  )
}

export function StepTitle({ children, hint }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-bold text-forest-900">{children}</h2>
      {hint && <p className="mt-1 text-sm text-slate-600">{hint}</p>}
    </div>
  )
}

export function ScoreBanner({ correct, total, pass }) {
  const pct = total ? Math.round((correct / total) * 100) : 0
  return (
    <div className={`rounded-xl p-4 ${pass ? 'bg-forest-100 text-forest-900' : 'bg-gold-100 text-gold-700'}`}>
      <p className="text-lg font-bold">
        {correct} / {total} ({pct}%)
      </p>
      <p className="text-sm">{pass ? 'Well done! You passed.' : 'You need 75% to continue. Look at the answers and try again.'}</p>
    </div>
  )
}

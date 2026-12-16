// "% toward the advanced level", shown next to a learner's name.
export default function AdvancedPercent({ value, className = '' }) {
  return (
    <span
      className={`inline-flex items-center rounded-full bg-gold-100 px-2.5 py-0.5 align-middle text-xs font-bold whitespace-nowrap text-gold-700 ${className}`}
      title="Lessons and tests finished, out of all lessons up to the advanced level"
    >
      {value}% toward the advanced level
    </span>
  )
}

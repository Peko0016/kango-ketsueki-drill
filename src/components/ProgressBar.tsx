export function ThreeStateBar({
  mastered,
  review,
  total,
  label,
}: {
  mastered: number
  review: number
  total: number
  label?: string
}) {
  const safeTotal = Math.max(1, total)
  const okPct = (mastered / safeTotal) * 100
  const warnPct = (review / safeTotal) * 100
  return (
    <div
      className="nd-bar"
      role="img"
      aria-label={label ?? `${total}問中 正解済み ${mastered}問・要復習 ${review}問`}
    >
      {mastered > 0 && <span className="nd-bar__ok" style={{ width: `${okPct}%` }} />}
      {review > 0 && <span className="nd-bar__warn" style={{ width: `${warnPct}%` }} />}
    </div>
  )
}

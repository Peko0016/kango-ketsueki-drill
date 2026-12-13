import type { CSSProperties } from 'react'

export function AnswerSparks({ active }: { active: boolean }) {
  if (!active) return null
  return (
    <span className="nd-sparks" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <i
          key={i}
          style={{ '--spark-angle': `${i * 45}deg`, '--spark-index': i } as CSSProperties}
        />
      ))}
    </span>
  )
}

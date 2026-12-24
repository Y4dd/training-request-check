import { useId, type CSSProperties, type ReactNode } from 'react'
import { VERDICTS } from '../data/verdicts'
import { explainVerdict, unsureCaution } from '../logic/explain'
import { FLAG_AT } from '../logic/score'
import type { Area, Result } from '../types'
import AreaBar, { UnansweredArea } from './AreaBar'
import VerdictIcon from './VerdictIcon'
import './VerdictSign.css'

interface VerdictSignProps {
  result: Result
  /** Makes each area's name a button that shows the answers behind its bar. */
  onArea?: (area: Area) => void
  /** The place for the next action. */
  children?: ReactNode
}

/** The result as a direction sign. */
export default function VerdictSign({ result, onArea, children }: VerdictSignProps) {
  const id = useId()
  const caution = unsureCaution(result)
  return (
    <section className="verdict-sign sign" aria-labelledby={id}>
      <div className="verdict-sign-head">
        <VerdictIcon verdict={result.verdict} size={72} />
        <h2 id={id}>{VERDICTS[result.verdict]}</h2>
        <p>{explainVerdict(result)}</p>
        {caution && <p className="verdict-sign-caution">{caution}</p>}
      </div>
      {/* list-style: none makes Safari drop the list, so the role says it again. */}
      {result.scores.length > 0 && (
        <>
          <p className="verdict-sign-scale">Scores are out of 100. Higher means a likelier cause, and {FLAG_AT} or more is flagged.</p>
          <ol role="list" style={{ '--flag-at': `${FLAG_AT}%` } as CSSProperties}>
            {result.scores.map((score, i) => (
              <AreaBar key={score.area} score={score} rank={i + 1} onSelect={onArea && (() => onArea(score.area))} />
            ))}
          </ol>
        </>
      )}
      {result.unansweredAreas.length > 0 && (
        <ul role="list">
          {result.unansweredAreas.map((area) => (
            <UnansweredArea key={area} area={area} />
          ))}
        </ul>
      )}
      {children && <div className="verdict-sign-next">{children}</div>}
    </section>
  )
}

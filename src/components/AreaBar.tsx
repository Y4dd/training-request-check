import type { ReactNode } from 'react'
import { AREAS } from '../data/questions'
import type { Area, AreaScore } from '../types'
import AreaIcon from './AreaIcon'
import './AreaBar.css'

interface RowProps {
  area: Area
  look: 'flagged' | 'quiet' | 'blank'
  rank?: number
  state: string
  bar?: number
  score: ReactNode
  onSelect?: () => void
}

function Row({ area, look, rank, state, bar, score, onSelect }: RowProps) {
  const name = AREAS.find((a) => a.id === area)?.name ?? area
  return (
    <li className={`area-bar area-bar-${look}`}>
      <span className="area-bar-rank">{rank}</span>
      <span className="area-bar-tile">
        <AreaIcon area={area} size={32} />
      </span>
      <span className="area-bar-text">
        <span className="area-bar-name">
          {onSelect ? (
            <button type="button" className="btn-link" onClick={onSelect}>
              {name}
              <span className="vh">: see the answers</span>
            </button>
          ) : (
            name
          )}
        </span>
        <span className="area-bar-state">{state}</span>
      </span>
      <span className="area-bar-track">{bar !== undefined && <span className="area-bar-fill" style={{ width: `${bar}%` }} />}</span>
      <span className="area-bar-score">{score}</span>
    </li>
  )
}

/** One row of the ranked list. Use it in an <ol> inside a .sign. */
export default function AreaBar({ score, rank, onSelect }: { score: AreaScore; rank: number; onSelect?: () => void }) {
  return (
    <Row
      area={score.area}
      look={score.flagged ? 'flagged' : 'quiet'}
      rank={rank}
      state={score.flagged ? 'Flagged' : 'Not flagged'}
      bar={score.score}
      onSelect={onSelect}
      score={
        <>
          <b>{score.score}</b>
          <span className="vh"> out of 100</span>
        </>
      }
    />
  )
}

/** The same row for an area with no answers, which has no score and no rank. */
export function UnansweredArea({ area }: { area: Area }) {
  return <Row area={area} look="blank" state="Not answered" score="No score" />
}

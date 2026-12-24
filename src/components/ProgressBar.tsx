import { useId } from 'react'
import './ProgressBar.css'

/** How many questions are answered, in words and as a bar. */
export default function ProgressBar({ answered, total }: { answered: number; total: number }) {
  const id = useId()
  return (
    <div className="progress-bar">
      <label htmlFor={id}>
        {answered} of {total} answered
      </label>
      <progress id={id} value={answered} max={total} />
    </div>
  )
}

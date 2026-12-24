import { useId, useRef, type MouseEvent } from 'react'
import type { AnswerValue, Question } from '../types'
import './AnswerChoice.css'

const CHOICES: { value: AnswerValue; name: string }[] = [
  { value: 'yes', name: 'Yes' },
  { value: 'no', name: 'No' },
  { value: 'unsure', name: 'Unsure' },
]

interface AnswerChoiceProps {
  question: Question
  value: AnswerValue | undefined
  onChange: (value: AnswerValue) => void
  onClear: () => void
  /** Say what goes when more than the answer does, such as "Clear answer and note". */
  clearLabel?: string
  /** Shows "Add a note" once there is an answer. Leave it out when the note is already open. */
  onAddNote?: (e: MouseEvent<HTMLButtonElement>) => void
}

/** One question with its three answers. */
export default function AnswerChoice({ question, value, onChange, onClear, clearLabel = 'Clear answer', onAddNote }: AnswerChoiceProps) {
  const id = useId()
  const options = useRef<HTMLDivElement>(null)
  return (
    <fieldset className="answer-choice" aria-describedby={question.help && id}>
      <legend>{question.text}</legend>
      {question.help && (
        <p className="answer-choice-help" id={id}>
          {question.help}
        </p>
      )}
      <div className="answer-choice-row">
        <div className="answer-choice-options" ref={options}>
          {CHOICES.map((choice) => (
            <label key={choice.value}>
              <input type="radio" name={`${id}-answer`} value={choice.value} checked={value === choice.value} onChange={() => onChange(choice.value)} />
              {choice.name}
            </label>
          ))}
        </div>
        {/* The space for both is always kept, so choosing an answer never moves the next question. */}
        <div className="answer-choice-more">
          <button
            type="button"
            className="btn-link"
            hidden={!value}
            onClick={() => {
              // The button is about to go, so focus moves to the answer that was chosen.
              options.current?.querySelector<HTMLInputElement>(':checked')?.focus()
              onClear()
            }}
          >
            {clearLabel}
          </button>
          <button type="button" className="btn-link" hidden={!value || !onAddNote} onClick={onAddNote}>
            Add a note
          </button>
        </div>
      </div>
    </fieldset>
  )
}

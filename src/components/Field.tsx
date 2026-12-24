import { useId, type ComponentProps } from 'react'
import './Field.css'

type Native = Omit<ComponentProps<'input'> & ComponentProps<'textarea'>, 'id' | 'ref' | 'value' | 'onChange' | 'required'>

interface FieldProps extends Native {
  label: string
  value: string
  onChange: (value: string) => void
  hint?: string
  /** What is wrong and how to put it right. */
  error?: string
  /** Says "(optional)" beside the label. A field without it is required. */
  optional?: boolean
  /** A text area that grows with its text. */
  multiline?: boolean
}

/** A labelled text box. Anything else you pass, such as `inputMode` or `onBlur`, goes to the control. */
export default function Field({ label, value, onChange, hint, error, optional, multiline, ...native }: FieldProps) {
  const id = useId()
  const control = {
    ...native,
    id,
    value,
    required: !optional,
    'aria-invalid': Boolean(error),
    'aria-describedby': [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  }
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span className="field-optional"> (optional)</span>}
      </label>
      {hint && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
      {multiline ? <textarea {...control} /> : <input {...control} />}
    </div>
  )
}

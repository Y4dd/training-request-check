import { useEffect, useState, type ComponentProps, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import Field from '../components/Field'
import Notice from '../components/Notice'
import { QUESTION_SET_VERSION } from '../data/questions'
import { go, href } from '../routes'
import { readDraft, removeDraft, writeDraft } from '../store/drafts'
import { whereToOpen } from '../store/open'
import { saveCheck, useChecks } from '../store/persistence'
import type { Check, TrainingRequest } from '../types'
import './RequestForm.css'

type Name = Exclude<keyof TrainingRequest, 'id' | 'createdAt' | 'updatedAt'>
type Values = Record<Name, string>

const BLANK: Values = {
  title: '',
  requester: '',
  requesterRole: '',
  affectedRole: '',
  headcount: '',
  desired: '',
  current: '',
  evidence: '',
  cost: '',
  tried: '',
}
const NAMES = Object.keys(BLANK) as Name[]

/** What to say when a required field is blank. The fields not named here are optional. */
const MISSING: Partial<Values> = {
  title: 'Give the request a short name.',
  affectedRole: 'Say who does the task.',
  desired: 'Say what people should be doing.',
  current: 'Say what is happening now.',
}

function errorIn(name: Name, value: string): string | undefined {
  const text = value.trim()
  if (!text) return MISSING[name]
  if (name === 'headcount' && !(/^\d+$/.test(text) && Number.isSafeInteger(Number(text)) && Number(text) > 0))
    return 'Write a whole number in digits only, such as 12 or 1200, or leave this empty.'
}

/** With no check, this is the form for a new request. */
export default function RequestForm({ check }: { check?: Check }) {
  const { problem } = useChecks()
  const draftId = check?.request.id ?? 'new'
  const saved = { ...BLANK }
  if (check) for (const name of NAMES) saved[name] = String(check.request[name] ?? '')

  // Only what was changed here, so a field left alone follows an edit made in another tab instead of undoing it.
  const [edits, setEdits] = useState<Partial<Values>>(() => readDraft(draftId) ?? {})
  const values: Values = { ...saved, ...edits }
  const differs = (v: Values) => NAMES.some((name) => v[name] !== saved[name])
  const unsaved = differs(values)
  const [restored, setRestored] = useState(unsaved)
  // The draft lives as long as the tab, so closing it would lose what was typed.
  useEffect(() => {
    if (!unsaved || problem === 'newer') return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [unsaved, problem])
  // Fields are checked when the form is sent. From then on, an error goes as soon as it is put right.
  const [checked, setChecked] = useState<Name[]>([])

  function change(name: Name, value: string) {
    const next = { ...edits, [name]: value }
    setEdits(next)
    if (differs({ ...saved, ...next })) writeDraft(draftId, next)
    else removeDraft(draftId)
    if (!errorIn(name, value)) setChecked(checked.filter((n) => n !== name))
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const wrong = NAMES.filter((name) => errorIn(name, values[name]))
    if (wrong.length) {
      flushSync(() => setChecked(wrong))
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      return
    }
    const now = new Date().toISOString()
    const optional = (name: Name) => values[name].trim() || undefined
    const id = check?.request.id ?? crypto.randomUUID()
    const next: Check = {
      questionSetVersion: check?.questionSetVersion ?? QUESTION_SET_VERSION,
      answers: check?.answers ?? [],
      request: {
        id,
        title: values.title.trim(),
        requester: optional('requester'),
        requesterRole: optional('requesterRole'),
        affectedRole: values.affectedRole.trim(),
        headcount: values.headcount.trim() ? Number(values.headcount) : undefined,
        desired: values.desired.trim(),
        current: values.current.trim(),
        evidence: optional('evidence'),
        cost: optional('cost'),
        tried: optional('tried'),
        createdAt: check?.request.createdAt ?? now,
        updatedAt: now,
      },
    }
    saveCheck(next)
    removeDraft(draftId)
    // Back from the questions then opens this request, and not a second, empty form.
    if (!check) history.replaceState(null, '', href({ screen: 'request', id }))
    go(whereToOpen(next))
  }

  const field = (name: Name, label: string, more?: Partial<ComponentProps<typeof Field>>) => (
    <Field
      label={label}
      value={values[name]}
      onChange={(value) => change(name, value)}
      optional={!MISSING[name]}
      error={checked.includes(name) ? errorIn(name, values[name]) : undefined}
      autoComplete="off"
      dir="auto"
      {...more}
    />
  )

  return (
    <div className="page page-text request-form">
      <h1 tabIndex={-1}>{check ? 'Edit the request' : 'New request'}</h1>
      {restored && (
        <Notice tone="info">
          <p>{check ? 'Your unsaved changes to this request are still here.' : 'The request you started earlier is still here.'}</p>
          <button
            type="button"
            className="btn"
            onClick={(e) => {
              const heading = e.currentTarget.closest('.request-form')?.querySelector('h1')
              removeDraft(draftId)
              setEdits({})
              setChecked([])
              setRestored(false)
              heading?.focus()
            }}
          >
            {check ? 'Discard the changes' : 'Start with an empty form'}
          </button>
        </Notice>
      )}
      <form noValidate onSubmit={submit}>
        <fieldset>
          <legend>The request</legend>
          {field('title', 'Title', { hint: 'A short name, so you can find it in your list.' })}
          <div className="request-form-pair">
            {field('requester', 'Who is asking?')}
            {field('requesterRole', 'Their role')}
          </div>
        </fieldset>
        <fieldset>
          <legend>Who does the task</legend>
          <div className="request-form-pair request-form-people">
            {field('affectedRole', 'Role affected', { hint: 'The people who would be trained.' })}
            {field('headcount', 'Number of people', { hint: 'A rough number is fine, in digits.', inputMode: 'numeric' })}
          </div>
        </fieldset>
        <fieldset>
          <legend>The gap</legend>
          <div className="request-form-pair">
            {field('desired', 'What should people be doing?', {
              multiline: true,
              hint: 'Something you could watch them do, in the manager’s own words.',
            })}
            {field('current', 'What is happening now?', {
              multiline: true,
              hint: 'What they do instead, and when. Leave the reasons for the questions.',
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>What is known so far</legend>
          {field('evidence', 'How do you know?', { multiline: true, hint: 'A number, a report or something a person saw.' })}
          {field('cost', 'What does the gap cost?', { multiline: true, hint: 'Money, time, complaints or risk. A guess is fine if you say so.' })}
          {field('tried', 'What has been tried?', { multiline: true, hint: 'Earlier training counts too.' })}
        </fieldset>
        {problem === 'newer' && (
          <p className="request-form-stopped">Reload the page before you continue. What you typed here is kept.</p>
        )}
        <button className="btn btn-go" disabled={problem === 'newer'}>
          {check ? 'Save the changes' : 'Continue to the questions'}
        </button>
      </form>
    </div>
  )
}

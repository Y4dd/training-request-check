import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import AnswerChoice from '../components/AnswerChoice'
import AreaIcon from '../components/AreaIcon'
import Field from '../components/Field'
import ProgressBar from '../components/ProgressBar'
import { AREAS, QUESTIONS } from '../data/questions'
import { href } from '../routes'
import { saveCheck, useChecks } from '../store/persistence'
import type { Answer, AnswerValue, Area, Check } from '../types'
import './Questions.css'

const NOTE: Record<AnswerValue, string> = {
  yes: 'What makes you say that?',
  no: 'What makes you say that?',
  unsure: 'What do you need to find out, and from whom?',
}

/** What the person typed, cut to two lines with a button for the rest when it is longer. */
function Short({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const [cut, setCut] = useState(false)
  const box = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const p = box.current!
    const watch = new ResizeObserver(() => setCut(p.scrollHeight > p.clientHeight + 1))
    watch.observe(p)
    return () => watch.disconnect()
  }, [text])
  return (
    <>
      <p className={`typed ${open ? '' : 'questions-short'}`} dir="auto" ref={box}>
        {text}
      </p>
      {(cut || open) && (
        <button type="button" className="btn-link" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Show less' : 'Show all'}
        </button>
      )}
    </>
  )
}

const inArea = (area: Area) => QUESTIONS.filter((q) => q.area === area)

export default function Questions({ check, area }: { check: Check; area: Area }) {
  // Nothing can be saved then, so typing is stopped too: a note would vanish letter by letter.
  const stopped = useChecks().problem === 'newer'
  // Notes opened by hand. One that has text, or belongs to an Unsure answer, is open anyway.
  const [opened, setOpened] = useState<string[]>([])
  // On a phone the area list waits behind a button, so the first question is on the screen.
  const [listOpen, setListOpen] = useState(false)
  const { id, affectedRole, desired } = check.request
  const answers = new Map(check.answers.map((a) => [a.questionId, a]))
  const answered = (questions: typeof QUESTIONS) => questions.filter((q) => answers.has(q.id)).length

  const at = AREAS.findIndex((a) => a.id === area)
  const here = AREAS[at]!
  const back = AREAS[at - 1]
  const next = AREAS[at + 1]
  const done = answered(QUESTIONS) === QUESTIONS.length

  /** Saves at once. No answer removes the one that was there, with its note. */
  function save(questionId: string, answer?: Omit<Answer, 'questionId'>) {
    const changed = new Map(answers)
    if (answer) changed.set(questionId, { questionId, value: answer.value, ...(answer.note?.trim() && { note: answer.note }) })
    else changed.delete(questionId)
    saveCheck({ ...check, answers: [...changed.values()], request: { ...check.request, updatedAt: new Date().toISOString() } })
  }

  return (
    <div className="page questions">
      <div className="questions-side">
        <ProgressBar answered={answered(QUESTIONS)} total={QUESTIONS.length} />
        <button type="button" className="btn questions-toggle" aria-expanded={listOpen} aria-controls="questions-areas" onClick={() => setListOpen(!listOpen)}>
          All areas
        </button>
        <nav aria-label="Areas" id="questions-areas" className={listOpen ? '' : 'questions-closed'}>
          <ol role="list">
            {AREAS.map((a) => (
              <li key={a.id}>
                <a href={href({ screen: 'questions', id, area: a.id })} aria-current={a.id === area ? 'page' : undefined}>
                  <AreaIcon area={a.id} size={24} />
                  <span className="questions-name">{a.name}</span>
                  <span className="questions-count">
                    {answered(inArea(a.id))} of {inArea(a.id).length}
                    <span className="vh"> answered</span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <div className="questions-main">
        <h1 tabIndex={-1}>
          <span className="questions-here">
            <AreaIcon area={here.id} size={28} />
          </span>
          {here.name}
        </h1>
        <p className="questions-about">{here.about}</p>
        <dl className="questions-who">
          <div>
            <dt>“They”</dt>
            <dd>
              <Short text={affectedRole} />
            </dd>
          </div>
          <div>
            <dt>“It”</dt>
            <dd>
              <Short text={desired} />
            </dd>
          </div>
        </dl>
        {stopped && <p className="questions-stopped">Reload the page to go on answering. The answers you gave earlier are safe.</p>}
        <fieldset role="presentation" disabled={stopped}>
          <ol className="questions-list" role="list">
            {inArea(area).map((question) => {
              const answer = answers.get(question.id)
              const noteOpen = answer && (answer.value === 'unsure' || answer.note !== undefined || opened.includes(question.id))
              const open = () => setOpened((ids) => (ids.includes(question.id) ? ids : [...ids, question.id]))
              return (
                <li key={question.id}>
                  <AnswerChoice
                    question={question}
                    value={answer?.value}
                    onChange={(value) => save(question.id, { value, note: answer?.note })}
                    onClear={() => {
                      save(question.id)
                      setOpened(opened.filter((o) => o !== question.id))
                    }}
                    clearLabel={answer?.note ? 'Clear answer and note' : undefined}
                    onAddNote={
                      noteOpen
                        ? undefined
                        : (e) => {
                            const item = e.currentTarget.closest('li')
                            flushSync(open)
                            item?.querySelector('textarea')?.focus()
                          }
                    }
                  />
                  {noteOpen && (
                    <Field
                      label={NOTE[answer.value]}
                      // The same label repeats down the page, so read aloud it says which question it is for.
                      aria-label={`${NOTE[answer.value]} ${question.text}`}
                      optional
                      multiline
                      dir="auto"
                      rows={2}
                      value={answer.note ?? ''}
                      onChange={(note) => {
                        // Stays open when the text is deleted to write another.
                        open()
                        save(question.id, { value: answer.value, note })
                      }}
                    />
                  )}
                </li>
              )
            })}
          </ol>
        </fieldset>
        <div className="questions-foot">
          <a className="btn" href={href(back ? { screen: 'questions', id, area: back.id } : { screen: 'request', id })}>
            Back: {back ? back.name : 'the request'}
          </a>
          {next && (
            <a className={done ? 'btn' : 'btn btn-go'} href={href({ screen: 'questions', id, area: next.id })}>
              Next: {next.name}
            </a>
          )}
          {/* With nothing left to answer, the result is the next step from every area. */}
          {(done || !next) && (
            <a className="btn btn-go" href={href({ screen: 'result', id })}>
              See the result
            </a>
          )}
        </div>
      </div>
    </div>
  )
}

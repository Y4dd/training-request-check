import { useState } from 'react'
import AreaIcon from '../components/AreaIcon'
import Notice from '../components/Notice'
import VerdictSign from '../components/VerdictSign'
import { AREAS, DONE_BEFORE_ID, QUESTION_SET_VERSION, QUESTIONS } from '../data/questions'
import { isSample } from '../data/samples'
import { VERDICTS } from '../data/verdicts'
import { UNSURE_COUNT } from '../logic/score'
import { onlyUnsure, suggestFor, topAreas } from '../logic/suggest'
import { evaluate } from '../logic/verdict'
import { href } from '../routes'
import type { Answer, Area, AreaScore, Check, Question, Result as CheckResult } from '../types'
import './Result.css'

const ANSWER = { yes: 'Yes', no: 'No', unsure: 'Unsure' } as const

const areaName = (area: Area) => AREAS.find((a) => a.id === area)?.name ?? area
const pick = (ids: string[]) => QUESTIONS.filter((q) => ids.includes(q.id))

export default function Result({ check }: { check: Check }) {
  const { id, title, affectedRole, headcount } = check.request
  const result = evaluate(check.answers)
  const answers = new Map(check.answers.map((a) => [a.questionId, a]))
  const areas = topAreas(result)
  const blank = pick(result.unanswered)
  const incomplete = result.verdict === 'incomplete' && blank[0]
  const page = (area: Area) => href({ screen: 'questions', id, area })

  const notAnswered = blank.length > 0 && (
    <section className="result-blank">
      <h2>Not answered</h2>
      <Links questions={blank} page={page} />
    </section>
  )

  return (
    <div className="page result">
      <header>
        <h1 tabIndex={-1}>{title}</h1>
        <p className="muted">
          {isSample(id) && 'Sample request. '}
          {affectedRole}
          {headcount !== undefined && `, ${headcount} ${headcount === 1 ? 'person' : 'people'}`}
        </p>
      </header>

      <VerdictSign result={result} onArea={showAnswers}>
        {incomplete ? (
          <>
            <a className="btn btn-go" href={page(incomplete.area)}>
              Answer the rest
            </a>
            <a href={href({ screen: 'summary', id })}>See the summary so far</a>
          </>
        ) : (
          <>
            <a className="btn btn-go" href={href({ screen: 'summary', id })}>
              See the summary
            </a>
            <a href={page(AREAS[0]!.id)}>Change the answers</a>
          </>
        )}
      </VerdictSign>

      {check.questionSetVersion !== QUESTION_SET_VERSION && (
        <Notice tone="info">
          This request was answered with version {check.questionSetVersion} of the question set. The result uses version{' '}
          {QUESTION_SET_VERSION}: new questions count as not answered, and answers to removed questions are left out.
        </Notice>
      )}

      <div className="result-body">
        {incomplete && notAnswered}

        {areas.length > 0 ? (
          <section className="result-try">
            <h2>{incomplete ? 'What to try, so far' : 'What to try'}</h2>
            {incomplete && <p>This may change as you answer the rest. The summary leaves it out until there is a verdict.</p>}
            <ol role="list">
              {areas.map(({ area }) => (
                <li key={area}>
                  <span className="result-tile">
                    <AreaIcon area={area} />
                  </span>
                  <div>
                    <h3>{areaName(area)}</h3>
                    <ul>
                      {onlyUnsure(area, result.flagged) && <li>First find out: this score comes from Unsure answers alone.</li>}
                      {suggestFor(area, result.flagged).map((text) => (
                        <li key={text}>{text}</li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ) : (
          !incomplete && (
            <section className="result-try">
              <h2>What to try</h2>
              <p>No area is flagged, so there is no fix to suggest. Read the request again, and check that the gap is real and is described as something people do.</p>
              <a className="btn" href={href({ screen: 'request', id })}>
                Edit the request
              </a>
            </section>
          )
        )}

        {(result.findOut.length > 0 || (!incomplete && notAnswered)) && (
          <div className="result-side">
            {result.findOut.length > 0 && (
              <section>
                <h2>Find out</h2>
                <p>You answered Unsure. Ask someone who does the job, then change the answer.</p>
                <Links questions={pick(result.findOut)} page={page} answers={answers} />
              </section>
            )}
            {!incomplete && notAnswered}
          </div>
        )}

        {result.scores.length > 0 && (
          <section className="result-why">
            <h2>Why this result</h2>
            <p>
              Every score comes from the answers below. If you disagree with a result, change the answer behind it.{' '}
              <a href={href({ screen: 'how' })}>How it works</a> explains the scoring.
            </p>
            {result.scores.map((score) => (
              <Why key={id + score.area} score={score} result={result} answers={answers} page={page(score.area)} />
            ))}
          </section>
        )}
      </div>
    </div>
  )
}

/** Opens the answers behind a bar and goes to them. The address after # is the route, so the jump is done by hand. */
function showAnswers(area: Area) {
  const details = document.getElementById(`result-${area}`) as HTMLDetailsElement | null
  if (!details) return
  details.open = true
  details.scrollIntoView()
  // The ring shows where the jump landed, after a click as well as a key.
  details.querySelector('summary')?.focus({ preventScroll: true, focusVisible: true })
}

function Links({ questions, page, answers }: { questions: Question[]; page: (area: Area) => string; answers?: Map<string, Answer> }) {
  return AREAS.filter(({ id }) => questions.some((q) => q.area === id)).map(({ id: area, name }) => (
    <div className="result-links" key={area}>
      <AreaIcon area={area} size={24} />
      <h3>{name}</h3>
      <ul role="list">
        {questions
          .filter((q) => q.area === area)
          .map((q) => {
            const note = answers?.get(q.id)?.note
            return (
              <li key={q.id}>
                <a href={page(area)}>{q.text}</a>
                {note && <Note text={note} />}
              </li>
            )
          })}
      </ul>
    </div>
  ))
}

function Note({ text }: { text: string }) {
  return (
    <p className="typed">
      <span className="muted">Your note: </span>
      {text}
    </p>
  )
}

interface WhyProps {
  score: AreaScore
  result: CheckResult
  answers: Map<string, Answer>
  page: string
}

/** One area's score and all the answers behind it, the ones that shaped the result first. */
function Why({ score: { area, score, flagged: isFlagged }, result, answers, page }: WhyProps) {
  // Open where there is something to explain, if the window has room for it.
  const [open] = useState(() => isFlagged && window.matchMedia('(min-width: 48rem)').matches)
  const effect = (q: Question) => {
    if (result.downgraded && q.id === DONE_BEFORE_ID) return `so the verdict cannot be “${VERDICTS.likely}”`
    if (result.flagged.includes(q.id)) return 'flagged'
    if (result.findOut.includes(q.id)) return `counts ${UNSURE_COUNT}`
  }
  const order = (q: Question) => (result.flagged.includes(q.id) ? 0 : effect(q) ? 1 : 2)
  const questions = QUESTIONS.filter((q) => q.area === area && answers.has(q.id)).sort((a, b) => order(a) - order(b))
  return (
    <details id={`result-${area}`} open={open}>
      <summary>
        <AreaIcon area={area} size={24} />
        <h3>{areaName(area)}</h3>
        <span className="result-score">
          {isFlagged ? 'Flagged' : 'Not flagged'}, <b>{score}</b> out of 100
        </span>
      </summary>
      <ul role="list">
        {questions.map((q) => {
          const { value, note } = answers.get(q.id)!
          return (
            <li key={q.id}>
              <p className="result-question">{q.text}</p>
              <div className={effect(q) ? undefined : 'muted'}>
                <p>
                  <span className="result-said">You answered </span>
                  <b>{ANSWER[value]}</b>
                  {effect(q) && `, ${effect(q)}`}.{q.weight !== 1 && ` This question has weight ${q.weight}.`}
                </p>
                {note && <Note text={note} />}
              </div>
            </li>
          )
        })}
      </ul>
      <a href={page}>
        Change these answers<span className="vh">: {areaName(area)}</span>
      </a>
    </details>
  )
}

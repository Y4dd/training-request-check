import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import AreaIcon from '../components/AreaIcon'
import Notice from '../components/Notice'
import VerdictIcon from '../components/VerdictIcon'
import { AREAS, QUESTION_SET_VERSION, QUESTIONS } from '../data/questions'
import { isSample } from '../data/samples'
import { VERDICTS } from '../data/verdicts'
import { explainVerdict } from '../logic/explain'
import { onlyUnsure, suggestFor, topAreas } from '../logic/suggest'
import { evaluate } from '../logic/verdict'
import { href } from '../routes'
import type { Area, Check } from '../types'
import './Summary.css'

/** What gives way, in order, until the sheet fits: the lines to write on, then the type size in points and the space around things. */
const STEPS = [
  { size: 10.5, air: 1.3, rules: true },
  { size: 10.5, air: 1.3, rules: false },
  { size: 10, air: 1.2, rules: false },
  { size: 9.5, air: 1.1, rules: false },
  { size: 9, air: 1, rules: false },
  { size: 8.5, air: 0.9, rules: false },
  // The smallest type that is still easy to read on paper.
  { size: 8, air: 0.7, rules: false },
]
type Step = (typeof STEPS)[number]
const style = ({ size, air, rules }: Step) => ({
  '--summary-size': `${size}pt`,
  '--summary-air': String(air),
  '--summary-rules': rules ? 'block' : 'none',
})
/** Just over the sheet's 270 mm, in CSS pixels. US Letter is 1056 high, but Safari scales it to the sheet's width, which leaves about 1027. */
const PAGE_HEIGHT = 1022

const LONG_ANSWERS = [
  ['desired', 'What should people be doing?'],
  ['current', 'What is happening now?'],
  ['evidence', 'How do you know?'],
  ['cost', 'What does the gap cost?'],
  ['tried', 'What has been tried?'],
] as const

const areaName = (area: Area) => AREAS.find((a) => a.id === area)?.name ?? area

/** Lays the sheet out at its paper width, whatever the window is, and finds the first step that fits one page. */
function fit(sheet: HTMLElement): { step: Step; fits: boolean } {
  sheet.classList.add('summary-measured')
  const step = STEPS.find((s) => {
    for (const [name, value] of Object.entries(style(s))) sheet.style.setProperty(name, value)
    return sheet.getBoundingClientRect().height < PAGE_HEIGHT
  })
  sheet.classList.remove('summary-measured')
  return { step: step ?? STEPS.at(-1)!, fits: Boolean(step) }
}

export default function Summary({ check }: { check: Check }) {
  const { id, title, requester, requesterRole, affectedRole, headcount, updatedAt } = check.request
  const result = evaluate(check.answers)
  // Too few answers to put a fix in front of a manager. The open questions are what they can help with.
  const areas = result.verdict === 'incomplete' ? [] : topAreas(result)
  const alsoFlagged = result.verdict === 'incomplete' ? [] : result.scores.filter((s) => s.flagged).slice(areas.length)
  const open = QUESTIONS.filter((q) => result.findOut.includes(q.id) || result.unanswered.includes(q.id))
  const given = LONG_ANSWERS.flatMap(([name, label]) => {
    const text = check.request[name]
    return text ? [{ name, label, text }] : []
  })
  const longest = given.toSorted((a, b) => b.text.length - a.text.length).slice(0, 2)

  const sheet = useRef<HTMLElement>(null)
  const [{ step, fits }, setFit] = useState({ step: STEPS[0]!, fits: true })
  useLayoutEffect(() => {
    const measure = () => sheet.current && setFit(fit(sheet.current))
    measure()
    // The first measure may have used a stand-in font.
    document.fonts.ready.then(measure)
  }, [check])

  const answer = ({ name, label, text }: (typeof given)[number]) => (
    <div key={name}>
      <dt>{label}</dt>
      <dd className="typed">{text}</dd>
    </div>
  )

  return (
    <div className="page summary">
      {/* With no page margin, a browser has no room for its own header and address. The sheet brings its margins. */}
      <style>{`@page { margin: ${fits ? '0' : '12mm 0'} } @media print { :root { color-scheme: light; background: #fff } }`}</style>
      <article className={`summary-sheet ${fits ? 'summary-one' : 'summary-long'}`} ref={sheet} style={style(step) as CSSProperties}>
        <h1 tabIndex={-1}>{title}</h1>
        <dl className="summary-facts">
          {(requester || requesterRole) && (
            <div>
              <dt>Requested by</dt>
              <dd>{[requester, requesterRole].filter(Boolean).join(', ')}</dd>
            </div>
          )}
          <div>
            <dt>Who does the task</dt>
            <dd>
              {affectedRole}
              {headcount !== undefined && `, ${headcount} ${headcount === 1 ? 'person' : 'people'}`}
            </dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>{new Date(updatedAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</dd>
          </div>
        </dl>

        <section className="summary-verdict">
          <VerdictIcon verdict={result.verdict} />
          <div>
            <h2>{VERDICTS[result.verdict]}</h2>
            {/* The usual sentence for this verdict tells the coordinator what to do, and the manager reads this one. */}
            <p>
              {result.verdict === 'incomplete'
                ? 'It is too early to say whether training would help. The open questions are below.'
                : explainVerdict(result)}
            </p>
            {result.verdict !== 'incomplete' && open.length > 0 && (
              <p>
                {open.length === 1
                  ? '1 question is still open. Its answer could change this result.'
                  : `${open.length} questions are still open. Their answers could change this result.`}
              </p>
            )}
          </div>
        </section>

        {areas.length > 0 && (
          <section>
            <h2>What to try</h2>
            <p>Scores run from 0 to 100. The higher the score, the more the answers point to a problem there.</p>
            <ol className="summary-areas" role="list">
              {areas.map(({ area, score }) => (
                <li key={area}>
                  <span className="summary-tile">
                    <AreaIcon area={area} />
                  </span>
                  <div>
                    <h3>{areaName(area)}</h3>
                    {/* Drawn as shapes: a printer that leaves out backgrounds still prints them. */}
                    <svg className="summary-bar" aria-hidden="true">
                      <rect width="100%" height="100%" fill="none" />
                      <rect width={`${score}%`} height="100%" />
                    </svg>
                    <p>{score} of 100</p>
                  </div>
                  <ul>
                    {onlyUnsure(area, result.flagged) && <li>First find out: this score comes only from questions that are still open.</li>}
                    {suggestFor(area, result.flagged).map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            {alsoFlagged.length > 0 && <p>Also worth a look: {alsoFlagged.map((s) => `${areaName(s.area)} (${s.score} of 100${onlyUnsure(s.area, result.flagged) ? ', from open questions only' : ''})`).join(', ')}.</p>}
          </section>
        )}

        {open.length > 0 && (
          <section>
            <h2>Still to find out</h2>
            <ul className="summary-find" role="list">
              {open.map((q) => (
                <li key={q.id}>
                  <b>{areaName(q.area)}.</b> {q.text} {q.help}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section>
          <h2>The request</h2>
          <dl className="summary-gap">{given.slice(0, 2).map(answer)}</dl>
          {given.length > 2 && <dl className="summary-known">{given.slice(2).map(answer)}</dl>}
        </section>

        <footer>
          <p>
            {isSample(id) && 'A sample request, invented to show how this works. '}A starting point for a conversation, not a diagnosis. From
            Training-request check, draft question set {QUESTION_SET_VERSION}, not yet reviewed by a subject-matter expert.
          </p>
        </footer>
      </article>

      <div className="summary-tools">
        <div className="summary-actions">
          <button type="button" className="btn btn-go" onClick={() => window.print()}>
            Print or save as PDF
          </button>
          <a className="btn" href={href({ screen: 'result', id })}>
            Back to the result
          </a>
        </div>
        {fits ? (
          <p>Fits on one page, US Letter or A4.</p>
        ) : (
          <Notice tone="info">
            <p>
              This may need a second page, even in the smallest type that is easy to read. Nothing is cut. The longest answers are{' '}
              {longest.map(({ label, text }) => `“${label}” (${text.length} characters)`).join(' and ')}.
            </p>
            <a href={href({ screen: 'request', id })}>Shorten the answers</a>
          </Notice>
        )}
        <p>Your notes on the answers are not on this sheet, because the manager reads it.</p>
      </div>
    </div>
  )
}

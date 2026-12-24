import { useState } from 'react'
import { flushSync } from 'react-dom'
import VerdictIcon from '../components/VerdictIcon'
import VerdictSign from '../components/VerdictSign'
import { QUESTIONS } from '../data/questions'
import { isSample, SAMPLES } from '../data/samples'
import { VERDICTS } from '../data/verdicts'
import { evaluate } from '../logic/verdict'
import { href } from '../routes'
import { whereToOpen } from '../store/open'
import { loadSamples, removeCheck, saveCheck, useChecks } from '../store/persistence'
import type { Check } from '../types'
import './Home.css'
import SettingsImport from './SettingsImport'

const example = SAMPLES[0]!.check

function Row({ check, stopped, onDelete }: { check: Check; stopped: boolean; onDelete: () => void }) {
  const { id, title, requester, affectedRole, updatedAt } = check.request
  const result = evaluate(check.answers)
  return (
    <li className="home-row">
      <VerdictIcon verdict={result.verdict} size={36} />
      <div className="home-what">
        <a id={`home-${id}`} href={href(whereToOpen(check))}>
          <bdi>{title}</bdi>
        </a>
        <p className="muted">
          <bdi>{affectedRole}</bdi>
          {requester && (
            <>
              {' · Asked for by '}
              <bdi>{requester}</bdi>
            </>
          )}
          {isSample(id) && ' · Sample'}
        </p>
      </div>
      <div className="home-verdict">
        <p>{VERDICTS[result.verdict]}</p>
        {result.verdict === 'incomplete' && (
          <p className="muted">
            {QUESTIONS.length - result.unanswered.length} of {QUESTIONS.length} answered
          </p>
        )}
      </div>
      <p className="home-date muted">
        <span className="vh">Changed </span>
        <time dateTime={updatedAt}>{new Date(updatedAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>
      </p>
      <button type="button" className="btn-link home-delete" aria-label={`Delete “${title}”`} disabled={stopped} onClick={onDelete}>
        Delete
      </button>
    </li>
  )
}

/** By title when the dates are equal, as they are for the samples, so a row keeps its place through Delete and Undo. */
const newestFirst = ({ request: a }: Check, { request: b }: Check) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title)

export default function Home() {
  const { checks, problem } = useChecks()
  // The page is out of date and nothing can be changed. The notice above says so.
  const stopped = problem === 'newer'
  const [removed, setRemoved] = useState<Check[]>([])
  // An import can bring the same request back. There is nothing to undo then.
  const undoable = removed.filter((r) => !checks.some((c) => c.request.id === r.request.id))
  const last = undoable.at(-1)
  // The Undo message keeps the place in the list that the request had.
  const rows = [...checks, ...undoable].sort(newestFirst)
  const empty = !rows.length

  function undo(check: Check) {
    // It stays in `removed`: when it could not be saved, this is the only copy.
    flushSync(() => saveCheck(check))
    document.getElementById(`home-${check.request.id}`)?.focus()
  }

  return (
    <div className={`page home ${empty ? 'home-empty' : ''}`}>
      <div className="home-head">
        <h1 tabIndex={-1}>{empty ? 'Check a training request before you build the course' : 'Requests'}</h1>
        {empty && (
          <p className="home-lead">
            Record what the manager asked for and answer {QUESTIONS.length} questions about the job. You get the likelier causes in
            order, a verdict on whether training would help, and a one-page summary to send back.
          </p>
        )}
        <div className="home-actions">
          <a className="btn btn-go" href={href({ screen: 'new' })}>
            New request
          </a>
          {SAMPLES.some(({ check }) => !checks.some((c) => c.request.id === check.request.id)) && (
            <button
              type="button"
              className="btn"
              disabled={stopped}
              onClick={(e) => {
                const heading = e.currentTarget.closest('.home')?.querySelector('h1')
                loadSamples()
                // The button is about to go.
                heading?.focus()
              }}
            >
              Load sample requests
            </button>
          )}
          {!empty && <SettingsImport />}
        </div>
        {empty && (
          <p className="muted">
            Requests are saved only in this browser. Nothing is sent anywhere. If you have an export file, import it in{' '}
            <a href={href({ screen: 'settings' })}>Settings</a>.
          </p>
        )}
      </div>
      <p className="vh" role="status">
        {last && (
          <>
            Deleted “<bdi>{last.request.title}</bdi>”. You can undo this until you leave this page.
          </>
        )}
      </p>
      {empty ? (
        <figure>
          <figcaption>
            An example result, for the request “{example.request.title}”:
          </figcaption>
          <VerdictSign result={evaluate(example.answers)} />
        </figure>
      ) : (
        <ul className="home-list" role="list">
          {rows.map((check) =>
            undoable.includes(check) ? (
              <li className="home-row home-undo" key={check.request.id}>
                <p aria-hidden="true">
                  Deleted “<bdi>{check.request.title}</bdi>”. You can undo this until you leave this page.
                </p>
                <button type="button" className="btn" autoFocus aria-label={`Undo deleting “${check.request.title}”`} onClick={() => undo(check)}>
                  Undo
                </button>
              </li>
            ) : (
              <Row
                key={check.request.id}
                check={check}
                stopped={stopped}
                onDelete={() => {
                  const gone = removeCheck(check.request.id)
                  if (gone) setRemoved([...undoable, gone])
                }}
              />
            ),
          )}
        </ul>
      )}
    </div>
  )
}

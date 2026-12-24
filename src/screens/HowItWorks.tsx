import AreaIcon from '../components/AreaIcon'
import VerdictIcon from '../components/VerdictIcon'
import { AREAS, CHANGES, DONE_BEFORE_ID, QUESTION_SET_VERSION, QUESTIONS } from '../data/questions'
import { VERDICTS } from '../data/verdicts'
import { FLAG_AT, UNSURE_COUNT } from '../logic/score'
import { TOP_AREAS } from '../logic/suggest'
import { MAX_UNANSWERED } from '../logic/verdict'
import './HowItWorks.css'

const REPOSITORY = 'https://github.com/Y4dd/training-request-check'
const ANSWER = { yes: 'Yes', no: 'No' } as const

const skill = AREAS.find((a) => a.id === 'skill')?.name ?? 'Skill'
const doneBefore = QUESTIONS.find((q) => q.id === DONE_BEFORE_ID)?.text

export default function HowItWorks() {
  return (
    <div className="page page-text HowItWorks">
      <h1 tabIndex={-1}>How it works</h1>
      <p className="HowItWorks-lead">
        When a manager asks for training, you record the request and answer a fixed set of questions about the job. The check
        then suggests which causes are likelier and whether training would help.
      </p>

      <h2>How a result is worked out</h2>

      <h3>What counts</h3>
      <p>
        Each question has one answer that points to a problem. That answer is called flagged and counts 1. Unsure counts{' '}
        {UNSURE_COUNT}. Any other answer counts 0, and a blank question is left out.
        So an area with only one answer is scored on that answer alone.
      </p>
      <p>
        An area’s score is what its answers count, as a share of the most they could count, from 0 to 100 and rounded to a
        whole number. A question with a higher weight counts for more.
      </p>

      <h3>The flag line</h3>
      <p>
        An area is flagged when its score is {FLAG_AT} or more. Unsure answers can reach that line on their own, with no flagged
        answer. The result gives suggestions for up to {TOP_AREAS} flagged
        areas, highest first.
      </p>

      <h3>Ranking and ties</h3>
      <p>
        Areas are ranked by score, highest first. A tie is settled in this order, cheaper fixes first:{' '}
        {AREAS.map((a) => a.name).join(', ')}.
      </p>

      <h3>The verdict</h3>
      <dl className="HowItWorks-verdicts">
        {(
          [
            ['incomplete', `More than ${MAX_UNANSWERED} questions are blank, or an area has no answers at all. This is checked first.`],
            ['likely', `${skill} is flagged and ranks first, unless they have done it before (see below).`],
            ['partly', `${skill} is flagged, but another area ranks first or they have done it before.`],
            ['unlikely', `${skill} is not flagged.`],
          ] as const
        ).map(([verdict, when]) => (
          <div key={verdict}>
            <dt>
              <VerdictIcon verdict={verdict} />
              {VERDICTS[verdict]}
            </dt>
            <dd>{when}</dd>
          </div>
        ))}
      </dl>

      <h3>If they have done it before</h3>
      <p>
        If {skill} is flagged and ranks first, but the answer to “{doneBefore}” is Yes, the verdict is “{VERDICTS.partly}” and
        not “{VERDICTS.likely}”, because a full course is probably more than is needed. The result then says so. This rule changes no
        other verdict.
      </p>

      <h2>The questions</h2>
      {AREAS.map((area) => (
        <section className="HowItWorks-area" key={area.id} aria-labelledby={`HowItWorks-${area.id}`}>
          <h3 id={`HowItWorks-${area.id}`}>
            <AreaIcon area={area.id} />
            {area.name}
          </h3>
          <p className="muted">{area.about}</p>
          <ul>
            {QUESTIONS.filter((q) => q.area === area.id).map((q) => (
              <li key={q.id}>
                <div>
                  <p>{q.text}</p>
                  {q.help && <p className="muted small">{q.help}</p>}
                </div>
                <p className="small muted HowItWorks-flag">
                  Flagged if <strong>{ANSWER[q.flagWhen]}</strong>
                  {q.weight !== 1 && `, weight ${q.weight}`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <h2>Limits</h2>
      <p>
        The question set is a draft, version {QUESTION_SET_VERSION}. A subject-matter expert has not yet reviewed it. Treat a
        result as a starting point for a conversation, not a diagnosis.
      </p>
      <h3>Changes to the questions</h3>
      <ul className="HowItWorks-changes">
        {CHANGES.map((c) => (
          <li key={c.version + c.change}>
            <strong>Version {c.version}.</strong> {c.change} {c.reason}
          </li>
        ))}
      </ul>
      <p className="muted small">
        The areas follow a long line of work on performance, notably the job-level factors in Rummler and Brache’s{' '}
        <cite>Improving Performance</cite> (1990) and Gilbert’s <cite>Human Competence</cite> (1978). The questions are written for this tool, in original wording.
      </p>
      <p>
        <a href={REPOSITORY}>Source code on GitHub</a>
      </p>
    </div>
  )
}

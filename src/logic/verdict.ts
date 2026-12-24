import type { Answer, Question, Result, Verdict } from '../types'
import { DONE_BEFORE_ID, QUESTIONS } from '../data/questions'
import { rankAreas } from './rank'
import { isFlagged, scoreAreas } from './score'

/** With more blanks than this, there is no verdict. */
export const MAX_UNANSWERED = 3

/** The whole result for one set of answers. Answers to questions no longer in the set are ignored. */
export function evaluate(answers: Answer[], questions: Question[] = QUESTIONS): Result {
  const byId = new Map(answers.map((a) => [a.questionId, a]))
  const { scores: unranked, unansweredAreas } = scoreAreas(questions, answers)
  const scores = rankAreas(unranked)
  const ids = (test: (q: Question) => boolean) => questions.filter(test).map((q) => q.id)
  const unanswered = ids((q) => !byId.has(q.id))

  let verdict: Verdict
  let downgraded = false
  if (unanswered.length > MAX_UNANSWERED || unansweredAreas.length) verdict = 'incomplete'
  else if (!scores.some((s) => s.area === 'skill' && s.flagged)) verdict = 'unlikely'
  else if (scores[0]?.area !== 'skill') verdict = 'partly'
  else {
    downgraded = byId.get(DONE_BEFORE_ID)?.value === 'yes'
    verdict = downgraded ? 'partly' : 'likely'
  }

  return {
    scores,
    unansweredAreas,
    verdict,
    downgraded,
    flagged: ids((q) => isFlagged(q, byId.get(q.id))),
    findOut: ids((q) => byId.get(q.id)?.value === 'unsure'),
    unanswered,
  }
}

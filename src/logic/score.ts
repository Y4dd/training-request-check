import type { Answer, Area, AreaScore, Question } from '../types'
import { AREAS } from '../data/questions'

/** An area is flagged at this score or above. */
export const FLAG_AT = 30
/** What an Unsure answer counts, where a flagged one counts 1. */
export const UNSURE_COUNT = 0.5

export function isFlagged(question: Question, answer: Answer | undefined): boolean {
  return answer?.value === question.flagWhen
}

/** Scores in the fixed area order, not ranked. `unansweredAreas` holds the areas left out. */
export function scoreAreas(questions: Question[], answers: Answer[]): { scores: AreaScore[]; unansweredAreas: Area[] } {
  const byId = new Map(answers.map((a) => [a.questionId, a]))
  const scores: AreaScore[] = []
  const unansweredAreas: Area[] = []
  for (const { id: area } of AREAS) {
    let sum = 0
    let weights = 0
    let answered = 0
    let unsure = 0
    for (const question of questions) {
      const answer = byId.get(question.id)
      if (question.area !== area || !answer) continue
      answered++
      weights += question.weight
      if (answer.value === 'unsure') {
        unsure++
        sum += UNSURE_COUNT * question.weight
      } else if (isFlagged(question, answer)) sum += question.weight
    }
    if (!answered) {
      unansweredAreas.push(area)
      continue
    }
    // A weight of 0 throughout would divide by zero.
    const score = weights ? Math.round((100 * sum) / weights) : 0
    scores.push({ area, score, flagged: score >= FLAG_AT, answered, unsure })
  }
  return { scores, unansweredAreas }
}

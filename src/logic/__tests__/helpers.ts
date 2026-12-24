import { QUESTIONS } from '../../data/questions'
import type { Answer, AnswerValue, Area, Question } from '../../types'

const opposite = { yes: 'no', no: 'yes' } as const

/** Every question answered; the ids given are flagged or Unsure, the rest are not flagged. */
export function answersWith(
  { flag = [], unsure = [], blank = [] }: { flag?: string[]; unsure?: string[]; blank?: string[] } = {},
  questions: Question[] = QUESTIONS,
): Answer[] {
  return questions
    .filter((q) => !blank.includes(q.id))
    .map((q) => {
      const value: AnswerValue = unsure.includes(q.id) ? 'unsure' : flag.includes(q.id) ? q.flagWhen : opposite[q.flagWhen]
      return { questionId: q.id, value }
    })
}

export const idsIn = (area: Area) => QUESTIONS.filter((q) => q.area === area).map((q) => q.id)

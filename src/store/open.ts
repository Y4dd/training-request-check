import { QUESTIONS } from '../data/questions'
import { evaluate } from '../logic/verdict'
import type { Route } from '../routes'
import type { Check } from '../types'

/** The result once there is a verdict. Until then, the first page with a blank question. */
export function whereToOpen({ request: { id }, answers }: Check): Route {
  const { verdict, unanswered } = evaluate(answers)
  const blank = QUESTIONS.find((q) => q.id === unanswered[0])
  return verdict === 'incomplete' && blank ? { screen: 'questions', id, area: blank.area } : { screen: 'result', id }
}

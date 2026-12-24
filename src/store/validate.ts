import type { Answer, Check, TrainingRequest } from '../types'

type Rule = (value: unknown) => boolean

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const text: Rule = (v) => typeof v === 'string'
const filled: Rule = (v) => typeof v === 'string' && v.trim() !== ''
/** Ids go into addresses, and half of a surrogate pair makes encodeURIComponent throw. */
const id: Rule = (v) => typeof v === 'string' && /^\P{Cs}+$/u.test(v)
const optional = (rule: Rule): Rule => (v) => v === undefined || rule(v)

/** Only the form toISOString writes. It rejects 30 February, and lets dates be compared as text. */
const date: Rule = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString() === v

/* Record<keyof T, …> makes the type check fail here when a field is added to types.ts. */
const REQUEST: Record<keyof TrainingRequest, Rule> = {
  id,
  title: filled,
  requester: optional(text),
  requesterRole: optional(text),
  affectedRole: filled,
  headcount: optional((v) => Number.isSafeInteger(v) && (v as number) >= 0),
  desired: filled,
  current: filled,
  evidence: optional(text),
  cost: optional(text),
  tried: optional(text),
  createdAt: date,
  updatedAt: date,
}

const ANSWER: Record<keyof Answer, Rule> = {
  questionId: id,
  value: (v) => v === 'yes' || v === 'no' || v === 'unsure',
  note: optional(text),
}

/** The known fields only, or null when one of them breaks its rule. */
function readFields<T>(value: unknown, rules: Record<keyof T, Rule>): T | null {
  if (!isObject(value)) return null
  const fields: Record<string, unknown> = {}
  for (const [key, rule] of Object.entries<Rule>(rules)) {
    if (!rule(value[key])) return null
    if (value[key] !== undefined) fields[key] = value[key]
  }
  return fields as T
}

function readCheck(value: unknown): Check | null {
  if (!isObject(value) || !Array.isArray(value.answers) || typeof value.questionSetVersion !== 'string') return null
  const request = readFields<TrainingRequest>(value.request, REQUEST)
  const answers = value.answers.map((a) => readFields<Answer>(a, ANSWER)).filter((a) => a !== null)
  const questions = new Set(answers.map((a) => a.questionId))
  // Smaller when an answer was damaged, or when two are for the same question.
  if (!request || questions.size !== value.answers.length) return null
  return { request, answers, questionSetVersion: value.questionSetVersion }
}

/** The good checks, and the positions of those that are damaged or repeat an earlier id. */
export function readChecks(list: unknown[]): { checks: Check[]; bad: number[] } {
  const checks = new Map<string, Check>()
  const bad: number[] = []
  list.forEach((value, i) => {
    const check = readCheck(value)
    if (check && !checks.has(check.request.id)) checks.set(check.request.id, check)
    else bad.push(i)
  })
  return { checks: [...checks.values()], bad }
}

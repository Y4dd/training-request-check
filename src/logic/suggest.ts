import type { Area, AreaScore, Result, Suggestion } from '../types'
import { QUESTIONS } from '../data/questions'
import { FALLBACK_SUGGESTION, SUGGESTIONS } from '../data/suggestions'

/** How many flagged areas the result and the summary show. */
export const TOP_AREAS = 3

/** The first flagged areas in rank order, at most TOP_AREAS. */
export function topAreas(result: Result): AreaScore[] {
  return result.scores.filter((s) => s.flagged).slice(0, TOP_AREAS)
}

/** True when an area's score comes from Unsure answers alone, so nothing said so far points to a problem there. */
export function onlyUnsure(area: Area, flagged: string[]): boolean {
  return !QUESTIONS.some((q) => q.area === area && flagged.includes(q.id))
}

/** The suggestions that the answers support. Never empty: falls back to FALLBACK_SUGGESTION. */
export function suggestFor(
  area: Area,
  { flagged, findOut, unanswered }: Pick<Result, 'flagged' | 'findOut' | 'unanswered'>,
  suggestions: Suggestion[] = SUGGESTIONS,
): string[] {
  const notRuledOut = [...flagged, ...findOut, ...unanswered]
  const fits = suggestions.filter(
    (s) =>
      s.area === area &&
      (!s.onlyWhen || flagged.includes(s.onlyWhen)) &&
      !(s.unless && notRuledOut.includes(s.unless)),
  )
  return fits.length ? fits.map((s) => s.text) : [FALLBACK_SUGGESTION]
}

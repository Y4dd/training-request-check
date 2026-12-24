import type { Area, Result } from '../types'
import { AREAS, DONE_BEFORE_ID } from '../data/questions'
import { onlyUnsure, topAreas } from './suggest'
import { MAX_UNANSWERED } from './verdict'

const name = (area: Area) => AREAS.find((a) => a.id === area)?.name ?? area
const list = (areas: Area[]) => new Intl.ListFormat('en-GB').format(areas.map(name))

function explainIncomplete({ unanswered, unansweredAreas }: Result): string {
  const many = unansweredAreas.length > 1
  const empty = unansweredAreas.length
    ? `${list(unansweredAreas)} ${many ? 'have' : 'has'} no answers yet. `
    : ''
  if (unansweredAreas.length && unanswered.length - MAX_UNANSWERED <= unansweredAreas.length) {
    return `${empty}Answer at least one question ${many ? 'in each' : 'there'} to get a verdict.`
  }
  const needed = Math.max(unanswered.length - MAX_UNANSWERED, unansweredAreas.length)
  const including = unansweredAreas.length ? `, including at least one in ${many ? 'each of those areas' : list(unansweredAreas)},` : ''
  return `${empty || 'Too many questions are blank. '}Answer at least ${needed} more ${needed === 1 ? 'question' : 'questions'}${including} to get a verdict.`
}

/** One or two plain sentences saying why this verdict, including the downgrade and "no area stands out". */
export function explainVerdict(result: Result): string {
  switch (result.verdict) {
    case 'incomplete':
      return explainIncomplete(result)
    case 'likely':
      if (onlyUnsure('skill', result.flagged)) {
        return `${name('skill')} ranks first, but only because its questions are still open. Settle those before building a course.`
      }
      if ([...result.findOut, ...result.unanswered].includes(DONE_BEFORE_ID)) {
        return `${name('skill')} ranks first, but it is not yet known whether they have ever done this correctly. Settle that before building a course.`
      }
      return `${name('skill')} ranks first, so people may not know how to do this well enough. Training or practice is a reasonable place to start.`
    case 'partly': {
      if (result.downgraded) {
        return `${name('skill')} ranks first, but they have done this correctly before, so a full course is probably more than is needed. Find out what has changed before building one.`
      }
      const area = result.scores[0]!.area
      const first = name(area)
      const skillOpen = onlyUnsure('skill', result.flagged)
      if (onlyUnsure(area, result.flagged)) {
        return skillOpen
          ? `${name('skill')} and ${first} are flagged only because their questions are still open. Settle those before building a course.`
          : `${name('skill')} is one possible cause. ${first} ranks first, but only because its questions are still open, so settle those before building a course.`
      }
      if (skillOpen) {
        return `${first} ranks first. ${name('skill')} is flagged only because its questions are still open, so settle those before building a course.`
      }
      return `${name('skill')} is one possible cause, but ${first} ranks first. Training may help, though it is worth looking at ${first} before building it.`
    }
    case 'unlikely': {
      const top = topAreas(result).map((s) => s.area)
      if (!top.length) {
        return 'No cause stands out in the answers. It is worth rechecking the gap itself: what should happen, what happens now and how you know.'
      }
      const known = top.filter((area) => !onlyUnsure(area, result.flagged))
      const open = top.filter((area) => onlyUnsure(area, result.flagged))
      const look = known.length ? ` Consider looking first at ${list(known)}.` : ''
      const settle = open.length
        ? ` ${list(open)} ${open.length === 1 ? 'is flagged only because its' : 'are flagged only because their'} questions are still open, so settle those first.`
        : ''
      return `Little in the answers points to a lack of know-how.${look}${settle}`
    }
  }
}

/** A sentence saying how many answers are Unsure and that settling them could change this result, or null when none are or there is no verdict yet. */
export function unsureCaution(result: Result): string | null {
  const n = result.findOut.length
  if (!n || result.verdict === 'incomplete') return null
  return n === 1
    ? '1 answer is Unsure. Settling it could change this result.'
    : `${n} answers are Unsure. Settling them could change this result.`
}

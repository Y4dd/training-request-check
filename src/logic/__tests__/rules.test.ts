import { describe, expect, it } from 'vitest'
import { AREAS, DONE_BEFORE_ID, QUESTIONS } from '../../data/questions'
import { FALLBACK_SUGGESTION, SUGGESTIONS } from '../../data/suggestions'
import type { Question } from '../../types'
import { explainVerdict, unsureCaution } from '../explain'
import { rankAreas } from '../rank'
import { FLAG_AT, scoreAreas } from '../score'
import { onlyUnsure, suggestFor, TOP_AREAS, topAreas } from '../suggest'
import { evaluate, MAX_UNANSWERED } from '../verdict'
import { answersWith, idsIn } from './helpers'

const allIds = QUESTIONS.map((q) => q.id)
/** One blank in each of the first `n` areas. */
const spreadBlanks = (n: number) => AREAS.slice(0, n).map((a) => idsIn(a.id)[0]!)

describe('plan gaps', () => {
  it('2: the limit counts blanks, not answers', () => {
    expect(evaluate(answersWith({ blank: spreadBlanks(MAX_UNANSWERED) })).verdict).not.toBe('incomplete')
    expect(evaluate(answersWith({ blank: spreadBlanks(MAX_UNANSWERED + 1) })).verdict).toBe('incomplete')

    const added: Question = { id: 'skill-4', area: 'skill', flagWhen: 'no', weight: 1, text: 'Added?' }
    const old = answersWith({ blank: spreadBlanks(MAX_UNANSWERED) })
    expect(evaluate(old, [...QUESTIONS, added]).verdict).toBe('incomplete')
  })

  it('3: downgraded only when "likely" was turned down, and flagged holds question ids', () => {
    const notFirst = evaluate(answersWith({ flag: ['skill-3', ...idsIn('consequences')] }))
    expect(notFirst.downgraded).toBe(false)
    expect(notFirst.flagged).toEqual([...idsIn('consequences'), 'skill-3'])
    expect(evaluate(answersWith({ flag: ['skill-1'] })).downgraded).toBe(false)
  })

  it('4: an area with no answers has no score', () => {
    const result = evaluate(answersWith({ blank: idsIn('skill') }))
    expect(result.scores.map((s) => s.area)).not.toContain('skill')
    expect(result.unansweredAreas).toEqual(['skill'])
    expect(result.verdict).toBe('incomplete')
  })

  it('5: a flagged area with no matching suggestion gets the fallback', () => {
    for (const id of ['skill-2', 'capacity-1', 'expectations-1', 'resources-2']) {
      const area = QUESTIONS.find((q) => q.id === id)!.area
      expect(suggestFor(area, evaluate(answersWith({ flag: [id] }))), id).toEqual([FALLBACK_SUGGESTION])
    }
    expect(suggestFor('skill', evaluate(answersWith({ unsure: idsIn('skill') })))).toEqual([FALLBACK_SUGGESTION])
  })

  it('6: the caution counts the Unsure answers', () => {
    const result = evaluate(answersWith({ unsure: allIds }))
    expect(result.verdict).toBe('partly')
    expect(unsureCaution(result)).toBe(`${allIds.length} answers are Unsure. Settling them could change this result.`)
    expect(unsureCaution(evaluate(answersWith({ unsure: ['skill-1'] })))).toMatch(/^1 answer is Unsure/)
    expect(unsureCaution(evaluate(answersWith()))).toBeNull()
    expect(unsureCaution(evaluate(answersWith({ unsure: ['feedback-1'], blank: idsIn('skill') })))).toBeNull()
  })

  it('6: a verdict that rests on Unsure answers alone says so', () => {
    const result = evaluate(answersWith({ unsure: idsIn('skill') }))
    expect(result.verdict).toBe('likely')
    expect(explainVerdict(result)).toMatch(/only because its questions are still open/)
    expect(onlyUnsure('skill', result.flagged)).toBe(true)
    expect(explainVerdict(evaluate(answersWith({ flag: ['skill-1'], unsure: ['skill-3'] })))).not.toMatch(/still open/)
  })

  it('7: no area flagged says to recheck the gap', () => {
    const result = evaluate(answersWith())
    expect(topAreas(result)).toEqual([])
    expect(explainVerdict(result)).toMatch(/No cause stands out.*rechecking the gap/)
  })

  it('18: the flag uses the rounded score', () => {
    const questions = [8, 10, 9].map((weight, i): Question => ({ ...QUESTIONS[i]!, weight }))
    const { scores } = scoreAreas(questions, answersWith({ flag: ['expectations-1'] }, questions))
    expect((100 * 8) / 27).toBeLessThan(FLAG_AT)
    expect(scores[0]).toMatchObject({ score: FLAG_AT, flagged: true })
  })
})

describe('the reason beside the verdict', () => {
  const why = (given: Parameters<typeof answersWith>[0]) => explainVerdict(evaluate(answersWith(given)))

  it('names the right areas', () => {
    expect(why({ flag: ['skill-3', ...idsIn('consequences')] })).toContain('but Consequences ranks first')
    expect(why({ flag: idsIn('consequences') })).toContain('looking first at Consequences.')
  })

  it('recommends training only when they are known never to have done it, and then the advice agrees', () => {
    const train = SUGGESTIONS.find((s) => s.id === 'skill-train')!.text
    const states = ['flag', 'unsure', 'blank', 'clean'] as const
    let recommended = 0
    for (const one of states) for (const two of states) for (const three of states) {
      const given = { flag: [] as string[], unsure: [] as string[], blank: [] as string[], clean: [] as string[] }
      given[one].push('skill-1')
      given[two].push('skill-2')
      given[three].push('skill-3')
      const result = evaluate(answersWith(given))
      if (!explainVerdict(result).includes('reasonable place to start')) continue
      recommended++
      expect(one).toBe('flag')
      expect(suggestFor('skill', result)).toContain(train)
    }
    expect(recommended).toBeGreaterThan(0)
  })

  it('says so when it is not known whether they have done it before', () => {
    const open = 'Skill ranks first, but it is not yet known whether they have ever done this correctly. Settle that before building a course.'
    expect(why({ flag: ['skill-3'], unsure: ['skill-1'] })).toBe(open)
    expect(why({ flag: ['skill-2'], blank: ['skill-1'] })).toBe(open)
    expect(why({ flag: ['skill-1'] })).toContain('reasonable place to start')
  })

  it('never calls an area a cause when only Unsure answers flag it', () => {
    expect(why({ unsure: idsIn('feedback') })).toBe(
      'Little in the answers points to a lack of know-how. Feedback is flagged only because its questions are still open, so settle those first.',
    )
    expect(why({ flag: idsIn('consequences'), unsure: idsIn('skill') })).toContain('Skill is flagged only because')
    expect(why({ flag: ['skill-3'], unsure: idsIn('feedback') })).toContain('Feedback ranks first, but only because')
    expect(why({ unsure: allIds })).toContain('Skill and Expectations are flagged only because')
  })
})

describe('rules nothing else pins', () => {
  it('scores over the answered questions only', () => {
    const result = evaluate(answersWith({ flag: ['skill-2'], blank: ['skill-3'] }))
    expect(result.scores.find((s) => s.area === 'skill')?.score).toBe(50)
  })

  it('is unlikely when skill ranks first below the flag line', () => {
    const result = evaluate(answersWith({ unsure: ['skill-2'] }))
    expect(result.scores[0]?.area).toBe('skill')
    expect(result.verdict).toBe('unlikely')
  })

  it('does not downgrade when "done before" is blank', () => {
    expect(evaluate(answersWith({ flag: ['skill-2', 'skill-3'], blank: ['skill-1'] })).verdict).toBe('likely')
  })
})

describe('advice the answers do not support stays off', () => {
  const shows = (id: string, given: Parameters<typeof answersWith>[0]) => {
    const { area, text } = SUGGESTIONS.find((s) => s.id === id)!
    const result = evaluate(answersWith(given))
    expect(result.scores.find((s) => s.area === area)?.flagged).toBe(true)
    return suggestFor(area, result).includes(text)
  }

  // The second question keeps the area flagged, whatever the first one says.
  it.each([
    ['resources-gap', 'resources-1', 'resources-3'],
    ['expectations-standard', 'expectations-3', 'expectations-1'],
  ])('%s needs %s to be flagged', (id, question, other) => {
    expect(shows(id, { flag: [question] })).toBe(true)
    expect(shows(id, { flag: [other] })).toBe(false)
    expect(shows(id, { flag: [other], unsure: [question] })).toBe(false)
    expect(shows(id, { flag: [other], blank: [question] })).toBe(false)
  })

  it('the refresher needs a Yes to "done it before"', () => {
    expect(shows('skill-refresh', { flag: ['skill-3'] })).toBe(true)
    expect(shows('skill-refresh', { flag: ['skill-3', 'skill-1'] })).toBe(false)
    expect(shows('skill-refresh', { flag: ['skill-3'], unsure: ['skill-1'] })).toBe(false)
    expect(shows('skill-refresh', { flag: ['skill-3'], blank: ['skill-1'] })).toBe(false)
    expect(suggestFor('skill', evaluate(answersWith({ flag: ['skill-3', 'skill-1'] })))).toEqual([SUGGESTIONS.find((s) => s.id === 'skill-train')!.text])
  })
})

describe('answers and order', () => {
  it('ignores unknown ids and takes the last of two answers', () => {
    const result = evaluate([
      ...answersWith({ unsure: ['feedback-1'] }),
      { questionId: 'gone-1', value: 'unsure' },
      { questionId: 'feedback-1', value: 'yes' },
    ])
    expect(result).toEqual(evaluate(answersWith()))
  })

  it('ranks without changing its input', () => {
    const scores = scoreAreas(QUESTIONS, answersWith({ flag: idsIn('capacity') })).scores
    const before = [...scores]
    expect(rankAreas(scores)[0]?.area).toBe('capacity')
    expect(scores).toEqual(before)
  })

  it('shows at most TOP_AREAS flagged areas', () => {
    expect(topAreas(evaluate(answersWith({ flag: allIds })))).toHaveLength(TOP_AREAS)
  })
})

describe('incomplete wording', () => {
  const why = (blank: string[]) => explainVerdict(evaluate(answersWith({ blank })))

  it('says how many more answers are needed', () => {
    expect(why(spreadBlanks(MAX_UNANSWERED + 1))).toContain('at least 1 more question to')
    expect(why(spreadBlanks(MAX_UNANSWERED + 2))).toContain('at least 2 more questions to')
  })

  it('names the areas with no answers', () => {
    expect(why(idsIn('skill'))).toBe('Skill has no answers yet. Answer at least one question there to get a verdict.')
    expect(why(allIds)).toContain('Expectations, Feedback, Resources, Consequences, Skill and Capacity have no answers yet.')
    expect(why([...idsIn('skill'), ...idsIn('capacity')])).toContain('including at least one in each of those areas')
  })
})

describe('data integrity', () => {
  const questionIds = new Set(allIds)

  it('has unique ids', () => {
    expect(questionIds.size).toBe(QUESTIONS.length)
    expect(new Set(SUGGESTIONS.map((s) => s.id)).size).toBe(SUGGESTIONS.length)
  })

  it('names only real questions', () => {
    const named = [DONE_BEFORE_ID, ...SUGGESTIONS.flatMap((s) => [s.onlyWhen, s.unless])].filter((id) => id !== undefined)
    expect(named.filter((id) => !questionIds.has(id))).toEqual([])
  })

  it('has a question in every area', () => {
    for (const { id } of AREAS) expect(idsIn(id).length).toBeGreaterThan(0)
  })
})

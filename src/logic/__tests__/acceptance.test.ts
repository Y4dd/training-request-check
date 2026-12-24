import { describe, expect, it } from 'vitest'
import { AREAS, QUESTIONS } from '../../data/questions'
import { SUGGESTIONS } from '../../data/suggestions'
import type { Area, Question, Result } from '../../types'
import { explainVerdict } from '../explain'
import { suggestFor } from '../suggest'
import { evaluate } from '../verdict'
import { answersWith, idsIn } from './helpers'

const scoreOf = (result: Result, area: Area) => result.scores.find((s) => s.area === area)?.score
const ranking = (result: Result) => result.scores.map((s) => s.area)

describe('acceptance tests', () => {
  it('1: no question flagged', () => {
    const result = evaluate(answersWith())
    expect(result.scores.map((s) => s.score)).toEqual(AREAS.map(() => 0))
    expect(result.verdict).toBe('unlikely')
    expect(ranking(result)).toEqual(AREAS.map((a) => a.id))
  })

  it('2: all three skill questions flagged, nothing else', () => {
    const result = evaluate(answersWith({ flag: idsIn('skill') }))
    expect(scoreOf(result, 'skill')).toBe(100)
    expect(ranking(result)[0]).toBe('skill')
    expect(result.verdict).toBe('likely')
  })

  it('3: only skill-3 flagged, all consequences flagged', () => {
    const result = evaluate(answersWith({ flag: ['skill-3', ...idsIn('consequences')] }))
    expect(scoreOf(result, 'skill')).toBe(33)
    expect(scoreOf(result, 'consequences')).toBe(100)
    expect(ranking(result)[0]).toBe('consequences')
    expect(result.verdict).toBe('partly')
    expect(result.downgraded).toBe(false)
  })

  it('4: skill-1 answered Yes, skill-2 and skill-3 flagged, nothing else', () => {
    const result = evaluate(answersWith({ flag: ['skill-2', 'skill-3'] }))
    expect(result.flagged).toEqual(['skill-2', 'skill-3'])
    expect(scoreOf(result, 'skill')).toBe(67)
    expect(ranking(result)[0]).toBe('skill')
    expect(result.verdict).toBe('partly')
    expect(result.downgraded).toBe(true)
    expect(explainVerdict(result)).toContain('done this correctly before')
  })

  it('5: all three feedback questions Unsure', () => {
    const result = evaluate(answersWith({ unsure: idsIn('feedback') }))
    expect(scoreOf(result, 'feedback')).toBe(50)
    expect(result.findOut).toEqual(idsIn('feedback'))
  })

  it('6: expectations and skill both at 67', () => {
    const result = evaluate(answersWith({ flag: ['expectations-1', 'expectations-2', 'skill-2', 'skill-3'] }))
    expect(scoreOf(result, 'expectations')).toBe(67)
    expect(scoreOf(result, 'skill')).toBe(67)
    expect(ranking(result)[0]).toBe('expectations')
    expect(result.verdict).toBe('partly')
  })

  it('7: only 12 questions answered', () => {
    // The third of each area is left blank, so only the number of blanks can stop the verdict.
    const blank = AREAS.map((a) => idsIn(a.id)[2]!)
    const answers = answersWith({ blank })
    const result = evaluate(answers)
    expect(answers).toHaveLength(12)
    expect(result.unansweredAreas).toEqual([])
    expect(result.verdict).toBe('incomplete')
    expect(result.unanswered).toEqual(blank)
  })

  it('8: one flagged question of weight 2 and two unflagged of weight 1', () => {
    const questions = QUESTIONS.map((q) => (q.id === 'expectations-1' ? { ...q, weight: 2 } : q))
    const result = evaluate(answersWith({ flag: ['expectations-1'] }, questions), questions)
    expect(scoreOf(result, 'expectations')).toBe(50)
  })

  it('9: resources-3 flagged', () => {
    const step = SUGGESTIONS.find((s) => s.id === 'resources-step')!.text
    const suggested = (flag: string[]) => suggestFor('resources', evaluate(answersWith({ flag })).flagged)
    expect(suggested(['resources-3'])).toContain(step)
    expect(suggested(['resources-1', 'resources-2'])).not.toContain(step)
  })

  it('10: a question added to the data', () => {
    const added: Question = { id: 'skill-4', area: 'skill', flagWhen: 'no', weight: 1, text: 'Added?' }
    const questions = [...QUESTIONS, added]
    const answers = answersWith({ flag: ['skill-4'] }, questions)
    expect(scoreOf(evaluate(answers), 'skill')).toBe(0)
    expect(scoreOf(evaluate(answers, questions), 'skill')).toBe(25)

    const old = answersWith()
    expect(evaluate(old).unanswered).toEqual([])
    expect(evaluate(old, questions).unanswered).toEqual(['skill-4'])
  })
})

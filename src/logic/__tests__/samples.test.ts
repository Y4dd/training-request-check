import { describe, expect, it } from 'vitest'
import { SAMPLES } from '../../data/samples'
import { FALLBACK_SUGGESTION, SUGGESTIONS } from '../../data/suggestions'
import type { Area } from '../../types'
import { suggestFor, topAreas } from '../suggest'
import { evaluate } from '../verdict'

const text = (id: string) => SUGGESTIONS.find((s) => s.id === id)!.text

function run(id: string) {
  const sample = SAMPLES.find((s) => s.check.request.id === id)!
  const result = evaluate(sample.check.answers)
  expect(result.verdict).toBe(sample.expected)
  expect(result.downgraded).toBe(false)
  return {
    result,
    ranking: result.scores.map((s) => [s.area, s.score, s.flagged]),
    suggestions: topAreas(result).map((s): [Area, string[]] => [s.area, suggestFor(s.area, result.flagged)]),
  }
}

describe('sample requests', () => {
  it('pick check: the worked example', () => {
    const { result, ranking, suggestions } = run('sample-pick-check')
    expect(result.verdict).toBe('unlikely')
    expect(ranking).toEqual([
      ['consequences', 100, true],
      ['feedback', 83, true],
      ['resources', 33, true],
      ['expectations', 0, false],
      ['skill', 0, false],
      ['capacity', 0, false],
    ])
    expect(suggestions).toEqual([
      ['consequences', [text('consequences-shortcut'), text('consequences-notice')]],
      ['feedback', [text('feedback-own'), text('feedback-count')]],
      ['resources', [text('resources-gap'), text('resources-step')]],
    ])
    expect(result.findOut).toEqual(['feedback-3'])
  })

  it('refunds: training likely helps', () => {
    const { result, ranking, suggestions } = run('sample-refunds')
    expect(result.verdict).toBe('likely')
    expect(ranking).toEqual([
      ['skill', 67, true],
      ['expectations', 33, true],
      ['feedback', 17, false],
      ['resources', 0, false],
      ['consequences', 0, false],
      ['capacity', 0, false],
    ])
    expect(suggestions).toEqual([
      ['skill', [text('skill-train')]],
      ['expectations', [text('expectations-standard')]],
    ])
    expect(suggestions.flatMap(([, lines]) => lines)).not.toContain(FALLBACK_SUGGESTION)
  })

  it('incident form: training may be part of it', () => {
    const { result, ranking, suggestions } = run('sample-incident-form')
    expect(result.verdict).toBe('partly')
    expect(result.flagged).toContain('skill-3')
    expect(ranking).toEqual([
      ['resources', 100, true],
      ['skill', 33, true],
      ['consequences', 17, false],
      ['expectations', 0, false],
      ['feedback', 0, false],
      ['capacity', 0, false],
    ])
    expect(suggestions).toEqual([
      ['resources', [text('resources-gap'), text('resources-step')]],
      ['skill', [text('skill-refresh')]],
    ])
  })
})

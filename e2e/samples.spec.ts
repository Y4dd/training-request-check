import { expect, test } from '@playwright/test'
import { loadSamples } from './helpers'

/* The specification's table and worked example, written out, with the change in PLAN.md, gap 19. */

const SUGGESTION = {
  standard: 'Write the standard down, with one example of good work.',
  priority: 'Have the manager state the priority and what can give way for it.',
  ownResult: 'Give each person their own result, weekly or sooner.',
  count: 'Use a simple count or checklist the person can see for themselves.',
  gap: 'Fix the tool, form or information gap before anything else.',
  step: 'Remove or shorten the step that makes the right way slower.',
  shortcut: 'Find what the person gains from the shortcut, then remove it or outweigh it.',
  notice: 'Have a supervisor notice and acknowledge correct work.',
  train: 'Train, with practice and a check against a standard.',
  refresh: 'Use a job aid or short refresher practice in place of a full course.',
}

type Row = [area: string, score: number, flagged: boolean]

const SAMPLES: { title: string; verdict: string; ranking: Row[]; suggestions: string[] }[] = [
  {
    title: 'Warehouse staff skip the pick check',
    verdict: 'Training is unlikely to fix this',
    ranking: [
      ['Consequences', 100, true],
      ['Feedback', 83, true],
      ['Resources', 33, true],
      ['Expectations', 0, false],
      ['Skill', 0, false],
      ['Capacity', 0, false],
    ],
    suggestions: [SUGGESTION.shortcut, SUGGESTION.notice, SUGGESTION.ownResult, SUGGESTION.count, SUGGESTION.step],
  },
  {
    title: 'New returns clerks process refunds wrongly',
    verdict: 'Training likely helps',
    ranking: [
      ['Skill', 67, true],
      ['Expectations', 33, true],
      ['Feedback', 17, false],
      ['Resources', 0, false],
      ['Consequences', 0, false],
      ['Capacity', 0, false],
    ],
    suggestions: [SUGGESTION.train, SUGGESTION.standard],
  },
  {
    title: 'Supervisors avoid the new incident report form',
    verdict: 'Training may be part of it',
    ranking: [
      ['Resources', 100, true],
      ['Skill', 33, true],
      ['Consequences', 17, false],
      ['Expectations', 0, false],
      ['Feedback', 0, false],
      ['Capacity', 0, false],
    ],
    suggestions: [SUGGESTION.gap, SUGGESTION.step, SUGGESTION.refresh],
  },
]

test('the samples show the verdicts, rankings and suggestions of the specification', async ({ page }) => {
  await loadSamples(page)
  for (const sample of SAMPLES) {
    await page.goto('/#/')
    await page.getByRole('link', { name: sample.title }).click()
    await expect(page.getByRole('heading', { level: 1, name: sample.title })).toBeVisible()

    const sign = page.getByRole('region', { name: sample.verdict })
    await expect(sign.getByRole('listitem')).toHaveText(
      // A row's name is also the way to its answers, which a screen reader is told in words.
      sample.ranking.map(([area, score, flagged], i) => new RegExp(`^${i + 1}${area}(: see the answers)?${flagged ? 'Flagged' : 'Not flagged'}${score} out of 100$`)),
    )
    // Every suggestion on the page, in order, wherever the page puts them.
    const any = new RegExp(`^(${Object.values(SUGGESTION).join('|').replaceAll('.', '\\.')})$`)
    await expect(page.getByRole('main').getByText(any)).toHaveText(sample.suggestions)
  }
})

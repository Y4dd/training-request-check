import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

export async function loadSamples(page: Page) {
  await page.goto('/#/')
  await page.getByRole('button', { name: 'Load sample requests' }).click()
}

export async function importChecks(page: Page, contents: string) {
  await page.goto('/#/settings')
  await page.getByLabel('Import requests').setInputFiles({ name: 'requests.json', mimeType: 'application/json', buffer: Buffer.from(contents) })
}

export async function createRequest(page: Page, title: string, more: Record<string, string> = {}) {
  await page.goto('/#/new')
  const values = { Title: title, 'Role affected': 'Clerks', 'What should people be doing?': 'Do it', 'What is happening now?': 'They do not', ...more }
  for (const [label, value] of Object.entries(values)) await page.getByRole('textbox', { name: label }).fill(value)
  await page.getByRole('button', { name: 'Continue to the questions' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Expectations' })).toBeVisible()
}

export async function exportFile(page: Page): Promise<{ checks: { request: { id: string; title: string } }[] }> {
  await page.goto('/#/settings')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export requests' }).click()])
  return JSON.parse(readFileSync(await download.path(), 'utf8'))
}

/** A request with as much on the summary as one can reasonably hold: long answers, three top areas, eight Unsure. */
export function heavyFile(length = 500): string {
  const long = (opening: string) =>
    `${opening} ${'The night shift handles returns differently from the day shift and nobody has written it down. '.repeat(8)}`.slice(0, length)
  const at = '2026-12-01T09:00:00.000Z'
  const answers = (area: string, ...values: string[]) => values.map((value, i) => ({ questionId: `${area}-${i + 1}`, value }))
  return JSON.stringify({
    app: 'training-request-check',
    schemaVersion: 1,
    checks: [
      {
        questionSetVersion: '0.1',
        request: {
          id: 'heavy',
          title: 'Returns clerks on every shift keep choosing the wrong refund type and skipping the restocking rule when the queue is long',
          requester: 'Marcus Oyelaran',
          requesterRole: 'Customer service manager for the northern region',
          affectedRole: 'Returns clerks on all shifts, including agency staff',
          headcount: 140,
          desired: long('Choose the right refund type and close the case in one pass.'),
          current: long('Clerks pick the wrong type and a senior clerk redoes the case.'),
          evidence: long('Of 140 refunds in November, 51 were reopened.'),
          cost: long('Around 12 hours a week of a senior clerk’s time.'),
          tried: long('New clerks sat beside an experienced one for a day.'),
          createdAt: at,
          updatedAt: at,
        },
        answers: [
          ...answers('expectations', 'unsure', 'unsure', 'unsure'),
          ...answers('feedback', 'unsure', 'unsure', 'unsure'),
          ...answers('resources', 'unsure', 'unsure', 'yes'),
          ...answers('consequences', 'no', 'yes', 'yes'),
          ...answers('skill', 'no', 'no', 'no'),
          ...answers('capacity', 'yes', 'no', 'yes'),
        ],
      },
    ],
  })
}

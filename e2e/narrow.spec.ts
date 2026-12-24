import { expect, test } from '@playwright/test'
import { heavyFile, importChecks, loadSamples } from './helpers'

test.use({ viewport: { width: 320, height: 700 } })

test('no screen scrolls sideways at 320 wide', async ({ page }) => {
  await loadSamples(page)
  await importChecks(page, heavyFile())
  await expect(page.getByRole('status').filter({ hasText: 'Added 1.' })).toBeVisible()

  const questions = ['expectations', 'feedback', 'resources', 'consequences', 'skill', 'capacity'].map((a) => `check/heavy/questions/${a}`)
  for (const path of ['', 'new', 'check/heavy/request', ...questions, 'check/heavy/result', 'check/heavy/summary', 'how', 'settings', 'nowhere']) {
    await page.goto(`/#/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect.soft(over, `#/${path} scrolls sideways`).toBeLessThanOrEqual(0)
  }
})

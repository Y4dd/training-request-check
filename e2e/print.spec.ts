import { expect, test, type Page } from '@playwright/test'
import { heavyFile, importChecks, loadSamples } from './helpers'

/** Counted in the file itself: one object of type Page per sheet. */
const pages = (pdf: Buffer) => pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length

async function expectOnePage(page: Page) {
  await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const format of ['Letter', 'A4'] as const) expect.soft(pages(await page.pdf({ format })), format).toBe(1)
  // US Letter as Safari sees it: scaled to the sheet's width, so shorter.
  expect.soft(pages(await page.pdf({ width: '794px', height: '1027px' })), 'Safari, Letter').toBe(1)
}

test('the warehouse summary prints on one page', async ({ page }) => {
  await loadSamples(page)
  await page.getByRole('link', { name: 'Warehouse staff skip the pick check' }).click()
  await page.getByRole('navigation', { name: 'This request' }).getByRole('link', { name: 'Summary' }).click()
  await expectOnePage(page)
})

test('a summary just too long for the sheet never prints a blank page', async ({ page }) => {
  // The write-up says so, and Letter is still enough once the page brings the margins.
  await importChecks(page, heavyFile(538))
  await expect(page.getByRole('status').filter({ hasText: 'Added 1.' })).toBeVisible()
  await page.goto('/#/check/heavy/summary')
  await expect(page.getByText('This may need a second page')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  expect(pages(await page.pdf({ format: 'Letter' }))).toBe(1)
})

test('a heavy summary prints on one page', async ({ page }) => {
  await importChecks(page, heavyFile())
  await expect(page.getByRole('status').filter({ hasText: 'Added 1.' })).toBeVisible()
  await page.goto('/#/check/heavy/summary')
  // As heavy as intended: three areas to try and eight things to find out.
  await expect(page.getByRole('main').getByRole('heading', { level: 3 })).toHaveCount(3)
  await expect(page.getByRole('heading', { name: 'Find out' }).locator('..').getByRole('listitem')).toHaveCount(8)
  await expectOnePage(page)
})

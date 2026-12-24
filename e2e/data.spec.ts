import { expect, test, type Page } from '@playwright/test'
import { createRequest, exportFile, importChecks, loadSamples } from './helpers'

const AWKWARD = 'She said "it\'s fine" \\ <b>no</b>\nsecond line\n\n  indented, with 🚚✅ and café'

test('export, clear and import give the same requests back; a damaged file changes nothing', async ({ page }) => {
  await loadSamples(page)
  await createRequest(page, 'Quotes “and” \'marks\' 🚚', { 'What is happening now?': AWKWARD, 'What has been tried?': AWKWARD })
  await page.getByRole('radio', { name: 'Unsure' }).first().check()
  await page.getByRole('textbox', { name: /What do you need to find out/ }).fill(AWKWARD)

  const before = await exportFile(page)
  expect(before.checks).toHaveLength(4)

  await page.getByRole('button', { name: 'Clear all data' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete 4 requests' }).click()
  await expect(page.getByRole('button', { name: 'Export requests' })).toBeDisabled()

  await importChecks(page, JSON.stringify(before))
  await expect(page.getByRole('main').getByRole('status').filter({ hasText: 'Added 4.' })).toBeVisible()
  expect((await exportFile(page)).checks).toEqual(before.checks)

  await importChecks(page, JSON.stringify(before).slice(0, -40))
  await expect(page.getByRole('status').filter({ hasText: 'This is not a JSON file, or part of it is missing.' })).toBeVisible()
  expect((await exportFile(page)).checks).toEqual(before.checks)
})

test('damaged data with no readable request can still be removed', async ({ page }) => {
  await page.goto('/#/new')
  await page.getByRole('textbox', { name: 'Title' }).fill('Half written')
  await page.evaluate(() => {
    localStorage.setItem('training-request-check', '{damaged')
    localStorage.setItem('training-request-check:backup:1', '{older damage')
  })
  await page.goto('/#/settings')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Export requests' })).toBeDisabled()

  await page.getByRole('button', { name: 'Clear all data' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete everything' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Everything was removed.' })).toBeFocused()
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0, 0])
})

test('delete and undo give the request back exactly', async ({ page }) => {
  await loadSamples(page)
  const byId = async () => (await exportFile(page)).checks.toSorted((a, b) => a.request.id.localeCompare(b.request.id))
  const before = await byId()

  await page.goto('/#/')
  await page.getByRole('button', { name: 'Delete “Warehouse staff skip the pick check”' }).click()
  await expect(page.getByRole('link', { name: 'Warehouse staff skip the pick check' })).toBeHidden()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('link', { name: 'Warehouse staff skip the pick check' })).toBeFocused()

  expect(await byId()).toEqual(before)
})

test('two deleted requests can both be brought back', async ({ page }) => {
  await loadSamples(page)
  await page.getByRole('button', { name: /^Delete “/ }).first().click()
  await page.getByRole('button', { name: /^Delete “/ }).first().click()
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(2)
  await page.getByRole('button', { name: 'Undo' }).first().click()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('button', { name: /^Delete “/ })).toHaveCount(3)
})

test('two tabs each keep the other’s new request', async ({ context, page }) => {
  const other = await context.newPage()
  await page.goto('/')
  await other.goto('/')
  await createRequest(page, 'From the first tab')
  await createRequest(other, 'From the second tab')

  const both = async (tab: Page) => {
    await tab.goto('/#/')
    for (const name of ['From the first tab', 'From the second tab']) await expect(tab.getByRole('link', { name })).toBeVisible()
  }
  await both(page)
  await both(other)
})

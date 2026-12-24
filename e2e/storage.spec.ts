import { expect, test, type Page } from '@playwright/test'
import { QUESTIONS } from '../src/data/questions'
import { createRequest, loadSamples } from './helpers'

const KEY = 'training-request-check'
const list = (page: Page) => page.evaluate((key) => localStorage.getItem(key), KEY)
const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const field = (page: Page, name: string) => page.getByRole('textbox', { name })

test('damaged data: the good requests stay, and the damaged text is kept', async ({ page }) => {
  await loadSamples(page)
  const damaged = (await list(page))!.replace('"Order pickers"', '7')
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [KEY, damaged])
  await page.reload()
  await expect(page.getByRole('status').filter({ hasText: 'damaged and cannot be opened' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'New returns clerks process refunds wrongly' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Warehouse staff skip the pick check' })).toBeHidden()

  await createRequest(page, 'Written afterwards')
  expect(await page.evaluate(() => Object.values(localStorage))).toContain(damaged)
})

test('data from a newer version: nothing is overwritten, and a half-written form survives the reload', async ({ context, page }) => {
  await loadSamples(page)
  await page.goto('/#/check/sample-pick-check/questions/feedback')
  await expect(heading(page)).toHaveText('Feedback')
  const newer = '{"schemaVersion":99,"requests":{}}'
  const other = await context.newPage()
  await other.goto('/')
  await other.evaluate(([key, text]) => localStorage.setItem(key!, text!), [KEY, newer])

  await expect(page.getByRole('alert')).toContainText('This page is out of date')
  await expect(page.getByRole('radio').first()).toBeDisabled()
  await expect(field(page, 'What makes you say that?').first()).toHaveValue('Packing fixes the errors and nobody tells the picker.')

  await page.goto('/#/new')
  await field(page, 'Title').fill('Half written')
  await expect(page.getByRole('button', { name: 'Continue to the questions' })).toBeDisabled()
  await page.reload()
  await expect(field(page, 'Title')).toHaveValue('Half written')
  expect(await list(page)).toBe(newer)
})

test('storage blocked: a whole request still works for the visit', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['localStorage', 'sessionStorage'])
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException('Denied', 'SecurityError')
        },
      })
  })
  await createRequest(page, 'Only in memory')
  await expect(page.getByRole('alert')).toContainText('does not let this site save anything')
  await page.getByRole('radio', { name: 'Unsure' }).first().check()
  await field(page, 'What do you need to find out').fill('Ask the lead')
  await page.getByRole('link', { name: 'Requests', exact: true }).click()
  await expect(page.getByText(`1 of ${QUESTIONS.length} answered`)).toBeVisible()
  await page.getByRole('link', { name: 'Only in memory' }).click()
  await expect(field(page, 'What do you need to find out')).toHaveValue('Ask the lead')
})

test('storage full: what was typed stays, and deleting a request saves it', async ({ page }) => {
  await loadSamples(page)
  // Another app on this address takes all the room there is.
  await page.evaluate(() => {
    let all = ''
    for (let size = 2 ** 23; size >= 1; size /= 2)
      try {
        localStorage.setItem('another-app', all + 'x'.repeat(size))
        all += 'x'.repeat(size)
      } catch {
        // Too much: try half.
      }
  })
  await page.goto('/#/check/sample-pick-check/questions/skill')
  await page.getByRole('group').nth(1).getByRole('button', { name: 'Add a note' }).click()
  await page.keyboard.type('Typed with no room left')
  await expect(page.getByRole('alert')).toContainText('no room left')
  await expect(field(page, 'What makes you say that? Could they')).toHaveValue('Typed with no room left')

  await page.goto('/#/')
  await page.getByRole('button', { name: 'Delete “New returns clerks process refunds wrongly”' }).click()
  await expect(page.getByRole('alert')).toBeHidden()
  await page.goto('/#/check/sample-pick-check/questions/skill')
  await page.reload()
  await expect(field(page, 'What makes you say that? Could they')).toHaveValue('Typed with no room left')
})

test('the same form in two tabs: each keeps the other’s edits', async ({ context, page }) => {
  await loadSamples(page)
  const other = await context.newPage()
  for (const tab of [page, other]) {
    await tab.goto('/#/check/sample-pick-check/request')
    await expect(heading(tab)).toHaveText('Edit the request')
  }
  await field(page, 'What does the gap cost?').fill('From the first tab')
  await field(other, 'Title').fill('From the second tab')
  await other.getByRole('button', { name: 'Save the changes' }).click()
  await expect(field(page, 'Title')).toHaveValue('From the second tab')
  await page.getByRole('button', { name: 'Save the changes' }).click()
  await expect(heading(page)).toHaveText('From the second tab')

  await other.goto('/#/check/sample-pick-check/request')
  await expect(field(other, 'Title')).toHaveValue('From the second tab')
  await expect(field(other, 'What does the gap cost?')).toHaveValue('From the first tab')
})

test('Back after creating a request opens that request, with a half-made edit still in it', async ({ page }) => {
  await createRequest(page, 'Just created')
  await page.goBack()
  await expect(heading(page)).toHaveText('Edit the request')
  await expect(field(page, 'Title')).toHaveValue('Just created')
  await field(page, 'Title').fill('Half edited')
  await page.goForward()
  await expect(heading(page)).toHaveText('Expectations')
  await page.goBack()
  await expect(field(page, 'Title')).toHaveValue('Half edited')
  await page.getByRole('button', { name: 'Discard the changes' }).click()
  await expect(field(page, 'Title')).toHaveValue('Just created')
  await page.goto('/#/')
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1)
})

test('an edit that is not saved: the summary says so, and closing the tab asks first', async ({ page }) => {
  const notice = page.getByText('You changed this request and did not save it.')
  await loadSamples(page)
  await page.goto('/#/check/sample-pick-check/request')
  const title = await field(page, 'Title').inputValue()
  await field(page, 'Title').fill('Changed')
  await page.getByRole('link', { name: 'Summary', exact: true }).click()
  await expect(heading(page)).toHaveText(title)
  await expect(notice).toBeVisible()

  await page.getByRole('link', { name: 'Go back to the changes' }).click()
  await expect(field(page, 'Title')).toHaveValue('Changed')
  const asked = page.waitForEvent('dialog')
  const closing = page.close({ runBeforeUnload: true })
  const dialog = await asked
  expect(dialog.type()).toBe('beforeunload')
  await dialog.dismiss()
  await closing

  // Typing the saved words again leaves nothing to save.
  await field(page, 'Title').fill(title)
  await page.getByRole('link', { name: 'Summary', exact: true }).click()
  await expect(heading(page)).toHaveText(title)
  await expect(notice).toBeHidden()
})

import { expect, test, type Page } from '@playwright/test'
import { AREAS, QUESTIONS } from '../src/data/questions'
import { createRequest } from './helpers'

const total = QUESTIONS.length
const inSkill = QUESTIONS.filter((q) => q.area === 'skill').length

const next = (page: Page) => page.getByRole('link', { name: /^(Next: |See the result)/ })

/** Where each question and the link to the next page start, from the top of the page. */
const tops = async (page: Page) =>
  Promise.all([...(await page.getByRole('group').all()), next(page)].map((l) => l.evaluate((e) => Math.round(e.getBoundingClientRect().top + window.scrollY))))

for (const width of [1280, 390])
  test(`Yes and No never move the next question, at ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await createRequest(page, 'Steady')
    for (const { name } of AREAS) {
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
      await page.evaluate(() => document.fonts.ready)
      const before = await tops(page)
      expect(before.length).toBeGreaterThan(2)
      const questions = page.getByRole('group')
      for (let i = 0; i < (await questions.count()); i++) {
        await questions.nth(i).getByRole('radio', { name: i % 2 ? 'Yes' : 'No' }).check()
        expect(await tops(page)).toEqual(before)
      }
      await next(page).click()
    }
  })

test('with every question answered, the result is one click from any area', async ({ page }) => {
  const result = page.getByRole('link', { name: 'See the result' })
  await createRequest(page, 'All answered')
  for (const { name } of AREAS) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    if (name !== AREAS.at(-1)!.name) await expect(result).toHaveCount(0)
    for (const question of await page.getByRole('group').all()) await question.getByRole('radio', { name: 'No' }).check()
    await expect(next(page)).toHaveCount(1)
    if (name !== AREAS.at(-1)!.name) await next(page).click()
  }

  await page.getByRole('navigation', { name: 'Areas' }).getByRole('link', { name: AREAS[0]!.name }).click()
  const onward = page.getByRole('link', { name: `Next: ${AREAS[1]!.name}` })
  const first = page.getByRole('group').first()
  await first.getByRole('button', { name: 'Clear answer' }).click()
  await expect(result).toHaveCount(0)
  await expect(onward).toHaveClass(/btn-go/)
  await first.getByRole('radio', { name: 'Unsure' }).check()
  await expect(onward).not.toHaveClass(/btn-go/)
  await result.click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('All answered')
})

test('a note opens on demand, stays when the answer changes, and goes with the answer', async ({ page }) => {
  await createRequest(page, 'Notes')
  const first = page.getByRole('group').first()
  await first.getByRole('radio', { name: 'Yes' }).check()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await first.getByRole('button', { name: 'Add a note' }).click()
  await expect(page.getByRole('textbox', { name: 'What makes you say that?' })).toBeFocused()
  await page.keyboard.type('Seen on the floor')
  await first.getByRole('radio', { name: 'Unsure' }).check()
  await expect(page.getByRole('textbox', { name: 'What do you need to find out' })).toHaveValue('Seen on the floor')
  await first.getByRole('button', { name: 'Clear answer and note' }).click()
  await expect(page.getByRole('textbox')).toHaveCount(0)
  await expect(page.getByText(`0 of ${total} answered`)).toBeVisible()
})

test('on a phone the first question is on the screen, and every area is one button away', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  // The worst case: both reminders above the questions are too long and are cut.
  const long = 'Everyone on the night shift, with the agency staff and the drivers. '.repeat(4)
  await createRequest(page, 'Long', { 'Role affected': long, 'What should people be doing?': long })
  for (const { name } of AREAS) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await page.evaluate(() => document.fonts.ready)
    await expect(page.getByRole('button', { name: 'Show all' })).toHaveCount(2)
    expect.soft((await tops(page))[0], name).toBeLessThan(844 * 0.6)
    if (name !== AREAS.at(-1)!.name) await next(page).click()
  }
  const areas = page.getByRole('navigation', { name: 'Areas' })
  await expect(areas).toBeHidden()
  await page.getByRole('button', { name: 'All areas' }).click()
  await expect(areas.getByRole('link', { name: AREAS.at(-1)!.name })).toHaveAttribute('aria-current', 'page')
  await areas.getByRole('link', { name: 'Feedback' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Feedback')
  await expect(areas).toBeHidden()
})

// Acceptance test 10. The question joins the built data on its way to the browser, as an edit to questions.ts would.
test('one more question needs no code change', async ({ page }) => {
  let added = false
  await page.route('**/assets/*.js', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(/\{id:.skill-3.,area:/, (found) => {
      added = true
      return `{id:"skill-4",area:"skill",flagWhen:"no",weight:1,text:"Would they ask for help?"},${found}`
    })
    await route.fulfill({ response, body })
  })
  await page.goto('/')
  expect(added).toBe(true)
  await expect(page.getByText(`answer ${total + 1} questions`)).toBeVisible()
  await createRequest(page, 'One more')
  await page.getByRole('navigation', { name: 'Areas' }).getByRole('link', { name: `Skill 0 of ${inSkill + 1}` }).click()
  await page.getByRole('group', { name: 'Would they ask for help?' }).getByRole('radio', { name: 'No' }).check()
  await expect(page.getByText(`1 of ${total + 1} answered`)).toBeVisible()
  await page.getByRole('navigation', { name: 'This request' }).getByRole('link', { name: 'Result' }).click()
  await expect(page.getByText('Would they ask for help?')).toBeVisible()
  await page.goto('/#/')
  await expect(page.getByText(`1 of ${total + 1} answered`)).toBeVisible()
  await page.goto('/#/how')
  await expect(page.getByText('Would they ask for help?')).toBeVisible()
})

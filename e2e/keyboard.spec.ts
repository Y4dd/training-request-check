import { expect, test, type Locator, type Page } from '@playwright/test'

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((el) => el === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Tab never reached ${target}`)
}

/** The list item holding the nth question, with its note box. */
const answered = (page: Page, n: number) =>
  page.getByRole('main').getByRole('listitem').filter({ has: page.getByRole('group') }).nth(n)

async function press(page: Page, target: Locator) {
  await tabTo(page, target)
  await page.keyboard.press('Enter')
}

/** The new screen is up and its heading has focus. */
async function onScreen(page: Page, heading: string) {
  const h1 = page.getByRole('heading', { level: 1 })
  await expect(h1).toHaveText(heading)
  await expect(h1).toBeFocused()
}

const TITLE = 'Drivers miss the vehicle check'
const FIELDS = {
  Title: TITLE,
  'Who is asking?': 'Sam Okafor',
  'Their role': 'Depot manager',
  'Role affected': 'Delivery drivers',
  'Number of people': '24',
  'What should people be doing?': 'Walk round the van before leaving.',
  'What is happening now?': 'They get in and drive.',
  'How do you know?': 'Defect reports arrive after the round.',
  'What does the gap cost?': 'Two vans off the road last month.',
  'What has been tried?': 'A poster.',
}
const AREAS = ['Expectations', 'Feedback', 'Resources', 'Consequences', 'Skill', 'Capacity']
const FIRST_NOTE = 'The team leader says so.'
const UNSURE_NOTE = 'Ask the transport clerk whether drivers see their own defects.'

test('a whole check by keyboard alone, saved and reopened, with nothing sent elsewhere', async ({ context, baseURL }) => {
  const elsewhere: string[] = []
  const watch = (url: string) => {
    if (!url.startsWith('data:') && !url.startsWith('blob:') && new URL(url).host !== new URL(baseURL!).host) elsewhere.push(url)
  }
  context.on('request', (request) => watch(request.url()))
  context.on('page', (p) => p.on('websocket', (socket) => watch(socket.url())))

  let page = await context.newPage()
  await page.goto('/')
  await press(page, page.getByRole('link', { name: 'New request' }))
  await onScreen(page, 'New request')

  // An empty form is refused: focus lands on the first thing to put right.
  await press(page, page.getByRole('button', { name: 'Continue to the questions' }))
  const title = page.getByRole('textbox', { name: 'Title' })
  await expect(title).toBeFocused()
  await expect(title).toHaveAttribute('aria-invalid', 'true')
  await expect(title).toHaveAccessibleDescription(/Give the request a short name\./)
  await page.keyboard.type(FIELDS.Title)
  await expect(title).toHaveAttribute('aria-invalid', 'false')
  for (const [label, value] of Object.entries(FIELDS).slice(1)) {
    await tabTo(page, page.getByRole('textbox', { name: label }))
    await page.keyboard.type(value)
  }
  await press(page, page.getByRole('button', { name: 'Continue to the questions' }))

  // Yes to everything, except the last feedback question, which is Unsure.
  const questions = page.getByRole('main').getByRole('listitem').getByRole('group')
  for (const [a, area] of AREAS.entries()) {
    await onScreen(page, area)
    const count = await questions.count()
    expect(count).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      const group = questions.nth(i)
      const unsure = area === 'Feedback' && i === count - 1
      await tabTo(page, group.getByRole('radio', { name: 'Yes' }))
      if (unsure) {
        await page.keyboard.press('ArrowRight')
        await page.keyboard.press('ArrowRight')
      } else await page.keyboard.press('Space')
      await expect(group.getByRole('radio', { name: unsure ? 'Unsure' : 'Yes' })).toBeChecked()
      if (unsure || (a === 0 && i === 0)) {
        // Unsure asks for a note at once; any other answer offers one.
        if (!unsure) await press(page, answered(page, i).getByRole('button', { name: /Add a note/ }))
        await tabTo(page, answered(page, i).getByRole('textbox'))
        await page.keyboard.type(unsure ? UNSURE_NOTE : FIRST_NOTE)
      }
    }
    const next = AREAS[a + 1]
    await press(page, page.getByRole('link', { name: next ? `Next: ${next}` : 'See the result' }))
  }

  await onScreen(page, TITLE)
  await expect(page.getByRole('region', { name: 'Training is unlikely to fix this' })).toBeVisible()
  await press(page, page.getByRole('navigation', { name: 'This request' }).getByRole('link', { name: 'Summary' }))
  await onScreen(page, TITLE)
  await expect(page.getByRole('button', { name: 'Print or save as PDF' })).toBeVisible()

  await page.close()
  page = await context.newPage()
  await page.goto('/')
  await press(page, page.getByRole('main').getByRole('link', { name: TITLE }))
  await onScreen(page, TITLE)

  const steps = page.getByRole('navigation', { name: 'This request' })
  await press(page, steps.getByRole('link', { name: 'Request' }))
  await onScreen(page, 'Edit the request')
  for (const [label, value] of Object.entries(FIELDS)) await expect(page.getByRole('textbox', { name: label })).toHaveValue(value)

  await press(page, steps.getByRole('link', { name: 'Questions' }))
  for (const [a, area] of AREAS.entries()) {
    await onScreen(page, area)
    const groups = page.getByRole('main').getByRole('listitem').getByRole('group')
    const count = await groups.count()
    for (let i = 0; i < count; i++) {
      const unsure = area === 'Feedback' && i === count - 1
      await expect(groups.nth(i).getByRole('radio', { name: unsure ? 'Unsure' : 'Yes' })).toBeChecked()
      const note = answered(page, i).getByRole('textbox')
      if (unsure) await expect(note).toHaveValue(UNSURE_NOTE)
      else if (a === 0 && i === 0) await expect(note).toHaveValue(FIRST_NOTE)
      else await expect(note).toHaveCount(0)
    }
    const next = AREAS[a + 1]
    if (next) await press(page, page.getByRole('link', { name: `Next: ${next}` }))
  }

  expect(elsewhere).toEqual([])
})

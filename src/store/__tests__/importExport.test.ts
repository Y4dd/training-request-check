import { afterEach, describe, expect, it, vi } from 'vitest'
import { SAMPLES } from '../../data/samples'
import type { Check } from '../../types'
import { exportFile, parseImport } from '../importExport'

const samples = SAMPLES.map((s) => s.check)

const plain: Check = {
  questionSetVersion: '0.1',
  request: {
    id: 'plain',
    title: 'They say "we need training" 🚚',
    affectedRole: ' Drivers\t',
    desired: 'Line one\nLine two\r\n\\ and </script>',
    current: '“Nobody” does it — né 👩‍🏭',
    createdAt: '2026-12-02T08:00:00.000Z',
    updatedAt: '2026-12-02T08:00:00.000Z',
  },
  answers: [],
}

/** An export of one good check, changed by hand before it is read. */
function damaged(change: (check: any, file: any) => void) {
  const file = JSON.parse(exportFile([samples[0]!, plain]).text)
  change(file.checks[1], file)
  return parseImport(JSON.stringify(file))
}

afterEach(() => vi.useRealTimers())

describe('exportFile', () => {
  it('is named with the date on the person’s own clock', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 3, 23, 30) })
    const { name, text } = exportFile([])
    expect(name).toBe('training-requests-2026-12-03.json')
    expect(JSON.parse(text)).toEqual({
      app: 'training-request-check',
      schemaVersion: 1,
      exportedAt: new Date(2026, 11, 3, 23, 30).toISOString(),
      checks: [],
    })
    expect(text).toContain('\n  ')
  })
})

describe('parseImport', () => {
  it('gives back exactly what was exported', () => {
    const all = [...samples, plain]
    const read = parseImport(exportFile(all).text)
    expect(read).toStrictEqual({ ok: true, checks: all })
  })

  it.each(['', 'hello', '{"app":"training-request-check","checks":['])('says when it is not JSON: %j', (text) => {
    expect(parseImport(text)).toEqual({ ok: false, reason: expect.stringContaining('not a JSON file') })
  })

  it.each(['null', '[]', '3', '{}', '{"app":"other","schemaVersion":1,"checks":[]}'])('says when it is not ours: %s', (text) => {
    expect(parseImport(text)).toEqual({ ok: false, reason: expect.stringContaining('not exported from this app') })
  })

  it('says when a newer version made it, whatever its shape', () => {
    const text = '{"app":"training-request-check","schemaVersion":2,"requests":{}}'
    expect(parseImport(text)).toEqual({ ok: false, reason: expect.stringContaining('newer version') })
  })

  it('says when there is no list of requests', () => {
    expect(damaged((_, file) => delete file.checks)).toEqual({ ok: false, reason: expect.stringContaining('list of requests') })
  })

  it.each<[string, (check: any) => void]>([
    ['a required field missing', (c) => delete c.request.desired],
    ['a required field of the wrong kind', (c) => (c.request.affectedRole = 7)],
    ['an empty id', (c) => (c.request.id = '')],
    ['an id that cannot be part of an address', (c) => (c.request.id = '\ud800')],
    ['a required field left blank', (c) => (c.request.desired = ' ')],
    ['an optional field of the wrong kind', (c) => (c.request.cost = null)],
    ['a negative headcount', (c) => (c.request.headcount = -1)],
    ['a headcount with a fraction', (c) => (c.request.headcount = 2.5)],
    ['a headcount in quotes', (c) => (c.request.headcount = '9')],
    ['a date that is not a date', (c) => (c.request.updatedAt = 'yesterday')],
    ['a date that does not exist', (c) => (c.request.createdAt = '2026-02-30T00:00:00.000Z')],
    ['no answers', (c) => delete c.answers],
    ['no question set version', (c) => delete c.questionSetVersion],
    ['an unknown answer', (c) => (c.answers = [{ questionId: 'skill-1', value: 'maybe' }])],
    ['a note of the wrong kind', (c) => (c.answers = [{ questionId: 'skill-1', value: 'yes', note: 1 }])],
    [
      'two answers to one question',
      (c) => (c.answers = [{ questionId: 'skill-1', value: 'yes' }, { questionId: 'skill-1', value: 'no' }]),
    ],
    ['an id used twice', (c) => (c.request.id = samples[0]!.request.id)],
  ])('names the damaged request: %s', (_, change) => {
    expect(damaged(change)).toEqual({ ok: false, reason: expect.stringContaining(`“${plain.request.title}”`) })
  })

  it('gives the position when the title cannot be read', () => {
    for (const change of [(c: any) => delete c.request.title, (c: any) => (c.request.title = ' '), (c: any) => delete c.request])
      expect(damaged(change)).toEqual({ ok: false, reason: expect.stringContaining('number 2 ') })
  })

  it('drops fields it does not know and keeps answers to questions that are gone', () => {
    const answers = [{ questionId: 'retired-9', value: 'unsure', note: 'Kept' }]
    const read = damaged((c) => {
      c.extra = c.request.extra = 1
      c.request.headcount = 0
      c.answers = [{ ...answers[0], extra: 1 }]
    })
    const expected = { ...plain, request: { ...plain.request, headcount: 0 }, answers }
    expect(read).toStrictEqual({ ok: true, checks: [samples[0], expected] })
  })
})

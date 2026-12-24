import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SAMPLES } from '../../data/samples'
import type { Check } from '../../types'
import { readDraft, removeDraft, writeDraft } from '../drafts'

const KEY = 'training-request-check'
const BACKUP = `${KEY}:backup:`
const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}T09:00:00.000Z`

function make(id: string, updated = 1, title = id): Check {
  return {
    questionSetVersion: '0.1',
    request: { id, title, affectedRole: 'r', desired: 'd', current: 'c', createdAt: day(1), updatedAt: day(updated) },
    answers: [{ questionId: 'skill-1', value: 'no' }],
  }
}

const stored = (): Check[] => JSON.parse(localStorage.getItem(KEY)!).checks
const put = (checks: unknown[], schemaVersion = 1) => localStorage.setItem(KEY, JSON.stringify({ schemaVersion, checks }))
const ids = (checks: Check[]) => checks.map((c) => c.request.id)
const otherTabWrote = () => act(() => window.dispatchEvent(new StorageEvent('storage', { key: KEY })))

let root: Root | undefined

/** Opens the app afresh: module memory is new, storage is as it was left. */
async function visit() {
  act(() => root?.unmount())
  vi.resetModules()
  const store = await import('../persistence')
  const seen = {} as ReturnType<typeof store.useChecks>
  const Probe = () => {
    Object.assign(seen, store.useChecks())
    return null
  }
  root = createRoot(document.createElement('div'))
  act(() => root!.render(createElement(Probe)))
  const acted =
    <A extends unknown[], R>(fn: (...args: A) => R) =>
    (...args: A) => {
      let result!: R
      act(() => {
        result = fn(...args)
      })
      return result
    }
  return {
    seen,
    save: acted(store.saveCheck),
    remove: acted(store.removeCheck),
    merge: acted(store.mergeChecks),
    clear: acted(store.clearChecks),
    samples: acted(store.loadSamples),
  }
}

/** Refuses any save that would take this app's list past `max` characters. */
const fillDisk = (max = 0) => {
  const real = Storage.prototype.setItem
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
    if (value.length > max) throw new DOMException('full', 'QuotaExceededError')
    real.call(this, key, value)
  })
}

const block = () =>
  vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('no', 'SecurityError')
  })

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.spyOn(console, 'error')
  localStorage.clear()
  sessionStorage.clear()
})

afterEach(() => {
  expect(console.error).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

describe('saving', () => {
  it('starts empty, and has everything back at the next visit', async () => {
    let app = await visit()
    expect(app.seen).toEqual({ checks: [], problem: null })
    expect(app.save(make('a'))).toBe(true)
    app.save(make('b'))
    app.save(make('a', 2, 'renamed'))
    app = await visit()
    expect(app.seen).toEqual({ checks: [make('a', 2, 'renamed'), make('b')], problem: null })
  })

  it('removes one, and saveCheck puts it back unchanged', async () => {
    put([make('a'), make('b')])
    const app = await visit()
    const removed = app.remove('a')
    expect(removed).toEqual(make('a'))
    expect(ids(stored())).toEqual(['b'])
    app.save(removed!)
    expect(app.seen.checks).toEqual([make('b'), make('a')])
    expect(app.remove('nope')).toBeUndefined()
  })

  it('counts an edit as newer than a copy dated ahead by a fast clock', async () => {
    put([make('a', 9)])
    const app = await visit()
    app.save(make('a', 2, 'Edited'))
    app.merge([make('a', 9)])
    expect(stored()[0]!.request.title).toBe('Edited')
  })
})

describe('two tabs', () => {
  it('keeps what another tab saved, even before hearing about it', async () => {
    put([make('a'), make('b')])
    const app = await visit()
    put([make('a', 5, 'edited there'), make('c')])
    app.save(make('d'))
    expect(stored()).toEqual([make('a', 5, 'edited there'), make('c'), make('d')])
    expect(app.seen.checks).toEqual(stored())
    put([...stored(), make('e')])
    app.remove('d')
    expect(ids(stored())).toEqual(['a', 'c', 'e'])
  })

  it('follows the storage event, and ignores other apps', async () => {
    const app = await visit()
    put([make('a')])
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'another-app' })))
    expect(app.seen.checks).toEqual([])
    otherTabWrote()
    expect(app.seen.checks).toEqual([make('a')])
    localStorage.clear()
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: null })))
    expect(app.seen.checks).toEqual([])
  })
})

describe('unreadable data', () => {
  it.each(['{"schemaVersion":1,"che', '[]', '{"checks":[]}', '{"schemaVersion":1,"checks":{}}', ''])(
    'keeps the raw text before the first save: %j',
    async (raw) => {
      localStorage.setItem(KEY, raw)
      const app = await visit()
      expect(app.seen).toEqual({ checks: [], problem: 'unreadable' })
      expect(localStorage.getItem(KEY)).toBe(raw)
      expect(app.save(make('a'))).toBe(true)
      expect(localStorage.getItem(BACKUP + 1)).toBe(raw)
      expect(stored()).toEqual([make('a')])
      // Still said for the rest of the visit, and gone at the next one.
      expect(app.seen.problem).toBe('unreadable')
      expect((await visit()).seen).toEqual({ checks: [make('a')], problem: null })
    },
  )

  it('never replaces an earlier backup', async () => {
    for (const raw of ['first', 'second']) {
      localStorage.setItem(KEY, raw)
      ;(await visit()).save(make('a'))
    }
    expect([1, 2].map((n) => localStorage.getItem(BACKUP + n))).toEqual(['first', 'second'])
  })

  it('keeps the good checks when only some are bad', async () => {
    put([make('a'), { ...make('b'), answers: 'gone' }, make('c')])
    const raw = localStorage.getItem(KEY)
    const app = await visit()
    expect(app.seen).toEqual({ checks: [make('a'), make('c')], problem: 'unreadable' })
    app.save(make('d'))
    expect(ids(stored())).toEqual(['a', 'c', 'd'])
    expect(localStorage.getItem(BACKUP + 1)).toBe(raw)
  })

  it('does not overwrite when the backup cannot be made', async () => {
    const raw = 'x'.repeat(2000)
    localStorage.setItem(KEY, raw)
    const app = await visit()
    const disk = fillDisk(1000)
    expect(app.save(make('a'))).toBe(false)
    expect(localStorage.getItem(KEY)).toBe(raw)
    expect(app.seen).toEqual({ checks: [make('a')], problem: 'full' })
    disk.mockRestore()
    expect(app.save(make('b'))).toBe(true)
    expect(ids(stored())).toEqual(['a', 'b'])
    expect(localStorage.getItem(BACKUP + 1)).toBe(raw)
  })
})

describe('data from a newer version', () => {
  it('is never written to', async () => {
    const raw = '{"schemaVersion":2,"requests":{}}'
    localStorage.setItem(KEY, raw)
    const app = await visit()
    expect(app.seen).toEqual({ checks: [], problem: 'newer' })
    expect(app.save(make('a'))).toBe(false)
    expect(app.merge([make('a')])).toBeNull()
    expect(app.samples()).toBe(0)
    expect(app.remove('a')).toBeUndefined()
    expect(app.seen).toEqual({ checks: [], problem: 'newer' })
    expect(localStorage.length).toBe(1)
    expect(localStorage.getItem(KEY)).toBe(raw)
  })

  it('leaves the open list on screen when another tab upgrades it', async () => {
    put([make('a')])
    const app = await visit()
    put([], 2)
    otherTabWrote()
    expect(app.seen).toEqual({ checks: [make('a')], problem: 'newer' })
    expect(app.remove('a')).toBeUndefined()
    expect(app.seen.checks).toEqual([make('a')])
  })
})

describe('storage refused by the browser', () => {
  it('works in memory for the visit', async () => {
    block()
    const app = await visit()
    expect(app.seen).toEqual({ checks: [], problem: 'blocked' })
    expect(app.save(make('a'))).toBe(false)
    expect(app.merge([make('b')])).toEqual({ added: 1, updated: 0, unchanged: 0 })
    expect(app.samples()).toBe(SAMPLES.length)
    expect(app.remove('a')).toEqual(make('a'))
    expect(ids(app.seen.checks)).toEqual(['b', ...ids(SAMPLES.map((s) => s.check))])
    app.clear()
    expect(app.seen).toEqual({ checks: [], problem: 'blocked' })
  })
})

describe('a full disk', () => {
  it('keeps what was typed, and saves it with the next save that works', async () => {
    put([make('a')])
    const app = await visit()
    const disk = fillDisk()
    expect(app.save(make('a', 2, 'typed'))).toBe(false)
    expect(app.save(make('b'))).toBe(false)
    expect(app.seen).toEqual({ checks: [make('a', 2, 'typed'), make('b')], problem: 'full' })
    expect(stored()).toEqual([make('a')])
    // Another tab saves meanwhile.
    otherTabWrote()
    expect(app.seen).toEqual({ checks: [make('a', 2, 'typed'), make('b')], problem: 'full' })
    disk.mockRestore()
    expect(app.save(make('c'))).toBe(true)
    expect(stored()).toEqual([make('a', 2, 'typed'), make('b'), make('c')])
    expect(app.seen).toEqual({ checks: stored(), problem: null })
  })

  it('gives way to a later edit made in another tab', async () => {
    const app = await visit()
    const disk = fillDisk()
    app.save(make('a', 2, 'unsaved here'))
    disk.mockRestore()
    put([make('a', 3, 'later there')])
    app.save(make('b'))
    expect(stored()).toEqual([make('a', 3, 'later there'), make('b')])
  })

  it('adds nothing from an import or the samples', async () => {
    put([make('a')])
    const app = await visit()
    fillDisk()
    expect(app.merge([make('b')])).toBeNull()
    expect(app.seen).toEqual({ checks: [make('a')], problem: 'full' })
    expect(app.samples()).toBe(0)
    expect(app.seen.checks).toEqual([make('a')])
  })
})

describe('mergeChecks', () => {
  it('adds new ones and lets the newer edit win', async () => {
    put([make('older here', 1), make('same', 2), make('newer here', 3)])
    const app = await visit()
    const incoming = [make('older here', 2, 'in'), make('same', 2, 'in'), make('newer here', 2, 'in'), make('new', 1, 'in')]
    expect(app.merge(incoming)).toEqual({ added: 1, updated: 1, unchanged: 2 })
    expect(stored()).toEqual([make('older here', 2, 'in'), make('same', 2), make('newer here', 3), make('new', 1, 'in')])
    expect(app.merge(incoming)).toEqual({ added: 0, updated: 0, unchanged: 4 })
  })
})

describe('loadSamples', () => {
  it('adds only the missing ones, dated now, and leaves an edited one alone', async () => {
    const app = await visit()
    const before = new Date().toISOString()
    expect(app.samples()).toBe(SAMPLES.length)
    for (const { request } of stored()) {
      expect(request.updatedAt >= before).toBe(true)
      expect(request.createdAt).toBe(request.updatedAt)
    }
    const [first, second] = stored()
    const edited = { ...first!, request: { ...first!.request, title: 'Mine now' } }
    app.save(edited)
    app.remove(second!.request.id)
    expect(app.samples()).toBe(1)
    expect(app.samples()).toBe(0)
    expect(stored()).toHaveLength(SAMPLES.length)
    expect(stored()).toContainEqual(edited)
  })
})

describe('drafts', () => {
  it('come back per request, until removed', () => {
    writeDraft('new', { title: 'Half' })
    expect(readDraft('new')).toEqual({ title: 'Half' })
    expect(readDraft('a')).toBeNull()
    removeDraft('new')
    expect(readDraft('new')).toBeNull()
  })

  it.each(['nonsense', '[]', '{"title":1}'])('ignores a damaged one: %s', (raw) => {
    writeDraft('new', {})
    sessionStorage.setItem(Object.keys(sessionStorage)[0]!, raw)
    expect(readDraft('new')).toBeNull()
  })
})

describe('clearChecks', () => {
  it('removes this app’s list and backups, and nothing else', async () => {
    localStorage.setItem(KEY, 'damaged')
    localStorage.setItem('training-request-checklist', 'theirs')
    const app = await visit()
    app.save(make('a'))
    app.clear()
    expect(app.seen).toEqual({ checks: [], problem: null })
    expect(Object.keys(localStorage)).toEqual(['training-request-checklist'])
  })

  it('also removes data from a newer version, because the person asked for it', async () => {
    put([], 2)
    const app = await visit()
    app.clear()
    expect(app.seen).toEqual({ checks: [], problem: null })
    expect(localStorage.length).toBe(0)
  })

  it('removes half-filled forms, and nothing else kept for the visit', async () => {
    sessionStorage.setItem('another-app', 'theirs')
    writeDraft('new', { title: 'Half' })
    writeDraft('a', { title: 'Half' })
    ;(await visit()).clear()
    expect(Object.keys(sessionStorage)).toEqual(['another-app'])
  })

  it('clears unsaved work as well', async () => {
    const app = await visit()
    const disk = fillDisk()
    app.save(make('a'))
    app.clear()
    disk.mockRestore()
    app.save(make('b'))
    expect(ids(stored())).toEqual(['b'])
  })
})

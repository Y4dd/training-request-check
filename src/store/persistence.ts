import { useSyncExternalStore } from 'react'
import { SAMPLES } from '../data/samples'
import type { Check } from '../types'
import { clearDrafts } from './drafts'
import { isObject, readChecks } from './validate'

/** Pages sites on one account share localStorage, so the key names this app. */
export const STORAGE_KEY = 'training-request-check'
export const SCHEMA_VERSION = 1
const BACKUP_KEY = `${STORAGE_KEY}:backup:`

/** 'unreadable': kept under a backup key. 'newer': saved by a later version, left alone. 'blocked': the browser refuses storage. 'full': the last save failed. */
export type StoreProblem = 'unreadable' | 'newer' | 'blocked' | 'full'

/** By request id. Null means removed. */
type Changes = Map<string, Check | null>

let snapshot: { checks: Check[]; problem: StoreProblem | null } = { checks: [], problem: null }
/** Changes that could not be saved. They stay on top of what is stored, and go in with the next save that works. */
const unsaved: Changes = new Map()
/** The last save failed. */
let full = false
/** Stays true for the visit: the first save replaces the damaged text, and the person still has to be told. */
let unreadable = false
const listeners = new Set<() => void>()

function apply(checks: Check[], changes: Changes): Check[] {
  const result = new Map(checks.map((c) => [c.request.id, c]))
  for (const [id, check] of changes) {
    if (check) result.set(id, check)
    else result.delete(id)
  }
  return [...result.values()]
}

function readStored(): { raw: string; checks: Check[]; problem: StoreProblem | null } {
  let raw: string | null
  try {
    raw = localStorage.getItem(STORAGE_KEY)
  } catch {
    return { raw: '', checks: [], problem: 'blocked' }
  }
  if (raw === null) return { raw: '', checks: [], problem: null }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { raw, checks: [], problem: 'unreadable' }
  }
  // The version comes first: a later one may have another shape, and that is not damage.
  if (isObject(data) && typeof data.schemaVersion === 'number' && data.schemaVersion > SCHEMA_VERSION)
    return { raw, checks: [], problem: 'newer' }
  if (!isObject(data) || data.schemaVersion !== SCHEMA_VERSION || !Array.isArray(data.checks))
    return { raw, checks: [], problem: 'unreadable' }
  const { checks, bad } = readChecks(data.checks)
  return { raw, checks, problem: bad.length ? 'unreadable' : null }
}

/** What is stored at this moment, with this tab's unsaved changes on top. */
function current() {
  const stored = readStored()
  if (stored.problem === 'unreadable') unreadable = true
  // Nothing can be read, so what this tab already shows is the best there is.
  if (stored.problem === 'blocked' || stored.problem === 'newer') return { ...stored, checks: snapshot.checks }
  for (const { request } of stored.checks) {
    const mine = unsaved.get(request.id)
    // Another tab has saved a later edit since.
    if (mine && mine.request.updatedAt < request.updatedAt) unsaved.delete(request.id)
  }
  return { ...stored, checks: apply(stored.checks, unsaved) }
}

function show(checks: Check[], stored: StoreProblem | null) {
  const lasting = stored === 'blocked' || stored === 'newer' ? stored : null
  snapshot = { checks, problem: lasting ?? (full ? 'full' : unreadable ? 'unreadable' : null) }
  listeners.forEach((changed) => changed())
}

function refresh() {
  const { checks, problem } = current()
  show(checks, problem)
}

/** Takes the first free key, so an earlier backup is never replaced. */
function backUp(raw: string) {
  for (let n = 1; ; n++) {
    const kept = localStorage.getItem(BACKUP_KEY + n)
    if (kept === raw) return
    if (kept === null) return localStorage.setItem(BACKUP_KEY + n, raw)
  }
}

/** A failed backup stops the save too: it would overwrite the only copy of the damaged text. */
function store(checks: Check[], damaged: string | null): boolean {
  try {
    if (damaged !== null) backUp(damaged)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: SCHEMA_VERSION, checks }))
    return true
  } catch {
    return false
  }
}

/**
 * Every change goes through here. It re-reads what is stored and touches only the ids it was given,
 * so two tabs don't erase each other. 'kept' is in memory only; 'refused' changed nothing.
 */
function write(changes: Changes, keepWhenFull: boolean): 'saved' | 'kept' | 'refused' {
  const now = current()
  if (now.problem === 'newer') {
    show(now.checks, now.problem)
    return 'refused'
  }
  const checks = apply(now.checks, changes)
  const blocked = now.problem === 'blocked'
  const saved = !blocked && store(checks, now.problem === 'unreadable' ? now.raw : null)
  const keep = saved || blocked || keepWhenFull
  if (saved) unsaved.clear()
  else if (keep) changes.forEach((check, id) => unsaved.set(id, check))
  full = !saved
  show(keep ? checks : now.checks, now.problem)
  return saved ? 'saved' : keep ? 'kept' : 'refused'
}

const byId = (checks: Check[]): Changes => new Map(checks.map((c) => [c.request.id, c]))

const subscribe = (changed: () => void) => {
  listeners.add(changed)
  return () => {
    listeners.delete(changed)
  }
}

/** Reads storage and keeps up with other tabs. */
export function useChecks(): { checks: Check[]; problem: StoreProblem | null } {
  return useSyncExternalStore(subscribe, () => snapshot)
}

/** Adds or replaces one check. False when it could not be saved. */
export function saveCheck(check: Check): boolean {
  // A copy from a computer with a fast clock may be dated ahead. The edit made now must still count as the newer one.
  const before = current().checks.find((c) => c.request.id === check.request.id)?.request.updatedAt
  if (before && before > check.request.updatedAt)
    check = { ...check, request: { ...check.request, updatedAt: new Date(Date.parse(before) + 1).toISOString() } }
  return write(byId([check]), true) === 'saved'
}

/** Returns what was removed, so it can be put back with saveCheck. */
export function removeCheck(id: string): Check | undefined {
  const check = current().checks.find((c) => c.request.id === id)
  return check && write(new Map([[id, null]]), true) !== 'refused' ? check : undefined
}

export interface MergeCount {
  added: number
  updated: number
  unchanged: number
}

/** Adds checks by id. For one already here, the newer updatedAt wins. Null when it could not be saved. */
export function mergeChecks(incoming: Check[]): MergeCount | null {
  const here = byId(current().checks)
  const added = incoming.filter((c) => !here.has(c.request.id))
  const updated = incoming.filter((c) => {
    const mine = here.get(c.request.id)
    return mine && mine.request.updatedAt < c.request.updatedAt
  })
  // Not kept when the disk is full: a file too big to store would make every later save fail as well.
  // With storage blocked they are here for the visit, like everything else, so that is not a refusal.
  if (write(byId([...added, ...updated]), false) === 'refused') return null
  return { added: added.length, updated: updated.length, unchanged: incoming.length - added.length - updated.length }
}

/** Removes this app's data only. */
export function clearChecks(): void {
  try {
    for (const key of Object.keys(localStorage))
      if (key === STORAGE_KEY || key.startsWith(BACKUP_KEY)) localStorage.removeItem(key)
  } catch {
    // Blocked: there is only this visit's memory to clear.
  }
  clearDrafts()
  unsaved.clear()
  full = unreadable = false
  snapshot = { checks: [], problem: null }
  refresh()
}

/** Adds the samples that are not already here, dated now. Returns how many were added. */
export function loadSamples(): number {
  const here = byId(current().checks)
  const now = new Date().toISOString()
  const missing = SAMPLES.filter(({ check }) => !here.has(check.request.id)).map(({ check }) => ({
    ...check,
    request: { ...check.request, createdAt: now, updatedAt: now },
  }))
  return write(byId(missing), false) === 'refused' ? 0 : missing.length
}

window.addEventListener('storage', (e) => {
  // The key is null when another app on this address cleared everything.
  if (e.key === STORAGE_KEY || e.key === null) refresh()
})
refresh()

// What could not be saved is gone with the tab.
window.addEventListener('beforeunload', (e) => {
  if (unsaved.size) e.preventDefault()
})

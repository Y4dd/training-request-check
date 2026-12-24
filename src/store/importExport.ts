import type { Check } from '../types'
import { SCHEMA_VERSION } from './persistence'
import { isObject, readChecks } from './validate'

/** Marks a file as ours. Files people already have carry it, so it must not change. */
const APP = 'training-request-check'

/** The export file: its suggested name and its contents. */
export function exportFile(checks: Check[]): { name: string; text: string } {
  const now = new Date()
  // The person's own date, not the UTC one. Swedish dates are written 2026-12-23.
  const day = now.toLocaleDateString('sv-SE')
  return {
    name: `training-requests-${day}.json`,
    text: JSON.stringify({ app: APP, schemaVersion: SCHEMA_VERSION, exportedAt: now.toISOString(), checks }, null, 2),
  }
}

/** Reads an export file. On any problem nothing is returned but a sentence to show the person. */
export function parseImport(text: string): { ok: true; checks: Check[] } | { ok: false; reason: string } {
  const no = (reason: string) => ({ ok: false as const, reason })
  let file: unknown
  try {
    file = JSON.parse(text)
  } catch {
    return no('This is not a JSON file, or part of it is missing. Choose a file that was exported from this app.')
  }
  if (!isObject(file) || file.app !== APP || typeof file.schemaVersion !== 'number')
    return no('This file was not exported from this app. Choose one whose name starts with “training-requests”.')
  if (file.schemaVersion > SCHEMA_VERSION)
    return no('This file was made by a newer version of this app. Reload the page to get the latest version, then import the file again.')
  if (file.schemaVersion !== SCHEMA_VERSION || !Array.isArray(file.checks))
    return no('The list of requests in this file is damaged. Export it again, or choose another file.')

  const { checks, bad } = readChecks(file.checks)
  const [first] = bad
  if (first === undefined) return { ok: true, checks }
  const damaged: unknown = file.checks[first]
  const title = isObject(damaged) && isObject(damaged.request) ? damaged.request.title : undefined
  const which = typeof title === 'string' && title.trim() ? `The request “${title}”` : `Request number ${first + 1}`
  return no(`${which} in this file is damaged or is there twice, so nothing was imported. Export the file again, or choose another one.`)
}

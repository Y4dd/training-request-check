import { isObject } from './validate'

/* A half-filled form, kept for this tab until it is saved. Losing one to a blocked browser is no worse than having none. */

const DRAFT_KEY = 'training-request-check:draft:'

export type Draft = Record<string, string>

/** `id` is the request's id, or 'new'. */
export function readDraft(id: string): Draft | null {
  try {
    const draft: unknown = JSON.parse(sessionStorage.getItem(DRAFT_KEY + id) ?? 'null')
    return isObject(draft) && Object.values(draft).every((v) => typeof v === 'string') ? (draft as Draft) : null
  } catch {
    return null
  }
}

export function writeDraft(id: string, draft: Draft): void {
  try {
    sessionStorage.setItem(DRAFT_KEY + id, JSON.stringify(draft))
  } catch {
    // Blocked or full. The form itself still holds the text.
  }
}

export function removeDraft(id: string): void {
  try {
    sessionStorage.removeItem(DRAFT_KEY + id)
  } catch {
    // Blocked: nothing was kept.
  }
}

export function clearDrafts(): void {
  try {
    for (const key of Object.keys(sessionStorage)) if (key.startsWith(DRAFT_KEY)) sessionStorage.removeItem(key)
  } catch {
    // Blocked: nothing was kept.
  }
}

import { useId, useState, type ChangeEvent } from 'react'
import { parseImport } from '../store/importExport'
import { mergeChecks, type MergeCount } from '../store/persistence'
import './SettingsImport.css'

function summary({ added, updated, unchanged }: MergeCount): string {
  const parts = [added && `added ${added}`, updated && `updated ${updated}`, unchanged && `${unchanged} not changed, because this browser has the same or a newer version`]
  const text = parts.filter(Boolean).join(', ')
  return text ? `${text[0]!.toUpperCase()}${text.slice(1)}.` : 'The file has no requests in it.'
}

/** The import control with its result underneath. Used by Settings and Home. */
export default function SettingsImport() {
  const id = useId()
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null)

  async function choose(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const file = input.files?.[0]
    if (!file) return
    // Emptied first, so the same outcome twice is still announced.
    setMessage(null)
    let text: string | null = null
    try {
      text = await file.text()
    } catch {
      // Reported below.
    }
    // So the same file can be chosen again.
    input.value = ''
    if (text === null) return setMessage({ text: 'The file could not be read. Choose it again.', bad: true })
    const parsed = parseImport(text)
    if (!parsed.ok) return setMessage({ text: parsed.reason, bad: true })
    const count = mergeChecks(parsed.checks)
    setMessage(
      count
        ? { text: summary(count), bad: false }
        : { text: 'The requests could not be saved in this browser, so nothing changed.', bad: true },
    )
  }

  return (
    <div className="SettingsImport">
      <input id={id} className="vh" type="file" accept=".json,application/json" onChange={choose} />
      <label className="btn" htmlFor={id}>
        Import requests
      </label>
      <p role="status" className={message?.bad ? 'SettingsImport-bad' : undefined}>
        {message?.text}
      </p>
    </div>
  )
}

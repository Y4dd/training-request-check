import { useRef, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'
import { exportFile } from '../store/importExport'
import { clearChecks, useChecks, type StoreProblem } from '../store/persistence'
import type { Check } from '../types'
import './Settings.css'
import SettingsImport from './SettingsImport'

const requests = (n: number) => `${n} ${n === 1 ? 'request' : 'requests'}`

/** Why there is nothing to export. */
const nothing: Record<StoreProblem | 'empty', string> = {
  empty: 'There are no saved requests yet.',
  full: 'There are no saved requests yet.',
  unreadable: 'The saved requests could not be read. A copy of them has been kept.',
  newer: 'The saved requests come from a newer version of this tool. Reload the page to get it.',
  blocked: 'This browser is blocking storage, so there are no saved requests here.',
}

function download(checks: Check[]) {
  const { name, text } = exportFile(checks)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = name
  link.click()
  // Some browsers start the download after click() returns.
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

export default function Settings() {
  const { checks, problem } = useChecks()
  const [asking, setAsking] = useState(false)
  // times remounts the import control, so its old message goes with the data.
  const [cleared, setCleared] = useState({ times: 0, count: 0 })
  const status = useRef<HTMLParagraphElement>(null)
  const none = checks.length === 0
  const reason = none ? nothing[problem ?? 'empty'] : null
  // With no requests there may still be damaged copies or a half-written form. A newer version's data is left alone.
  const stuck = problem === 'newer' || (none && problem === 'blocked')
  const leftovers =
    'Removes anything this site still keeps in this browser, such as copies of damaged requests and half-written forms. This cannot be undone.'

  function clear() {
    setCleared({ times: cleared.times + 1, count: checks.length })
    clearChecks()
    setAsking(false)
    // Focus goes to what happened.
    setTimeout(() => status.current?.focus())
  }

  return (
    <div className="page page-text Settings">
      <h1 tabIndex={-1}>Settings</h1>
      <p>
        {problem === 'blocked'
          ? 'Nothing is saved in this browser. Export your requests before you close this tab.'
          : 'Everything is saved only in this browser, so an export is the only backup. Safari may clear it after about a week without a visit.'}
      </p>

      <h2>Export</h2>
      <p id="Settings-export">{reason ?? `Saves ${requests(checks.length)} to one file.`}</p>
      <button type="button" className="btn" disabled={none} aria-describedby="Settings-export" onClick={() => download(checks)}>
        Export requests
      </button>

      <h2>Import</h2>
      <p>Adds the requests in an exported file. For a request that is already here, the newer version is kept.</p>
      <SettingsImport key={cleared.times} />

      <h2>Clear all data</h2>
      <p id="Settings-clear">{stuck ? nothing[problem] : none ? leftovers : `Removes ${requests(checks.length)} from this browser. This cannot be undone.`}</p>
      <button type="button" className="btn btn-bad" disabled={stuck} aria-describedby="Settings-clear" onClick={() => setAsking(true)}>
        Clear all data
      </button>
      <p role="status" tabIndex={-1} ref={status}>
        {none && cleared.times > 0 && (cleared.count ? `Removed ${requests(cleared.count)}.` : 'Everything was removed.')}
      </p>

      <ConfirmDialog
        open={asking}
        title="Clear all data?"
        confirmLabel={none ? 'Delete everything' : `Delete ${requests(checks.length)}`}
        onConfirm={clear}
        onCancel={() => setAsking(false)}
      >
        {none ? (
          <p>{leftovers}</p>
        ) : (
          <>
            <p>{requests(checks.length)} and their answers will be removed from this browser. This cannot be undone.</p>
            <p>Export first if you may want them back.</p>
          </>
        )}
      </ConfirmDialog>
    </div>
  )
}

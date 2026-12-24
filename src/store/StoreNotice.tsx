import type { ReactNode } from 'react'
import Notice from '../components/Notice'
import { href } from '../routes'
import { useChecks, type StoreProblem } from './persistence'

const reload = (
  <button type="button" className="btn" onClick={() => window.location.reload()}>
    Reload the page
  </button>
)

const MESSAGES: Record<StoreProblem, ReactNode> = {
  unreadable: (
    <>
      <p>
        <strong>Some requests saved in this browser are damaged and cannot be opened.</strong> Any that could be read are
        listed as usual, and you can go on working. The damaged data has been kept, not deleted.
      </p>
      <p>
        If you have an export file, import it in <a href={href({ screen: 'settings' })}>Settings</a> to get the missing requests
        back.
      </p>
    </>
  ),
  newer: (
    <>
      <p>
        <strong>This page is out of date, so nothing can be saved here.</strong> The requests in this browser were saved by a
        newer version of this app. They are safe and have not been changed. Reload to get the latest version.
      </p>
      {reload}
    </>
  ),
  blocked: (
    <p>
      <strong>This browser does not let this site save anything.</strong> You can still do a whole check, but it is gone when you
      close or reload this tab. Print the summary or export your requests in{' '}
      <a href={href({ screen: 'settings' })}>Settings</a> before you leave. To keep requests here, allow this site to store data
      in your browser’s settings, then reload.
    </p>
  ),
  full: (
    <p>
      <strong>Your last change is not saved, because this browser has no room left for this site.</strong> Anything you typed
      is still here while this tab stays open, and everything saved earlier is safe. Export your requests in{' '}
      <a href={href({ screen: 'settings' })}>Settings</a>, then delete one you no longer need: that makes room, and what you typed
      is saved with it. If you were importing a file, import it again after that.
    </p>
  ),
}

/** What went wrong with saving, what is safe and what to do. Nothing when all is well. */
export default function StoreNotice() {
  const { problem } = useChecks()
  return problem && <Notice tone={problem === 'unreadable' ? 'info' : 'bad'}>{MESSAGES[problem]}</Notice>
}

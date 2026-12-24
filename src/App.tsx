import { useEffect, useRef } from 'react'
import './App.css'
import Notice from './components/Notice'
import { href, parseRoute, useHash, type Route } from './routes'
import Home from './screens/Home'
import HowItWorks from './screens/HowItWorks'
import Questions from './screens/Questions'
import RequestForm from './screens/RequestForm'
import Result from './screens/Result'
import Settings from './screens/Settings'
import Summary from './screens/Summary'
import { readDraft } from './store/drafts'
import { useChecks } from './store/persistence'
import StoreNotice from './store/StoreNotice'

const APP_NAME = 'Training-request check'

function Screen({ route }: { route: Route }) {
  const { checks } = useChecks()
  // After every render: Home's heading changes when the first request arrives, with no change of address.
  useEffect(() => {
    const heading = document.querySelector('main h1')?.textContent
    document.title = heading ? `${heading} · ${APP_NAME}` : APP_NAME
  })
  switch (route.screen) {
    case 'home':
      return <Home />
    case 'new':
      return <RequestForm key="new" />
    case 'how':
      return <HowItWorks />
    case 'settings':
      return <Settings />
    case 'missing':
      return <Missing title="There is no page at this address" />
  }
  const check = checks.find((c) => c.request.id === route.id)
  if (!check) return <Missing title="This request is not in this browser" />
  switch (route.screen) {
    case 'request':
      return <RequestForm key={route.id} check={check} />
    case 'questions':
      return <Questions key={route.area} check={check} area={route.area} />
    case 'result':
      return <Result check={check} />
    case 'summary':
      return <Summary check={check} />
  }
}

function Missing({ title }: { title: string }) {
  return (
    <div className="page">
      <h1 tabIndex={-1}>{title}</h1>
      <p>Requests are saved only in the browser they were written in. One may have been deleted, or saved somewhere else.</p>
      <a className="btn btn-go" href={href({ screen: 'home' })}>
        See all requests
      </a>
    </div>
  )
}

const STEPS = [
  { screen: 'request', name: 'Request' },
  { screen: 'questions', name: 'Questions' },
  { screen: 'result', name: 'Result' },
  { screen: 'summary', name: 'Summary' },
] as const

/** The way through a request. A new one has no address yet, so its steps are shown but lead nowhere. */
function Steps({ current, id }: { current: string; id?: string }) {
  return (
    <nav className="steps" aria-label="This request">
      <ol>
        {STEPS.map(({ screen, name }) => (
          <li key={screen}>
            {id === undefined ? (
              <span aria-current={current === screen ? 'step' : undefined}>{name}</span>
            ) : (
              <a href={`#/check/${encodeURIComponent(id)}/${screen}`} aria-current={current === screen ? 'step' : undefined}>
                {name}
              </a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export default function App() {
  const hash = useHash()
  const route = parseRoute(hash)
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)

  // A new screen starts at its heading, for the eye and for a screen reader alike.
  useEffect(() => {
    if (first.current) first.current = false
    else {
      window.scrollTo(0, 0)
      main.current?.querySelector('h1')?.focus({ preventScroll: true })
    }
  }, [hash])

  const link = (screen: 'home' | 'how' | 'settings', name: string) => (
    <a href={href({ screen })} aria-current={route.screen === screen ? 'page' : undefined}>
      {name}
    </a>
  )

  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          // The address after # is the route, so the jump is done by hand.
          e.preventDefault()
          main.current?.querySelector('h1')?.focus()
        }}
      >
        Skip to content
      </a>
      <header className="shell sign">
        <div className="shell-in">
          <a className="brand" href={href({ screen: 'home' })}>
            <svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true">
              <path d="M14 1h4v30h-4ZM5 4h18l6 5-6 5H5ZM27 17H9l-6 5 6 5h18Z" fill="currentColor" />
            </svg>
            <span>{APP_NAME}</span>
          </a>
          <nav aria-label="Main">
            {link('home', 'Requests')}
            {link('how', 'How it works')}
            {link('settings', 'Settings')}
          </nav>
        </div>
        {'id' in route && <Steps current={route.screen} id={route.id} />}
        {route.screen === 'new' && <Steps current="request" />}
      </header>
      <main id="main" ref={main}>
        <div className="store-notice">
          <StoreNotice />
          {'id' in route && route.screen !== 'request' && readDraft(route.id) && (
            <Notice tone="info">
              <p>You changed this request and did not save it. The changes are not shown here.</p>
              <a href={href({ screen: 'request', id: route.id })}>Go back to the changes</a>
            </Notice>
          )}
        </div>
        <Screen route={route} />
      </main>
    </>
  )
}

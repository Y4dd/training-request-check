import type { ReactNode } from 'react'
import './Notice.css'

/** A message in the page. It is read out when it appears. */
export default function Notice({ tone, children }: { tone: 'info' | 'bad'; children: ReactNode }) {
  return (
    <div className={`notice notice-${tone}`} role={tone === 'bad' ? 'alert' : 'status'}>
      <svg viewBox="0 0 32 32" width="24" height="24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
        {tone === 'bad' ? (
          <path d="M16 2 31 29H1ZM14 11V20H18V11ZM14 22.500V26.500H18V22.500Z" />
        ) : (
          <path d="M16 2A14 14 0 0 1 16 30A14 14 0 0 1 16 2ZM14 8V12H18V8ZM14 14.500V24H18V14.500Z" />
        )}
      </svg>
      <div className="notice-text">{children}</div>
    </div>
  )
}

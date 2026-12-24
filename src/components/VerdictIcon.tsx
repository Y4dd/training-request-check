import type { ReactNode } from 'react'
import type { Verdict } from '../types'

/* Direction-sign arrows for the road to training. */
const ICONS: Record<Verdict, ReactNode> = {
  // Straight ahead.
  likely: <path d="M16 2 25 12.500H18.500V30H13.500V12.500H7Z" />,
  // Straight ahead, and a branch.
  partly: (
    <>
      <path d="M8.500 2 16 10.500H11V30H6V10.500H1ZM22 14 30.500 21.500 22 29Z" />
      <path d="M8.500 30V26.500A5 5 0 0 1 13.500 21.500H23" fill="none" stroke="currentColor" strokeWidth="5" />
    </>
  ),
  // Turn off.
  unlikely: (
    <>
      <path d="M19 2.500 29.500 11.500 19 20.500Z" />
      <path d="M7 30V16A4.500 4.500 0 0 1 11.500 11.500H20" fill="none" stroke="currentColor" strokeWidth="5" />
    </>
  ),
  // The road has gaps.
  incomplete: <path d="M16 2 25 12.500H7ZM13.500 15.500H18.500V21H13.500ZM13.500 24.500H18.500V30H13.500Z" />,
}

export default function VerdictIcon({ verdict, size = 32 }: { verdict: Verdict; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="currentColor" aria-hidden="true">
      {ICONS[verdict]}
    </svg>
  )
}

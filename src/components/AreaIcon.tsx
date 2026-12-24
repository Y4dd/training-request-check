import type { ReactNode } from 'react'
import type { Area } from '../types'

/*
 * One pictogram per area, solid on a 32-unit grid with a 2-unit margin. Nothing is thinner than 2.5 units,
 * so every part still shows at 24px. A cut-out is a real hole (even-odd), so any ground shows through.
 */
const ICONS: Record<Area, ReactNode> = {
  // A clipboard: the written standard.
  expectations: (
    <path d="M11 3.500A1.500 1.500 0 0 1 12.500 2H19.500A1.500 1.500 0 0 1 21 3.500V8H11ZM8.500 5V10.500H23.500V5H25A2 2 0 0 1 27 7V28A2 2 0 0 1 25 30H7A2 2 0 0 1 5 28V7A2 2 0 0 1 7 5ZM9 15V18H12V15ZM15 15V18H23V15ZM9 22V25H12V22ZM15 22V25H23V22Z" />
  ),
  // A speech bubble with a small chart: being told your own result.
  feedback: (
    <path d="M5 4H27A3 3 0 0 1 30 7V21A3 3 0 0 1 27 24H16L9 30V24H5A3 3 0 0 1 2 21V7A3 3 0 0 1 5 4ZM7 16V20H11V16ZM14 12V20H18V12ZM21 8V20H25V8Z" />
  ),
  // A spanner: the tools for the job.
  resources: (
    <path d="M25.1 2.3L18.65 8.75L23.25 13.35L29.7 6.9A8.75 8.75 0 0 1 18.98 18.67L13.01 24.64A5.5 5.5 0 1 1 7.36 18.99L13.33 13.02A8.75 8.75 0 0 1 25.1 2.3ZM5.51 24.49a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z" />
  ),
  // A pair of scales: what a person gains and what it costs them.
  consequences: (
    <>
      <path d="M14 3.500A2 2 0 0 1 18 3.500V4H28V8H18V26H24V30H8V26H14V8H4V4H14ZM1 18H12V18.500A5.500 5.500 0 0 1 1 18.500ZM20 18H31V18.500A5.500 5.500 0 0 1 20 18.500Z" />
      <path d="M2.300 18.500 6.500 7 10.700 18.500M21.300 18.500 25.500 7 29.700 18.500" fill="none" stroke="currentColor" strokeWidth="2.250" strokeLinejoin="round" />
    </>
  ),
  // A graduation cap: knowing how.
  skill: (
    <>
      <path d="M16 3.500 31.500 11 16 18.500 0.500 11ZM6.500 16.900 16 21.500 24.500 17.400V23.500C24.500 26.500 20.500 28.500 15.500 28.500S6.500 26.500 6.500 23.500Z" />
      <path d="M27 11H30V22.500H27Z" />
    </>
  ),
  // A weightlifter: how much a person can carry.
  capacity: (
    <>
      <path d="M1 1.500H4.750V3.750H27.250V1.500H31V10H27.250V7H4.750V10H1ZM12.750 12.500A3.250 3.250 0 0 1 19.250 12.500A3.250 3.250 0 0 1 12.750 12.500Z" />
      <path d="M8.250 5.500V14.250L12.500 18.750H19.500L23.750 14.250V5.500" fill="none" stroke="currentColor" strokeWidth="3.250" strokeLinejoin="round" />
      <path d="M12 18H20L19.500 22.500 24 30H19.500L16 23.500 12.500 30H8L12.500 22.500Z" />
    </>
  ),
}

export default function AreaIcon({ area, size = 32 }: { area: Area; size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="currentColor" fillRule="evenodd" aria-hidden="true">
      {ICONS[area]}
    </svg>
  )
}

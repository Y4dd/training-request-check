import type { Verdict } from '../types'

/** Every verdict is worded as a suggestion. The reason beside it comes from src/logic/explain.ts. */
export const VERDICTS: Record<Verdict, string> = {
  likely: 'Training likely helps',
  partly: 'Training may be part of it',
  unlikely: 'Training is unlikely to fix this',
  incomplete: 'Not enough answers yet',
}

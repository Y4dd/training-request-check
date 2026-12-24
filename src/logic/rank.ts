import type { Area, AreaScore } from '../types'
import { AREAS } from '../data/questions'

const order = (area: Area) => AREAS.findIndex((a) => a.id === area)

/** Highest first. Ties follow the order of AREAS. */
export function rankAreas(scores: AreaScore[]): AreaScore[] {
  return [...scores].sort((a, b) => b.score - a.score || order(a.area) - order(b.area))
}

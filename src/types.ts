export type Area = 'expectations' | 'feedback' | 'resources' | 'consequences' | 'skill' | 'capacity'

export type AnswerValue = 'yes' | 'no' | 'unsure'

export interface AreaInfo {
  id: Area
  name: string
  /** One line saying what the area covers. */
  about: string
}

export interface Question {
  id: string
  area: Area
  text: string
  /** The answer that points to a problem. */
  flagWhen: 'yes' | 'no'
  weight: number
  /** An optional one-line clarification. */
  help?: string
}

export interface Suggestion {
  id: string
  area: Area
  text: string
  /** Shown only when this question is flagged. */
  onlyWhen?: string
  /** Hidden when this question is flagged, and until it is settled: an Unsure or blank answer hides it too. */
  unless?: string
}

export interface TrainingRequest {
  id: string
  title: string
  requester?: string
  requesterRole?: string
  affectedRole: string
  headcount?: number
  desired: string
  current: string
  evidence?: string
  cost?: string
  tried?: string
  /** ISO date-time. */
  createdAt: string
  updatedAt: string
}

export interface Answer {
  questionId: string
  value: AnswerValue
  note?: string
}

export interface Check {
  request: TrainingRequest
  answers: Answer[]
  /** The version of the question set when the check was started. */
  questionSetVersion: string
}

export interface AreaScore {
  area: Area
  /** A whole number from 0 to 100. Rounded once, so the flag, the ranking and the screen agree. */
  score: number
  flagged: boolean
  answered: number
  unsure: number
}

export type Verdict = 'likely' | 'partly' | 'unlikely' | 'incomplete'

export interface Result {
  /** Ranked, highest first. Areas with no answers are left out. */
  scores: AreaScore[]
  /** Areas with no answers at all, in the fixed order. */
  unansweredAreas: Area[]
  verdict: Verdict
  /** The verdict would have been "likely", but they have done it correctly before. */
  downgraded: boolean
  /** Ids of the questions whose answer points to a problem. */
  flagged: string[]
  /** Ids of the questions answered Unsure. */
  findOut: string[]
  /** Ids of the questions with no answer. */
  unanswered: string[]
}

import type { Suggestion } from '../types'

/* What to try for each flagged area, in the order shown. Plain data: edit the wording freely. */

export const SUGGESTIONS: Suggestion[] = [
  { id: 'expectations-standard', area: 'expectations', onlyWhen: 'expectations-3', text: 'Write the standard down, with one example of good work.' },
  { id: 'expectations-priority', area: 'expectations', onlyWhen: 'expectations-2', text: 'Have the manager state the priority and what can give way for it.' },

  { id: 'feedback-own', area: 'feedback', text: 'Give each person their own result, weekly or sooner.' },
  { id: 'feedback-count', area: 'feedback', text: 'Use a simple count or checklist the person can see for themselves.' },

  { id: 'resources-gap', area: 'resources', onlyWhen: 'resources-1', text: 'Fix the tool, form or information gap before anything else.' },
  { id: 'resources-step', area: 'resources', onlyWhen: 'resources-3', text: 'Remove or shorten the step that makes the right way slower.' },

  { id: 'consequences-shortcut', area: 'consequences', text: 'Find what the person gains from the shortcut, then remove it or outweigh it.' },
  { id: 'consequences-notice', area: 'consequences', text: 'Have a supervisor notice and acknowledge correct work.' },

  { id: 'skill-train', area: 'skill', onlyWhen: 'skill-1', text: 'Train, with practice and a check against a standard.' },
  { id: 'skill-refresh', area: 'skill', onlyWhen: 'skill-3', unless: 'skill-1', text: 'Use a job aid or short refresher practice in place of a full course.' },

  { id: 'capacity-redesign', area: 'capacity', onlyWhen: 'capacity-2', text: 'Redesign the task or its pace.' },
  { id: 'capacity-individuals', area: 'capacity', onlyWhen: 'capacity-3', text: 'Look at the individuals concerned before changing anything for the whole role.' },
]

/** Shown for a flagged area when none of its suggestions fits the answers. */
export const FALLBACK_SUGGESTION = 'Ask someone who does the job what gets in the way here before choosing a fix.'

import type { AreaInfo, Question } from '../types'

/*
 * The question set. Edit this file to change a question, its weight, or what counts as a flag:
 * the pages, the scoring and "How it works" all follow. When you do, raise the version and add
 * the change, with its reason, to CHANGES.
 */

export const QUESTION_SET_VERSION = '0.1'

export const CHANGES: { version: string; change: string; reason: string }[] = [
  { version: '0.1', change: 'First draft, in original wording.', reason: 'Not yet reviewed by a subject-matter expert.' },
]

/** The order of the pages, and the order that settles a tie: cheaper fixes come first. */
export const AREAS: AreaInfo[] = [
  { id: 'expectations', name: 'Expectations', about: 'Whether people know what is wanted, and that it matters.' },
  { id: 'feedback', name: 'Feedback', about: 'Whether people find out how they are doing in time to change it.' },
  { id: 'resources', name: 'Resources', about: 'Whether the tools, the time and the process let them do it.' },
  { id: 'consequences', name: 'Consequences', about: 'What happens to a person who does it right, and to one who does not.' },
  { id: 'skill', name: 'Skill', about: 'Whether people know how to do it.' },
  { id: 'capacity', name: 'Capacity', about: 'Whether the job, as designed, is within reach of the people doing it.' },
]

/** A Yes here means the verdict can never be "training likely helps". */
export const DONE_BEFORE_ID = 'skill-1'

export const QUESTIONS: Question[] = [
  { id: 'expectations-1', area: 'expectations', flagWhen: 'no', weight: 1, text: 'Do the people doing the job know exactly what a good result looks like?' },
  { id: 'expectations-2', area: 'expectations', flagWhen: 'no', weight: 1, text: 'Has anyone told them this task matters more than the things competing for their time?' },
  { id: 'expectations-3', area: 'expectations', flagWhen: 'no', weight: 1, text: 'Is there a written standard, example or checklist they can look at while doing it?' },

  { id: 'feedback-1', area: 'feedback', flagWhen: 'no', weight: 1, text: 'Do they find out how well they did it?' },
  { id: 'feedback-2', area: 'feedback', flagWhen: 'no', weight: 1, text: 'Does that information reach them soon enough to change what they do next time?', help: '“That information” is what they hear about how well they did.' },
  { id: 'feedback-3', area: 'feedback', flagWhen: 'no', weight: 1, text: 'Is it about their own work, not a team or company average?', help: '“It” here is what they hear about how well they did.' },

  { id: 'resources-1', area: 'resources', flagWhen: 'no', weight: 1, text: 'Do they have the tools, systems and information the task needs, in working order?' },
  { id: 'resources-2', area: 'resources', flagWhen: 'no', weight: 1, text: 'Is there enough time to do it well alongside the rest of the job?' },
  { id: 'resources-3', area: 'resources', flagWhen: 'yes', weight: 1, text: 'Does anything in the process make the right way slower or harder than a shortcut?' },

  { id: 'consequences-1', area: 'consequences', flagWhen: 'no', weight: 1, text: 'Does anything good happen for the person when they do it right?' },
  { id: 'consequences-2', area: 'consequences', flagWhen: 'yes', weight: 1, text: 'Does doing it right cost them something, such as extra work, lost time or complaints?' },
  { id: 'consequences-3', area: 'consequences', flagWhen: 'yes', weight: 1, text: 'Does skipping it or doing it poorly go unnoticed?' },

  { id: 'skill-1', area: 'skill', flagWhen: 'no', weight: 1, text: 'Have they ever done it correctly before?' },
  { id: 'skill-2', area: 'skill', flagWhen: 'no', weight: 1, text: 'Could they do it correctly right now if it really mattered?' },
  { id: 'skill-3', area: 'skill', flagWhen: 'no', weight: 1, text: 'Is the task done often enough to stay in practice?' },

  { id: 'capacity-1', area: 'capacity', flagWhen: 'no', weight: 1, text: 'Could a typical person in this role do it under normal conditions?' },
  { id: 'capacity-2', area: 'capacity', flagWhen: 'yes', weight: 1, text: 'Does the job as designed ask for more speed, load or attention than most people can sustain?' },
  { id: 'capacity-3', area: 'capacity', flagWhen: 'no', weight: 1, text: 'Does the problem show up across most people in the role, not only one or two?' },
]

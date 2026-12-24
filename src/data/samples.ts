import type { AnswerValue, Check, Verdict } from '../types'
import { QUESTION_SET_VERSION } from './questions'

/* Three invented requests. They are what "Load sample requests" adds, and the tests' fixtures. */

type Given = Record<string, AnswerValue | [AnswerValue, string]>

const answers = (given: Given): Check['answers'] =>
  Object.entries(given).map(([questionId, a]) =>
    Array.isArray(a) ? { questionId, value: a[0], note: a[1] } : { questionId, value: a },
  )

const at = '2026-12-01T09:00:00.000Z'

/** Samples are invented, and every screen that shows one says so. */
export const isSample = (id: string) => id.startsWith('sample-')

export const SAMPLES: { check: Check; expected: Verdict }[] = [
  {
    expected: 'unlikely',
    check: {
      questionSetVersion: QUESTION_SET_VERSION,
      request: {
        id: 'sample-pick-check',
        title: 'Warehouse staff skip the pick check',
        requester: 'Dana Whitlock',
        requesterRole: 'Warehouse operations manager',
        affectedRole: 'Order pickers',
        headcount: 34,
        desired: 'Scan and count every item against the pick list before the tote leaves the aisle.',
        current: 'Most pickers send the tote straight to packing. The check only happens when a supervisor is standing there.',
        evidence: 'Packing found 212 wrong or missing items last month. Badge scans show the check was done on about 4 totes in 10.',
        cost: 'About $5,800 a month in reshipping, plus the complaints that come with it.',
        tried: 'A reminder at the shift meeting, twice.',
        createdAt: at,
        updatedAt: at,
      },
      answers: answers({
        'expectations-1': 'yes',
        'expectations-2': ['yes', 'It is on the shift board every day.'],
        'expectations-3': ['yes', 'There is a laminated card on every cart.'],
        'feedback-1': ['no', 'Packing fixes the errors and nobody tells the picker.'],
        'feedback-2': 'no',
        'feedback-3': ['unsure', 'Packing may be logging errors by picker. Ask the packing lead.'],
        'resources-1': 'yes',
        'resources-2': 'yes',
        'resources-3': ['yes', 'The check adds about 40 seconds a tote, and the scanner is at the end of the aisle.'],
        'consequences-1': 'no',
        'consequences-2': ['yes', 'Pick rate is on the wall. Checking makes your number drop.'],
        'consequences-3': 'yes',
        'skill-1': ['yes', 'Everyone passed it in their first week.'],
        'skill-2': 'yes',
        'skill-3': 'yes',
        'capacity-1': 'yes',
        'capacity-2': 'no',
        'capacity-3': 'yes',
      }),
    },
  },
  {
    expected: 'likely',
    check: {
      questionSetVersion: QUESTION_SET_VERSION,
      request: {
        id: 'sample-refunds',
        title: 'New returns clerks process refunds wrongly',
        requester: 'Marcus Oyelaran',
        requesterRole: 'Customer service manager',
        affectedRole: 'Returns clerks hired since September',
        headcount: 9,
        desired: 'Choose the right refund type, apply the restocking rule and close the case in one pass.',
        current: 'New clerks pick the wrong refund type or miss the restocking rule, and a senior clerk redoes the case.',
        evidence: 'Of 140 refunds by new clerks in November, 51 were reopened. For experienced clerks it was 6 of 160.',
        cost: 'Around 12 hours a week of a senior clerk’s time.',
        tried: 'New clerks sat beside an experienced one for a day.',
        createdAt: at,
        updatedAt: at,
      },
      answers: answers({
        'expectations-1': 'yes',
        'expectations-2': 'yes',
        'expectations-3': ['no', 'The rules are spread over three old emails.'],
        'feedback-1': ['yes', 'The senior clerk sends the case back with a comment.'],
        'feedback-2': ['unsure', 'Some come back the same day, some a week later. Check with the senior clerk.'],
        'feedback-3': 'yes',
        'resources-1': 'yes',
        'resources-2': 'yes',
        'resources-3': 'no',
        'consequences-1': 'yes',
        'consequences-2': 'no',
        'consequences-3': 'no',
        'skill-1': ['no', 'None has done a restocking refund without help.'],
        'skill-2': 'no',
        'skill-3': ['yes', 'Every clerk handles 15 or more a day.'],
        'capacity-1': 'yes',
        'capacity-2': 'no',
        'capacity-3': 'yes',
      }),
    },
  },
  {
    expected: 'partly',
    check: {
      questionSetVersion: QUESTION_SET_VERSION,
      request: {
        id: 'sample-incident-form',
        title: 'Supervisors avoid the new incident report form',
        requester: 'Priya Raman',
        requesterRole: 'Health and safety lead',
        affectedRole: 'Shift supervisors',
        headcount: 16,
        desired: 'File the new form before the end of the shift in which the incident happened.',
        current: 'Supervisors send a text or an email instead, and the form is filled in days later or not at all.',
        evidence: '7 of the last 22 incidents have a completed form.',
        cost: 'Two late reports to the insurer this quarter.',
        tried: 'A 20-minute video about why reporting matters.',
        createdAt: at,
        updatedAt: at,
      },
      answers: answers({
        'expectations-1': 'yes',
        'expectations-2': 'yes',
        'expectations-3': 'yes',
        'feedback-1': 'yes',
        'feedback-2': 'yes',
        'feedback-3': 'yes',
        'resources-1': ['no', 'The form does not open on the phones they carry.'],
        'resources-2': ['no', 'It takes 25 minutes, at the busiest point of the shift.'],
        'resources-3': ['yes', 'A text takes ten seconds.'],
        'consequences-1': ['unsure', 'Ask two supervisors what happens after they file one.'],
        'consequences-2': 'no',
        'consequences-3': 'no',
        'skill-1': ['yes', 'All of them completed one at the launch.'],
        'skill-2': 'yes',
        'skill-3': ['no', 'Most see an incident once every few months.'],
        'capacity-1': 'yes',
        'capacity-2': 'no',
        'capacity-3': 'yes',
      }),
    },
  },
]

# Training-request check

[![Site](https://github.com/Y4dd/training-request-check/actions/workflows/site.yml/badge.svg)](https://github.com/Y4dd/training-request-check/actions/workflows/site.yml)

When a manager asks for a course, this helps the person who would build it check first whether training is likely to fix the problem.

**[Open the app](https://y4dd.github.io/training-request-check/)** and choose “Load sample requests” to see finished examples.

<img src="docs/images/result.png" width="760" alt="The result for the request “Warehouse staff skip the pick check”. The verdict is “Training is unlikely to fix this”. Below it, six areas are ranked by a score out of 100: Consequences 100, Feedback 83 and Resources 33 are flagged; Expectations, Skill and Capacity score 0.">

## What it does

1. You record the request: who asked, what people should be doing and what happens now.
2. You answer 18 questions about the job with Yes, No or Unsure, and add notes where they help.
3. You get a verdict, the areas to look at first, things to try, and a list of what you still have to find out.
4. You print a summary for the manager, or save it as a PDF. It fits on one page unless the answers are very long.

<img src="docs/images/summary.png" width="420" alt="The summary sheet for the same request. From top to bottom: who asked and who does the task, the verdict, what to try for each of the three flagged areas, one question still to find out with a line to write on, and the request in the manager’s terms.">

## How a result is worked out

The questions cover six areas, three questions each:

| Area | What it asks |
| --- | --- |
| Expectations | Whether people know what is wanted, and that it matters |
| Feedback | Whether people find out how they are doing in time to change it |
| Resources | Whether the tools, the time and the process let them do it |
| Consequences | What happens to a person who does it right, and to one who does not |
| Skill | Whether people know how to do it |
| Capacity | Whether the job, as designed, is within reach of the people doing it |

1. Each question has one answer that points to a problem. That answer counts 1, Unsure counts 0.5 and the other answer counts 0. A blank question is left out.
2. An area’s score is its total as a share of the most it could be, from 0 to 100. In the picture above, Feedback has two answers that count 1 and one Unsure: 2.5 out of 3, so 83.
3. An area is flagged at 30 or more. Areas are ranked by score, and a tie goes to the one higher in the table, where fixes are usually cheaper.
4. The verdict depends on Skill:

| Verdict | When |
| --- | --- |
| Not enough answers yet | More than 3 questions are blank, or an area has no answers. This is checked first. |
| Training likely helps | Skill is flagged and ranks first, unless people have done the task correctly before. |
| Training may be part of it | Skill is flagged but another area ranks first, or Skill ranks first and people have done the task correctly before. |
| Training is unlikely to fix this | Skill is not flagged. |

You could put the same request to an AI assistant. What you get here is a fixed set of questions that anyone can review and a score that anyone can trace. The same answers always give the same result, and each score on the result page opens the answers behind it.

## Limits

The question set is a draft, version 0.1. A subject-matter expert has not yet reviewed it. Treat a result as a starting point for a conversation, not a diagnosis.

The areas follow a long line of work on performance, notably the job-level factors in Rummler and Brache’s *Improving Performance* (1990) and Gilbert’s *Human Competence* (1978). The questions are written for this tool, in original wording.

## Your data

Requests are saved in your browser and nowhere else. There is no account and no analytics, and the app makes no requests to other hosts. One of the browser tests goes through a whole check and fails if it does.

Clearing the browser’s data deletes the requests, and Safari may do so by itself after about a week without a visit. Settings exports them all to one JSON file, and imports that file again.

## Change the questions

Edit `src/data/questions.ts` and `src/data/suggestions.ts`. The pages, the scoring and “How it works” follow. When a question, its weight or the answer that flags it changes, raise the version and add the change to `CHANGES` with its reason. A change to a suggestion alone does not need that. To add a question:

```ts
// src/data/questions.ts
export const QUESTION_SET_VERSION = '0.2'

// in CHANGES
{ version: '0.2', change: 'Added a question on help, under Resources.', reason: 'Requests from sites with no supervisor on shift.' },

// in QUESTIONS
{ id: 'resources-4', area: 'resources', flagWhen: 'no', weight: 1, text: 'Is there someone to ask when they get stuck?' },

// src/data/suggestions.ts, in SUGGESTIONS: shown when that question is flagged
{ id: 'resources-help', area: 'resources', onlyWhen: 'resources-4', text: 'Name one person to ask on each shift.' },
```

Saved answers are matched by `id`, so a question with a new meaning needs a new one. Then run `npm run check`. A few tests are written for the current questions: if one fails only because the set has changed, update it too.

## Run it

You need Node 24. The browser tests use the Chrome installed on your machine.

```sh
npm install
npm run dev      # http://localhost:5310
npm run check    # types and unit tests
npm run build    # writes dist/
npm run e2e      # browser tests, on the last build
```

- `src/data/`: questions, suggestions, verdicts and samples
- `src/logic/`: scores, ranking and verdict
- `src/screens/`, `src/components/`: what you see
- `src/store/`: saving, export and import
- `docs/specification.md`: what the app has to do

## License

[MIT](LICENSE)

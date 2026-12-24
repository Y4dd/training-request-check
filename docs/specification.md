# Training-request check: specification

A browser tool for the moment a manager asks for training. The user records the request, answers 18 questions, and gets a ranked view of the likelier causes, a verdict on whether training will help, and a one-page summary. Version 1 is a static site with no server and no AI-generated content.

## Goals and users

**Goals**

- A complete check takes under ten minutes.
- Every result traces back to the answers that produced it, so the user can disagree with it.
- The question set, weights and suggestions can be edited without changing code.

**Non-goals**

- It does not diagnose with certainty. It suggests where to look first.
- It does not analyze a whole organization or a process. It looks at one performance problem at a time.
- It does not store anything on a server or generate text with AI in version 1.

**Users**

- **Training coordinator (primary).** Takes requests from managers and decides what the training team commits to.
- **Consultant.** Uses it in a first client meeting to structure the conversation.
- **Requesting manager.** Reads the one-page summary; never uses the tool directly.

**User stories**

1. As a coordinator, I record a request in the manager’s own words so nothing is lost.
2. As a coordinator, I answer a fixed set of questions so I cover every likely cause, not only the one the manager named.
3. As a coordinator, I mark a question Unsure so the tool tells me what to go and find out.
4. As a coordinator, I see why the tool reached its verdict so I can defend or override it.
5. As a coordinator, I send the manager a one-page summary so the next conversation starts from evidence.
6. As a consultant, I reopen a saved request and change answers after I learn more.

## Screens and flow

The flow runs Home, Request, Questions, Result, Summary. The user can move back at any point without losing answers.

**1. Home**

- A list of saved requests showing title, date and verdict.
- Buttons: New request, Import, Load sample requests.
- Empty state explains the tool in two sentences and offers the samples.

**2. Request**

| Field | Required | Notes |
| --- | --- | --- |
| Title | Yes | Short name for the list |
| Requester name and role | No | Appears on the summary |
| Role affected | Yes | Who does the task |
| Number of people | No | Whole number |
| What should people be doing? | Yes | The wanted performance |
| What is happening now? | Yes | The current performance |
| How do you know? | No | The measure or evidence |
| What does the gap cost? | No | Free text |
| What has been tried? | No | Free text |

**3. Questions**

- One area per page, six pages, three questions each.
- Each question has Yes, No and Unsure, plus an optional note.
- A progress bar shows answered out of 18. Unanswered questions are allowed; the result page reports them.

**4. Result**

- A verdict banner with one of four states: training likely helps, training may be part of it, training is unlikely to fix this, or not enough answers.
- One bar per area showing its score from 0 to 100, ranked highest first.
- The top three flagged areas, each with its suggestions.
- A “Find out” list holding every question answered Unsure.
- A “Why this result” panel listing each flagged answer and its note.

**5. Summary**

- A print view that fits one page: the request, the verdict, the top areas, the suggestions, the find-out list and the date.
- Printing uses the browser’s print dialog, which also saves to PDF.

**6. Settings**

- Export all requests to one JSON file, import from one, and clear all data after a confirmation.

## Data model

Questions and suggestions are static data shipped with the app. Requests and answers are the user’s data, saved in the browser.

```ts
type Area =
  | 'expectations' | 'feedback' | 'resources'
  | 'consequences' | 'skill' | 'capacity';

type AnswerValue = 'yes' | 'no' | 'unsure';

interface Question {
  id: string;              // e.g. 'skill-1'
  area: Area;
  text: string;
  flagWhen: 'yes' | 'no';  // which answer points to a problem
  weight: number;          // default 1
  help?: string;           // optional one-line clarification
}

interface Suggestion {
  id: string;
  area: Area;
  text: string;
  onlyWhen?: string;       // optional question id that must be flagged
}

interface TrainingRequest {
  id: string;
  title: string;
  requester?: string;
  requesterRole?: string;
  affectedRole: string;
  headcount?: number;
  desired: string;
  current: string;
  evidence?: string;
  cost?: string;
  tried?: string;
  createdAt: string;       // ISO date-time
  updatedAt: string;
}

interface Answer {
  questionId: string;
  value: AnswerValue;
  note?: string;
}

interface Check {
  request: TrainingRequest;
  answers: Answer[];
  questionSetVersion: string;
}

interface AreaScore {
  area: Area;
  score: number;           // 0 to 100
  flagged: boolean;
  answered: number;
  unsure: number;
}

type Verdict = 'likely' | 'partly' | 'unlikely' | 'incomplete';

interface Result {
  scores: AreaScore[];     // ranked, highest first
  verdict: Verdict;
  findOut: string[];       // question ids answered 'unsure'
  unanswered: string[];
}
```

Store the whole list of checks under one key in `localStorage`, with a schema version number so later versions can migrate old data.

## Scoring, ranking and verdict

All logic lives in pure functions with no access to the screen or storage, so it can be tested alone.

**Scoring**

- A flagged answer counts 1. Unsure counts 0.5. Any other answer counts 0.
- Area score = 100 × (sum of weight × count) ÷ (sum of weights), over the answered questions in that area.
- An area is flagged when its score is 30 or more. Keep 30 as a named constant.
- An area with no answered questions has no score and is listed as unanswered.

**Ranking**

- Rank areas by score, highest first.
- Break ties in this fixed order, which puts the cheaper fixes first: expectations, feedback, resources, consequences, skill, capacity.

**Verdict**

1. **Incomplete** when fewer than 15 of the 18 questions are answered, or any area has none answered.
2. **Training likely helps** when skill is flagged and ranked first.
3. **Training may be part of it** when skill is flagged but not ranked first.
4. **Training is unlikely to fix this** when skill is not flagged.
5. Override: when the answer to “Have they ever done it correctly before?” is Yes, the verdict can never be “likely”. Downgrade it to “may be part of it” and say why on the result page.

**Worked example: “Warehouse staff skip the pick check”**

| Area | Answers | Score | Flagged |
| --- | --- | --- | --- |
| Consequences | All three flagged | 100 | Yes |
| Feedback | Two flagged, one Unsure | 83 | Yes |
| Resources | One flagged (the right way is slower) | 33 | Yes |
| Expectations | None flagged | 0 | No |
| Skill | None flagged; they have done it correctly before | 0 | No |
| Capacity | None flagged | 0 | No |

The verdict is “training is unlikely to fix this”. The top three areas are consequences, feedback and resources, and the find-out list holds the one Unsure feedback question.

## Content

This is a working draft in original wording. Revise it against the primary literature on performance analysis before release, and do not copy items from a published instrument or from course templates.

**Question set (version 0.1)**

| Id | Area | Question | Flag when |
| --- | --- | --- | --- |
| expectations-1 | Expectations | Do the people doing the job know exactly what a good result looks like? | No |
| expectations-2 | Expectations | Has anyone told them this task matters more than the things competing for their time? | No |
| expectations-3 | Expectations | Is there a written standard, example or checklist they can look at while doing it? | No |
| feedback-1 | Feedback | Do they find out how well they did it? | No |
| feedback-2 | Feedback | Does that information reach them soon enough to change what they do next time? | No |
| feedback-3 | Feedback | Is it about their own work, not a team or company average? | No |
| resources-1 | Resources | Do they have the tools, systems and information the task needs, in working order? | No |
| resources-2 | Resources | Is there enough time to do it well alongside the rest of the job? | No |
| resources-3 | Resources | Does anything in the process make the right way slower or harder than a shortcut? | Yes |
| consequences-1 | Consequences | Does anything good happen for the person when they do it right? | No |
| consequences-2 | Consequences | Does doing it right cost them something, such as extra work, lost time or complaints? | Yes |
| consequences-3 | Consequences | Does skipping it or doing it poorly go unnoticed? | Yes |
| skill-1 | Skill | Have they ever done it correctly before? | No |
| skill-2 | Skill | Could they do it correctly right now if it really mattered? | No |
| skill-3 | Skill | Is the task done often enough to stay in practice? | No |
| capacity-1 | Capacity | Could a typical person in this role do it under normal conditions? | No |
| capacity-2 | Capacity | Does the job as designed ask for more speed, load or attention than most people can sustain? | Yes |
| capacity-3 | Capacity | Does the problem show up across most people in the role, not only one or two? | No |

**Suggestions**

| Area | Suggestion | Shown only when |
| --- | --- | --- |
| Expectations | Write the standard down, with one example of good work. |  |
| Expectations | Have the manager state the priority and what can give way for it. | expectations-2 is flagged |
| Feedback | Give each person their own result, weekly or sooner. |  |
| Feedback | Use a simple count or checklist the person can see for themselves. |  |
| Resources | Fix the tool, form or information gap before anything else. |  |
| Resources | Remove or shorten the step that makes the right way slower. | resources-3 is flagged |
| Consequences | Find what the person gains from the shortcut, then remove it or outweigh it. |  |
| Consequences | Have a supervisor notice and acknowledge correct work. |  |
| Skill | Train, with practice and a check against a standard. | skill-1 is flagged |
| Skill | Use a job aid or short refresher practice in place of a full course. | skill-3 is flagged and skill-1 is not |
| Capacity | Redesign the task or its pace. | capacity-2 is flagged |
| Capacity | Look at the individuals concerned before changing anything for the whole role. | capacity-3 is flagged |

**Sample requests**

| Title | Top area | Expected verdict |
| --- | --- | --- |
| Warehouse staff skip the pick check | Consequences | Training is unlikely to fix this |
| New returns clerks process refunds wrongly | Skill | Training likely helps |
| Supervisors avoid the new incident report form | Resources, with skill-3 flagged | Training may be part of it |

Write out the full answers for each sample in the data file, so the samples double as test fixtures.

## Build plan

**File layout**

```text
src/
  data/        questions.ts, suggestions.ts, samples.ts
  logic/       score.ts, rank.ts, verdict.ts, suggest.ts
  logic/__tests__/
  store/       persistence.ts, importExport.ts
  screens/     Home, RequestForm, Questions, Result, Summary, Settings
  components/  shared inputs, progress bar, area bar
```

**Phases**

| Phase | Build | Done when |
| --- | --- | --- |
| 1 | Types, data files and all logic, with no screens | Every acceptance test below passes |
| 2 | Home, Request and Questions screens, saving to the browser | A request can be created, answered, closed and reopened with answers intact |
| 3 | Result screen | Each sample request shows its expected verdict, ranking and suggestions |
| 4 | Summary print view, import and export, sample loader | The summary prints on one page; an export imports back identically |
| 5 | Keyboard access, empty states, README and deployment | Every control works without a mouse; the live demo loads the samples |

**Acceptance tests**

| # | Setup | Expected |
| --- | --- | --- |
| 1 | No question flagged | All scores 0; verdict “unlikely”; ranking follows the tie-break order |
| 2 | All three skill questions flagged, nothing else | Skill 100 and ranked first; verdict “likely” |
| 3 | Only skill-3 flagged, all consequences flagged | Skill 33, consequences 100; verdict “partly”; consequences ranked first |
| 4 | skill-1 answered Yes, skill-2 and skill-3 flagged, nothing else | Skill 67 and ranked first; verdict downgraded to “partly” with the reason shown |
| 5 | All three feedback questions Unsure | Feedback 50; three find-out entries |
| 6 | Expectations and skill both at 67 | Expectations ranked first; verdict “partly” |
| 7 | Only 12 questions answered | Verdict “incomplete”; unanswered questions listed |
| 8 | An area with one flagged question of weight 2 and two unflagged of weight 1 | Area score 50 |
| 9 | resources-3 flagged | The “remove the slower step” suggestion appears; not otherwise |
| 10 | A question added to the data file | It appears in the flow and the scoring with no code change |

## Risks and later versions

**Risks**

- **The verdict is trusted too much.** Word every result as a suggestion, show the answers behind it, and keep the override visible.
- **The question set is weak.** It is a first draft. Have a subject-matter expert review it, and record each change with a reason in the data file.
- **A general AI assistant does the same from a prompt.** The value here is a fixed, reviewable question set and transparent scoring. Keep both visible in the product and the README.
- **Answers are guesses.** The coordinator may not know the job. Unsure is a first-class answer, and the find-out list is part of the result.

**Later versions**

- A link that lets the requesting manager answer the questions directly.
- Follow-up questions generated by AI for flagged areas, kept separate from the scored set.
- An intake form that plugs into the tools a training team already uses.
- History across requests: which causes come up most in which departments.

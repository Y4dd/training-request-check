# Plan

Builds [docs/specification.md](docs/specification.md). One supervisor owns the plan, the shared contract, git and every review. Three lanes build in their own files. The lanes were meant to be separate sessions, which failed to start, so they ran as agents inside the supervisor’s session.

## Status

| Phase | What | State |
| --- | --- | --- |
| 0 | Contract: types, data, routes, tokens, base styles | done |
| 1 | Logic, storage, shared components | done |
| 2 | Every screen | done |
| 3 | End-to-end tests, keyboard, print, narrow screens, README | done |
| 4 | Cross-critique: each lane reviews another lane's screens | done |
| 5 | Publish: GitHub, Pages, live check | done |

## Gaps found in the specification, and what we do

| # | Gap | Decision |
| --- | --- | --- |
| 1 | `onlyWhen` cannot say “skill-3 is flagged and skill-1 is not” | Add `unless?: string` to `Suggestion`: hidden when that question is flagged, and since gap 19 until it is settled |
| 2 | “Fewer than 15 of 18” breaks when a question is added (acceptance test 10) | `MAX_UNANSWERED = 3`. Same result at 18 questions; no screen or rule may contain 18, 15, 6 or 3 as a count |
| 3 | `Result` has nowhere to say the verdict was downgraded (test 4) | Add `downgraded: boolean` and `flagged: string[]` (question ids) |
| 4 | `AreaScore.score` is a number, but an unanswered area has no score | Leave the area out of `scores`; list it in `unansweredAreas` |
| 5 | A flagged area can have no matching suggestion (such as only skill-2 or only capacity-1 flagged, or Unsure answers alone) | One fallback line, kept in the data file: check the answers with someone who does the job |
| 6 | Eighteen Unsure answers count as answered, and give “may be part of it” from no knowledge at all | Keep the rule. Beside every verdict, say how many answers are Unsure and that settling them could change it |
| 7 | No area flagged gives “unlikely” with nothing to suggest | The result says no cause stands out and to recheck the gap itself |
| 8 | “Fits one page” against unlimited free text | Text steps down to a readable minimum. If it still runs over, the screen says so and names the longest answers. Nothing is ever cut silently |
| 9 | No way to delete one request, so loading the samples means clearing everything to remove them | Delete on each row, with Undo |
| 10 | Import does not say what happens to a request that is already there | Merge by id. The newer `updatedAt` wins; the count of added, updated and unchanged is shown. A bad file changes nothing |
| 11 | Pages sites on one account share `localStorage` | One namespaced key. Clearing removes that key only |
| 12 | Two tabs each saving the whole list would erase each other's work | Every save re-reads the stored list and changes one check; the `storage` event refreshes the other tab |
| 13 | Unreadable stored data must not be overwritten | Copy it to a backup key before anything is saved, and say so |
| 14 | A half-filled request is lost on Back | Draft kept in `sessionStorage` until saved |
| 15 | An answer cannot be taken back once a radio is chosen | “Clear answer” on an answered question |
| 16 | “Keep the question set and scoring visible in the product” has no screen | A “How it works” page, generated from the data and constants |
| 17 | A saved check may predate the current question set | Unknown answers are ignored, new questions show as unanswered, and the result says which version it was answered with |
| 18 | A score of 29.6 would show as 30 yet not be flagged | Round once. The flag, the ranking and the screen all use the rounded number |
| 19 | The suggestions table gives advice the answers can contradict: a tool gap when the tools are fine, writing a standard that exists, a refresher before anyone knows they have done the task | Decided by the owner after release. “Fix the tool, form or information gap” needs resources-1 flagged, “Write the standard down” needs expectations-3 flagged, and the refresher needs a Yes to skill-1. Scores and verdicts are unchanged, so the question set stays at version 0.1. The Feedback and Consequences lines still show whenever their area is flagged |

**Not doable here:** the review by a subject-matter expert and the revision against primary literature. The product and README call the question set a draft, version 0.1.

**Left out on purpose:** manual verdict override, sorting and search on Home, and everything under “Later versions”.

## Open questions

For the owner. None of them blocks other work.

- Should “Training may be part of it” also say when it is not known whether they have ever done the task correctly? With another area ranked first and skill-1 open, it says training may help while the only advice under Skill is to ask someone first. Recommended: yes, add that this has to be settled first. Blocks: nothing.
- Should “not enough time” (resources-2) and “people don't know what good looks like” (expectations-1) each get a suggestion of their own? Flagged alone, they show only the general line. Recommended: yes, one line each, such as “Agree what can be dropped or moved to make time for it” and “Go through one good example with them”. Blocks: nothing.
- Should the Feedback and Consequences suggestions also show only when the answers support them? Today Consequences can advise removing the gain from a shortcut when the answers name no such gain, and both areas give definite fixes when every answer there is Unsure. Recommended: yes, by the same rule as gap 19. Blocks: nothing.
- Should a summary with 600 characters in each long answer fit on one US Letter page again? It did until the sheet was shortened for Safari. In Chrome 545 now fits and 560 does not. A4 still fits 600. Recommended: yes, restore it. Blocks: nothing.

## Rules for every lane

- Edit only your own files. Never run a git command that writes. Never edit `package.json`, the lockfile, `src/types.ts`, `src/data/`, `src/routes.ts`, `src/styles/tokens.css` or `src/styles/base.css`: ask the supervisor.
- No new dependency. No requests to other hosts.
- No wording from a course template or a published instrument. Every question and suggestion is written for this project.
- Counts, area names, question text and suggestions come from the data. Screens must work with a 19th question or a seventh page.
- All text typed by a person is shown as they typed it, line breaks included.
- Wording: plain, short, sentence case, suggestions and not certainties. Buttons name what they do.
- Follow the look below, and use the tokens and classes in `src/styles/`. A lane's own styles sit beside its component as `Name.css`, with class names starting with the component's name.
- Run tests for your own folder (`npx vitest run src/logic`). `npx tsc --noEmit` checks every lane's files: fix errors in yours, and ignore errors in a file another lane is still writing. The supervisor runs the full check at each gate.
- Dev servers, from `.claude/launch.json`: supervisor 5310, `lane-a` 5311, `lane-b` 5312, `lane-c` 5313, Playwright 5319. Each port has its own saved data.
- Before reporting, look at your screen at 1280 and 390 wide, light and dark, and use it with the keyboard.

## The look

Public wayfinding signs: airport and station signs that a stranger follows without thinking. The product does the same job: it points to where to look first.

- **Yellow means “go here”**, and nothing else is yellow: the next action, the current place, the areas to look at first. A chosen answer is ink, because it is already made. One `.btn-go` on a screen.
- **Sign panels** (`.sign`) are dark in both themes and carry the few things that direct: the header and the verdict with its ranked areas. Everything else is plain working surface. Never put a sign inside a sign.
- **The signature move** is the result as a direction sign: the verdict in large type with an arrow pictogram, and under it one row per area, ranked, each with its pictogram, name, bar and score. Flagged rows are yellow; the rest are quiet.
- **Pictograms**, one per area, solid shapes on one grid and always beside the area's name. No emoji, no other icon style.
- One typeface, Atkinson Hyperlegible Next. Sizes and spacing come from the tokens. Sentence case. Left-aligned.
- Standard controls that behave as people expect. No cards inside cards, no stripe down one side of a box, no small label above a heading, no gradient, no decorative motion. Movement only shows a change, in 150 to 250 ms.
- Contrast: 4.5:1 for text, 3:1 for controls and bars. A color never carries a meaning alone.

## Lanes

| Lane | Owns | Phase 1 | Phase 2 | Phase 3 | Phase 4 |
| --- | --- | --- | --- | --- | --- |
| A · logic | `src/logic/`, `src/screens/HowItWorks*`, `src/screens/Settings*`, `e2e/` | Scoring, ranking, verdict, suggestions, and all ten acceptance tests | How it works, Settings | Playwright: samples, export and import, one-page print, keyboard, no outside requests | Critiques Result and Summary |
| B · flow | `src/store/`, `src/screens/Home*`, `RequestForm*`, `Questions*` | Persistence, import and export, with tests | Home, Request, Questions | Empty states, errors, focus, narrow screens | Critiques How it works and Settings |
| C · result | `src/components/`, `src/screens/Result*`, `Summary*`, `README.md`, `docs/images/` | Shared components | Result, Summary | Print with the worst realistic content; README with screenshots | Critiques Home, Request and Questions |

The supervisor owns everything else, including `src/App.tsx`, and checks each phase in the running app before the next one starts.

## Done when

- **1:** the ten acceptance tests pass and match the specification’s table, read by the supervisor, plus storage tests for a bad file, a full disk, unreadable data and two tabs.
- **2:** a request can be created, answered, closed and reopened with answers intact; each sample shows its expected verdict, ranking and suggestions.
- **3:** a summary with long answers prints on one page; an export imports back identical; the whole flow works from the keyboard.
- **4:** every material finding is fixed or answered here.
- **5:** the same tests run in CI; the live address loads the samples and shows their verdicts, checked in a browser.

## Review log

Written as the work went on. The repository starts from one commit, so this is the record of the phases.

**Plan, before Phase 1** (reviewed by the supervisor, then by a second model)

- The look was named but not defined. Now under “The look”, with tokens and base styles in the repository.
- `App.tsx` could not compile until every lane had finished. Now every screen, logic function and storage function exists as a typed stub.
- Rounding could disagree with the flag. Decision 18.
- The type check covers all lanes at once, so a half-written file would stop everyone. Lanes now test their own folder.
- Lane A writes both the logic and its tests. The supervisor reads the ten tests against the specification.
- CI was due before there was a remote. Moved to Phase 5.
- Suggested and not done: a design round with the owner, who asked not to be stopped for questions.

**Phase 1**

- The sentence about Unsure answers claimed more than the rules support. It now says that settling them *could* change the result, and is left out while there is no verdict.
- The ten acceptance tests were read against the specification's table, value by value. They match.

**Phase 2**

- “of 100” was repeated on every row of the result. It is now said once above the scores, and on each row for a screen reader.
- Choosing an answer moved the next question down the page. The room for “Clear answer” is now always there.
- The summary turned near-white on white in a dark theme, in the built site only. The sheet carries its own colors now.
- Long answers printed a second page holding only the footer. Write-on lines give way first, then the type size, down to 8 pt.
- The tab title stayed on the old request after a rename.

**Phase 4**

- The printed scores did not say which way they run. “83 of 100” for Feedback reads as praise. The sheet and the sign now say that higher means a likelier cause.
- The sheet dropped every flagged area after the third without a word. It now names them.
- An area flagged by Unsure answers alone looked like a finding. The result, the summary and the verdict's reason now say so.
- A long title without spaces ran off the paper while the page said it fitted. It wraps.
- The sheet told the manager to “answer at least 1 more question”, which is the coordinator's job. It has its own sentence.
- An edit left unsaved was missing from the printed summary with no warning. Every screen of that request now says so.
- Deleting a second request took away the first one's Undo. Each has its own now.
- Closing the tab lost typed text. The browser now asks first.
- “How it works” described the “done it before” rule wrongly in two places. Corrected.
- With only damaged data saved, “Clear all data” was off, so personal text could not be removed. It works now.
- On a phone the first question was below the screen. The area list opens from a button there.
- Yellow was also used for past answers, so the next step did not stand out. A chosen answer is ink now.
- The mark in the header was the arrow of one verdict, on every screen. It is a signpost now.
- Samples looked like real records once loaded. The list, the result and the sheet say they are samples.
- Suggested and not done: ignoring the second click of a double-click everywhere. It would also swallow quick, meant clicks, and nothing is lost without it.
- Not checked: Firefox, Safari, a real phone, a screen reader and a real Windows contrast theme. Contrast themes were emulated, and an automated audit of every screen found no violations.

**Phase 5**

- The same checks passed on GitHub before the first deploy. The live site was then driven in Chrome: the samples show their three verdicts, a summary prints on one page, and there were no errors and no requests to other hosts.

**After release** (three fresh sessions reviewed the finished app without editing it)

- An imported id that cannot be part of an address blanked the app on every visit. Such a file is refused now, and so is a request with a blank required field.
- An edit lost to an older copy when that copy came from a computer with a fast clock. The edit made here now counts as the newer one.
- The reason beside a verdict could call an area a cause when only Unsure answers flagged it. It now says the questions are still open.
- “Know-how is probably not what is missing” clashed with advising a refresher. It now says a full course is probably more than is needed.
- Two feedback questions said “it” and “that information”, which meant nothing alone on the printed sheet. Each has a line of help now. The questions are unchanged.
- The tick boxes on the sheet could mean “yes” or “settled”. They are gone.
- Safari shortens US Letter for a sheet this wide, so every summary would print on two pages there. The sheet is shorter now. This comes from WebKit's source and a simulated page size, not from Safari.
- A sheet just too long for one page printed a blank second one. Fixed.
- Undo ends when the page is left, and now says so.
- Five tests were added for rules that could be broken without any test failing.
- Three suggestions could contradict the answers. The owner decided that each shows only when the answers support it. Gap 19. An agent that had not written the change checked every combination of answers within each area and found no mismatch.
- With skill-1 Unsure or blank, the verdict's reason still called training a reasonable place to start, while the only advice under Skill was to ask someone before choosing a fix. The owner asked for a fix. The reason now says that whether they have ever done it correctly has to be settled before a course is built. The verdict itself is unchanged.

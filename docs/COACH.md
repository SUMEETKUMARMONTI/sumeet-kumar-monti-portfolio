# PrepPath walkthrough

Start with the free check on the home page. On a busy day open Dashboard, set the minutes you have, and finish the first block. The reason above the exercise explains why it was picked.

| Area | How to check it | How it works |
| --- | --- | --- |
| 1. Free check | Choose a hiring type and role without signing in. Try ten questions. | The server calculates a rough result and up to three observed gaps. It withholds an estimate below five attempts. See [Quick Check](QUICK-CHECK.md). |
| 2. Today’s plan | Add an overdue task in Organizer. Set 15 minutes on Dashboard. | daily.ts fits overdue work and practice into the remaining budget. It uses the latest full assessment or saved diagnostic and interview titles. Finished blocks and minutes are browser-local. Unfinished account tasks stay due. |
| 3. Company drives | Select Simulate a company drive, choose a format and submit each section. | mock.tsx gives three minutes per section and reports each cut-off separately. The 36 practice items are reused across formats. Estimates are unofficial. Closing a simulation discards the run. |
| 4. Mistake notebook | Miss an MCQ and review it from Dashboard. Filter by topic, reveal and choose a recall result. | The next review is tomorrow on a miss, or in 3, 7 and then 14 days after successes. The account stores the date and step. Older cards may lack a topic. |
| 5. Crash plans | Open Personal study planner, choose minutes and the 7, 15 or 30 day preset. | plan.ts reserves the end for rehearsal, revisits high-priority drills and broadens longer plans. The planner has its own browser-local checklist and calendar export. |
| 6. Interview | Paste a short project line, hear the question, record, play back and type or dictate the transcript. Select Review transcript, then Retry answer. | Voice uses browser recording with a 90-second limit. Simple wording checks look for ownership, trade-offs and evidence. No accuracy, accent or audio grading. Use HTTPS or localhost and allow microphone access. Device dictation may use its own provider. |
| 7. Share | Complete a full assessment. Expand Share readiness report, create a link, open it in a private tab, revoke and reload. | A random link lasts seven days. Anyone holding it sees the role, company type, date, level and score. Revocation cannot recall copies. |
| 8. Experiences | Submit anonymised advice under Resources. Check the admin queue before and after approval. | Role, date and company type are validated. Basic filters catch some sensitive text. An admin must check confidentiality and approve before other students see it. |
| 9. Applications | Add a Java Developer interview with a date and notes. Expand Prepare for this application. | A title match suggests the role, notes supply keywords, and a date within 30 days pre-fills the planner. Otherwise check the suggested seven-day date. Each job has a separate plan on this device. |
| 10. Offline | Open Profile, wait for Open offline deck and optionally save personal cards. Install from the browser menu. Turn off networking and reload. | A service worker saves only the revision shell. Starter cards work without permission. A saved deck is an unencrypted snapshot, readable after logout until cleared. Clear it before sharing a device. Re-save to update. Offline review does not change account progress. |
| 11. Hinglish | Complete Quick Check and toggle the language above the answer review. | The 24 explanations are keyed by question ID. The answer keys and score stay unchanged. |

## Measurement and trust

Profile offers opt-in analytics. Admin shows counts for starts and submissions of full assessments since consent, first-to-latest score change per learner and target with two results, and distinct roadmap entries completed. Return counts use signed-in workspace loads on exact Indian calendar days 1 and 7 from consent. Compare each with the eligible cohort. Withdrawal deletes participation, visits and task events and excludes the learner’s assessment history. A new opt-in starts a new period.

Quick Check and drive reports use fixed identifiers and reason categories. Keep the round bank order stable. Other signed-in question reports go to the latest 100 issues in Admin. Review dates are shown where known. A missing date remains unknown. Automated seed checks cover structure, numeric answers and 310 fixtures. The legacy bank still needs editorial sign-off. No score predicts a hiring decision.

## Running checks

Use the setup in the README. From backend run `mvn test` with Docker for Testcontainers. From frontend run `npm run build` and `BASE_URL=http://localhost:8088 npm test -- --workers=1` against a disposable deployment with Playwright Chromium installed. The browser journeys create test accounts. Use a production build for offline testing. Flyway V10 through V12 add sharing, moderation and consent tables. Original assessment scoring remains unchanged.

## Short practice sessions

Set Available today to 15 minutes on Dashboard. Start a suggested drill, pause if interrupted, then type or work on paper. Show solution lets you compare your reasoning. I got it credits the planned minutes. Retry tomorrow credits the practice and adds a card to the account’s Mistake notebook. This is self-assessment and leaves readiness unchanged. The timer never auto-submits. The optional scratchpad and timer clear when closed. A missed drill returns as a revision card in place of a duplicate practice question.

Interview keywords now include application notes. A completed application no longer influences the plan. The planner preserves the supplied priority order among gaps with the same job relevance and recent practice status.

Run the focused checks with `BASE_URL=http://localhost:8088 npm test -- tests/focus.spec.ts --workers=1` from frontend.

## Placement toolkit

Sign in, finish target selection and open Dashboard → Placement toolkit. The following tools use your existing profile or temporary inputs. They do not change assessment scores.

| Tool | Try it | How to interpret the result |
| --- | --- | --- |
| Full simulation | Complete three aptitude questions, write a solution, explain a technical decision and answer HR. | Timers are 3, 8, 4 and 3 minutes plus review time. The first round has an answer key. The other three are self-reviewed using checklists. The short run uses fixed prompts. Code stays on the device. For executed tests use Practice with a configured Judge0 sandbox. |
| Eligibility | Enter academic percentages, backlog counts and graduation year against a job notice. | Percentages use minimums, active backlogs use a maximum, year is exact. Blanks stay unspecified. Confirm degree, branch and any other requirements separately. |
| Project viva | Enter a short, anonymised project description. Progress through the six questions. | Rehearse ownership, alternatives, validation, failures, scale and redesign. Compare retries using wording checks. |
| Communication | Record an introduction, play it back and type or dictate the transcript. | Suggestions cover length, specific action and evidence. The browser does not grade accent, delivery or technical correctness. |
| Peer interview | Invite another signed-in student by sending the room code privately. Ask a question, receive an answer and send feedback. Then swap roles. | Six text turns. The server checks membership and turn order. The first other account with the code can join. No public discovery or built-in video. Either participant can delete the room. Access expires one hour after creation. Expired rows are cleaned up on the next room creation. |
| Compare offers | Enter annual CTC, monthly in-hand pay, living expenses, relocation and bond terms for both offers. | First-year cash left = 12 × (monthly in-hand pay − monthly living expenses) − relocation. The exit fee is listed separately. CTC is displayed for context. Taxes and take-home pay are not inferred. |
| Weakness map | Complete a full assessment, then retest on the same target. | The last five reports are shown oldest first. Each cell compares a skill with its required score at that attempt. Repeated gaps appear first. |
| Countdown | Set an application to Interview and save its date and skill keywords. | The nearest open interview drives the recommended action. Within three days the plan favours job skills and project practice. With one day or less it favours project and HR rehearsal within the time available. |

### Peer room implementation

Flyway V13 creates peer_rooms. Use POST /api/v1/peers to create a room. The room path is /api/v1/peers/{code}. POST to its /join subpath to claim the guest seat. GET the room to receive turns. POST a zero-based step and message to append a turn. DELETE closes the room for both accounts. The UI polls every 3.5 seconds during an active exchange. Messages are stored on the server and are readable by the two participants. Avoid confidential information. Room codes may also appear in server access logs.

The browser tests in tests/placement.spec.ts exercise the tools with separate accounts. tests/work.spec.ts also verifies the map and countdown with saved assessment and application data. IntegrationTest checks all six turns and rejects a third user.

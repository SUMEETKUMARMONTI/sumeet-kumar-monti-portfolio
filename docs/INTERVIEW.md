# Explaining PrepPath

## A two-minute walkthrough

Start with a student account. Choose Java Developer, Service-Based and ₹25–30k. Show the estimates and the self-rating column. Explain that confidence is separate from measured performance. Answer a few questions, refresh the page, and resume. Submit the assessment. Walk from a missed question to its revision entry, then generate the roadmap. Change weekly hours and regenerate to demonstrate the scheduling trade-off. Show the administrator’s editable matrix and a draft question. Only demonstrate AI and Judge0 as live services if you have actually configured them.

## Architecture decisions

**Why a modular monolith?** One API and one database keep transactions, logs and deployment manageable. The course catalog, assessments, personal tools, authentication and coaching have separate packages. If judge requests ever dominate traffic, a job queue and separate worker would be a reasonable next change. Collect latency and concurrency data first.

**What happens after login?** Spring verifies the BCrypt hash. The browser holds the signed access token in memory and sends it in the Authorization header. The server verifies the signature, expiry and account status. The refresh cookie is HttpOnly and SameSite Strict, with a random value whose digest is stored in PostgreSQL. Refresh deletes the old row and inserts a new one in one transaction. Logout revokes refresh. A previously issued bearer token may still work for its remaining 15-minute lifetime.

**How is access controlled?** Public registration always creates a student. The security filter chain maps a signed role to a Spring authority. Admin routes require ADMIN. Student queries derive the user ID from the authenticated principal. In the integration test a second user cannot read another user's attempt even with its exact ID.

**Why JPA and SQL together?** Accounts have a straightforward entity lifecycle, so a JPA repository works well. The question selector, aggregate history and attempt locking benefit from explicit SQL. Spring JDBC binds parameters. Both use the same datasource. This reduces mapping code but couples those queries to PostgreSQL.

**Where is the transaction boundary?** Saving an answer locks an attempt row, checks ownership, deadline and question membership, then updates the answer map. Submission locks the same row. When a report already exists the service returns it. This protects against two tabs submitting together. A partial unique index also prevents two open attempts per user. A server deadline survives refresh. Expired tests are finalized on access, so no scheduled background job is required.

**Why snapshot questions?** Regrading against a mutable question bank makes old marks unreliable. Each attempt freezes questions, choices, answer keys and requirements. The API converts this snapshot to a restricted DTO. The storage trade-off is larger rows and harder cross-attempt analysis. At higher volume I would normalize immutable question versions and index each answer.

**Explain the calculation.** Take two weights of 80 and 20 and scores of 100 and 40. The weighted score is 88. If the second skill is mandatory and requires 80, the label is Nearly Ready. The unmet requirement remains visible. The estimated time for that skill, given 20 planned hours, is ceil(20 × 40 ÷ 80) = 10 hours. A five-hour study week gives two weeks. Test this in ScoringTest.

**How does the roadmap work?** The service sorts gaps by mandatory status and weighted deficit. It schedules the highest priority skill whose outstanding prerequisites are already planned. It repeats until the list is empty. The admin editor rejects cycles and unknown prerequisites. Scheduling uses one-hour blocks. The hours are estimates and do not account for holidays or individual learning speed.

**How does AI stay bounded?** Spring AI sends a versioned task instruction and a separate JSON user message. Structured replies go through Bean Validation and additional checks for plan length and answer options. Usage is reserved under a row lock before a call. External calls have a deadline. The model has no tools or database access. AI drafts need an administrator's explicit decision. Prompt separation reduces injection risk but cannot establish that a model's statements are true. Never let the assistant override scores.

**How does coding work?** The application sends source and a test input to a separately managed Judge0 instance. The reference output remains in the API. The sample can show output. Hidden runs return aggregate counts. SQL uses a fresh SQLite schema per case. A synchronous request is easy to follow, but a slow sandbox can occupy HTTP workers. A production judge needs its own capacity controls, isolation, patching, network restrictions and cost budget.

**What do you test?** Pure JUnit tests cover thresholds and the mandatory gate. Mockito tests exercise a missing sandbox. A stub HTTP judge checks output comparison. Testcontainers starts a fresh real PostgreSQL instance and exercises Flyway, authentication and attempt ownership through MockMvc. Playwright drives React against the running API. A stub demonstrates a contract, not external service availability.

**What is still limited?** Three MCQs per skill give a coarse estimate. Mirrored concept prompts can make recognition easier. Difficulty and salary matrices are editable assumptions. The standard benchmark measures MCQs. The optional mixed assessment adds a short answer and two judged items. A better calibrated system would use expert-reviewed scenarios, more items, and independent outcome data. Do not present readiness as a hiring prediction.

## How I would demonstrate the upgrade

Open the guest studio and show the empty readiness state before taking a test. The ring only uses a Quick Check result. Practice accuracy counts retries, so it is a study signal and never replaces the Java assessment score. A five-question set stays fixed after the first answer of the day. Previously missed diagnostic items take priority. Search and topic practice also include the larger on-demand library.

**How did you avoid losing progress?** The local record keeps its existing key and compatible optional fields. New bank items use a stable ID derived from the normalized prompt, separate from the original 24 numeric IDs. The exporter fails on duplicate prompts, identity collisions or invalid options. Existing migrations are unchanged. Rewording a prompt changes its identity and requires an explicit mapping if bookmarks should carry forward.

**How does review work?** A miss sets a next-day review. Early corrections remove the immediate error but keep the future review. Correct scheduled attempts extend the interval. The notebook does not send notifications. The weekly chart counts unique attempted items, and the activity grid retains 28 dates.

**What is shared?** A browser user must explicitly copy a short text preview. Server reports use the existing revocable seven-day links. Demo activity is illustrative. Browser data is per device and can be lost if storage is cleared.

**How does the app stay small?** The larger practice bank loads only on a library action. The page renders one item at a time. The server question list is paginated, with the existing skill, kind and status index supporting question selection. Nginx compresses JSON and caches library responses for an hour. Docker rotates each service's output at 5 MB with two files. The AI panel retains at most ten recent messages and supplies at most four prior messages, truncated to 4,000 characters. No credentials are included in the frontend.

**What did testing reveal?** A mobile navigation shortcut competed with login and signup at 360 px. Restricting the extra shortcut to the standalone edition cleared the overflow. Docker's copy of the PostgreSQL image exceeded the workspace disk. For this run, an isolated database on PostgreSQL 17 exercised the same integration test bodies. The normal CI suite still uses Testcontainers.

### Measurements from the release candidate

| Measurement | Before | After |
| --- | ---: | ---: |
| Main practice JavaScript, gzip -9 equivalent | 138,177 B | 141,368 B |
| Main practice CSS, same compression | 20,582 B | 21,097 B |
| Guest question library, separate gzip transfer | 0 B | 30,084 B |
| PostgreSQL database on the original instance | 10,598,067 B | 10,598,067 B |
| Active PostgreSQL questions | 828 | 828 |

The library is a projection of 630 existing MCQs. It is not 630 new questions. Practice Studio also retains the original diagnostic bank. Timed hiring tracks reuse the existing question sets and estimated cutoffs. Bundle measurements exclude fonts, the hero illustration, separate studio stylesheet and optional chunks. Compare like for like by compressing each emitted file with Python gzip.compress at level 9. The local database footprint includes indexes and system catalogs and can vary by installation.

The public release files total 1,821,889 bytes before the optional source ZIP. The complete frontend including the locally hosted Monaco assets totals 16,021,431 bytes versus 15,746,566 in the earlier build. Monaco and chart components load only when requested. These are disk measurements rather than a first-page transfer or Lighthouse score.

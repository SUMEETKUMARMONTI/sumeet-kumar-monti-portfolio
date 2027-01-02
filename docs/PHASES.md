# Guided code tour and verification

The project was implemented in a continuous pass. Each section below is a small demonstration you can repeat. Use disposable local accounts and test data.

## 1 · Identity

AuthController validates requests. AuthService checks passwords and issues short-lived tokens. Security builds the filter chain. Flyway V1 defines accounts and sessions. The frontend api.ts handles token refresh.

Register, reload, then sign out. A signed-out GET /api/v1/profile should return 401. A student requesting /api/v1/admin/overview should receive 403. A duplicate student email should return 409. No public form assigns the admin role.

## 2 · Career catalog

Choose a role, hiring type and band in Profile. Assessment should show a different matrix as you change target. Record your confidence from 1 to 5 and save. On the admin account try a matrix with a missing prerequisite or a total other than 100. It must fail. Save a new MCQ draft, look for it in the review queue and approve or retire it. A draft cannot be selected for an assessment.

Catalog loads requirements and questions. V3 contains editable estimates for 36 combinations. The independent seed check counts every combination and detects cycles. The question set includes mirrored pairs, which are distinct prompts about the same concepts. A topic can recur before an identical question does.

## 3 · Measurement

An assessment draws three MCQs per required skill. The server chooses one easy, one medium and one hard, preferring unseen questions, then older questions. A target with 15 skills has 45 questions. The clock is one minute per MCQ. The mixed option adds one short answer and two sandbox tasks with an extra hour. A practice quiz measures only its single topic and does not replace the readiness report.

Start a quiz, select an option and wait for Saved. Reload and resume. Try submitting an incomplete attempt. Skipped items count as wrong. The score is the weighted mean of per-skill percentages. The mandatory rule changes the label only. Open Progress to revisit the result. A target's history stays separate from another target's chart.

## 4 · Daily study

Generate the plan from Roadmap. The scheduler considers prerequisites, mandatory gaps, estimated hours and weekly capacity. Completed blocks survive regeneration. Completed tasks and submitted attempts count toward the streak using the server calendar. Review a missed question in Organizer, add a note, bookmark a resource and record a job stage. Resource search accepts several words, for example SQL English Practice. The admin link checker checks a supplied library ID on approved HTTPS hosts without following redirects.

## 5 · Coaching

Read prompts/v1 and Coach.java together. The service loads relevant report and task data, checks quota and validates a structured reply. Try AI disabled before configuring a model. Review guides, saved explanations, local résumé matching, roadmap generation and practice remain available. Restart with AI enabled, request a weekly plan, and verify that seven actions are returned. Generate an MCQ from the admin page and verify it remains a draft.

## 6 · Sandbox

Configure the separate judge as described in the README. From Practice choose a coding or SQL question. A nonempty source draft saves to PostgreSQL. Resume it and compare Run sample to Submit for grading. In a mixed attempt submit the code item before submitting the entire test. Skipping an ungraded item scores zero. A missing judge must return 503 and must never result in local execution.

## 7 · Release

Review the workflow under .github/workflows. Reproduce the checks in the README. Compare the database schema in Flyway with ARCHITECTURE.md. Capture screenshots with Playwright using a fresh disposable student. Before presenting, disable or configure optional features, keep secrets out of the repository, and explain the limitations in INTERVIEW.md.

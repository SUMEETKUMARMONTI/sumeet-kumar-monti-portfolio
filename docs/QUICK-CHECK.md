# Quick Check

From the signed-out homepage, choose **Free 10-minute check**, a company type and a role. The timer starts when questions arrive. Reloading in the same tab preserves the deadline. Closing the tab can discard the guest session. A connection is required to fetch questions, submit answers and report issues.

## Reproduce the example

Choose Mass hiring and SDE. Pick the following options from top to bottom, numbered 1 to 3.

    1 1 1 1 1 3 1 1 1 3

Expect six correct answers, four misses and no skips. Reasoning comes first with two misses. Aptitude and Programming follow with one each. Expand the first exercise and compare your reasoning. Choose **New check** to reset the guest result.

For account saving, choose **Create account to save** or **Sign in to save**, then **Save my result**. Look for the saved check on onboarding or Dashboard. Only the most recent confirmed submission is retained per account. It is separate from assessment history. Guest responses and results use sessionStorage, so clear the result on a shared device.

## How it works

- The company type selects four practice topics. The role selects a fifth. Each topic contributes two original multiple-choice items. The same selection repeats on a retake.
- QuickCheck.java holds the reviewed keys and scores in Java. Skips count as zero but do not count as evidence of weakness. With fewer than five attempted questions, the app withholds the percentage. Otherwise it awards ten points per correct answer. This is an uncalibrated sample, not an employer cutoff or hiring prediction.
- Wrong answers are grouped by topic, sorted by number missed and then by question order. At most three topics receive practice prompts. No missed answers means no inferred gaps.
- QuickController serves public questions without answer keys. It returns keys and explanations after submission. The client timer is intended for self-practice only. QuickRepository stores submissions by authenticated user ID and aggregates issue reports by question and reason. Flyway V9 creates two tables.
- Use **Report a problem** on an item to send a category without free text. In Admin, review the flagged item, key and explanation. **Mark reviewed** closes the report. Corrections to the bank require a code change. Keep IDs and option order stable for saved responses.
- The review dates record the authoring pass. There is no independent expert certification. The diagnostic items and reports are separate from the existing full question bank.

## Tests

Run Maven tests from backend with Java 25 and Docker. For browser tests use the running app and the frontend Playwright suite. The Quick Check tests cover refreshing, timing out, practice explanations, explicit saving and restoring the saved result. Integration tests use an isolated database.

# Question review batches

Use the CSV files for author review. The first 21 topic batches contain 30 MCQs each. Additional files cover code, interviews, short answers and SQL. The original source for each row is in scripts/facts.txt or scripts/seed.py. The generator preserves forward and reverse variants and some repeated numerical formats. Values beginning with spreadsheet operators are escaped for display.

Every MCQ has four distinct options including exactly one stored key. The generator builds keys for conceptual questions from the supplied factual pair. Reverse prompts use the matching concept. The numeric verification script independently recomputes the 60 quantitative and reasoning answers. This verifies consistency and arithmetic but cannot establish that a distractor is never plausible. Difficulty is estimated. No independent subject expert approval is claimed.

For editorial changes, search the question in Admin, retire it and submit the corrected version as a new draft. Check distractors, phrasing, technical version assumptions, accessibility and difficulty before approval. Never edit Flyway migrations applied to a shared database.

These files include answer keys. Do not copy them into frontend/public or use this public practice bank as a high-stakes hiring exam.

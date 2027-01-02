# PrepPath AI setup and testing

This feature runs in the authenticated React and Spring Boot application. The static Vercel site does not host the API. Use the Docker setup in README.md. Set the following in the private backend environment file after running the setup script and before starting Compose. For existing setups, replace the previous AI_PROVIDER entry. Restart the backend after a configuration change.

```dotenv
AI_ENABLED=true
AI_PROVIDER=cloud
GEMINI_API_KEY=
GROQ_API_KEY=
GEMINI_MODEL=gemini-3.1-flash-lite
GROQ_MODEL=llama-3.1-8b-instant
AI_DAILY_LIMIT=30
AI_TIMEOUT=20
AI_MAX_TOKENS=1100
AI_BACKOFF_MS=30000
AI_CACHE_SIZE=64
AI_CACHE_MINUTES=60
```

Keep both keys outside Git and frontend variables. Leave AI_ENABLED=false for offline use. The cloud route skips a provider with no key. Existing ollama and hosted profiles still work. Enable only free projects if zero spend is required. Model availability, data-use terms and limits depend on the provider and project. A PrepPath quota does not enforce a billing cap. Check the provider dashboards before enabling traffic.

- [Gemini OpenAI compatibility](https://ai.google.dev/gemini-api/docs/openai) and [pricing](https://ai.google.dev/gemini-api/docs/pricing)
- [Groq compatibility](https://console.groq.com/docs/openai) and [rate limits](https://console.groq.com/docs/rate-limits)

## Try it

1. Sign in as a student and open the mock interview. Pick HR or Technical.
2. Paste your résumé into the skills field. Review the detected tags and remove any you do not want to share. The résumé field is never sent. A résumé without recognized tags can still use bank questions.
3. Give consent and generate a question. Enter an anonymized answer. Avoid personal details in answers. The server removes common contact patterns as a second line of defense, but cannot recognize every name or address in free text.
4. Review feedback and a suggested answer. Use Retry this answer to compare the next attempt or Answer follow-up to advance. Only the previous answer is included on retry. The four English keyword groups each contribute 25 points. They measure the presence of context, action, reasoning and evidence. They cannot determine factual correctness or predict job performance. No readiness scores change.
5. Use Report AI feedback to increment an anonymous counter. Admin → AI operations shows in-memory activity since startup, including aggregate reports. Reports contain no transcript or explanation. Restarting clears counters and the cache.

## Reliability

A quota check locks the user row and records one request per uncached interaction before calling providers. One interaction can make up to two provider calls. Timeouts apply per provider. A 429 pauses that provider for the configured interval or a longer numeric Retry-After (up to an hour). The fallback also handles transport errors and invalid structured results. There is no automatic paid upgrade. Interview caching covers only the opening keyed by approved tags and mode. Study help separately caches hints and explanations by question content and language. Answers, feedback and retries never enter that cache. The validated feedback is rendered as plain text in one response. The saved review guide remains available without a provider.

Run `mvn -f backend/pom.xml -Dtest=InterviewTest test` to exercise the Spring AI adapters against local mock HTTP endpoints. For the browser test run the Vite dev server and `npx playwright test tests/interview.spec.ts tests/help.spec.ts` from frontend. Neither test needs provider credentials. The new POST /api/v1/ai/interview input is structured (mode, tags, consent, question, answer, previous). Update the client and server together. The API rejects the previous generic text-only interview body.

## Try the other features

- Submit code to Judge0, finish the attempt and select **Review submitted code**. Migration V14 retains the latest graded source per problem separately from editable drafts. The provider receives the problem, language and submitted code on request. Avoid secrets. Previous results without a source snapshot cannot be reviewed. No code executes in the AI service.
- Review an incorrect answer after submitting. Reveal hints one at a time or open the saved solution directly. Choose **Explain simply** in English or Hinglish. Generic local hints and the original solution are available during provider outages. The API checks ownership and completion before retrieving question data.
- Paste a résumé and job description into their separate fields. Check the recognized tags. Local comparison works without sending either document. After confirmation, Java compares approved tags and requests a three-step practice plan. Tag detection can miss synonyms and limits each list to twelve.
- Select **Dictate answer** on a supported browser over HTTPS or localhost. Browser speech recognition may process audio remotely. Check and edit the transcript before submitting. The PrepPath backend receives no audio. Typing always works.
- Ask the mentor a question. The backend streams newline-delimited JSON using up to four recent chat lines, 4,000 characters, score, priorities and three pending roadmap titles. Disable response buffering on reverse proxies for this route. A failed stream may switch providers before the first chunk. After output starts the chat asks for a retry instead of merging answers.

Run CHECK_AI_OFFLINE=1 python3 scripts/smoke.py against an isolated local deployment with AI disabled. Set BASE_URL to the backend origin if using a port other than 8088.

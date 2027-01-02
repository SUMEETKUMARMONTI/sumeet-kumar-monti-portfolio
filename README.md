# PrepPath

**A daily placement preparation workspace for Indian IT freshers.** Start with a ten-minute diagnostic, practise a weak skill and build a study plan around the time you have. Scores are practice estimates, never predictions of employment.

[Try the public practice edition](https://sumeet-kumar-monti.vercel.app/preppath) · [Feature walkthrough](docs/COACH.md) · [Architecture and ER diagram](docs/ARCHITECTURE.md) · [Interview guide](docs/INTERVIEW.md)

## Two-minute walkthrough

1. Open [Practice studio](https://sumeet-kumar-monti.vercel.app/preppath#practice) and select **Try demo**. The example profile is isolated in memory. Exit to return to your own browser progress.
2. Search for DBMS, open a question, save it and try a wrong answer. The Mistakes tab keeps it for review. Successful scheduled recalls increase the delay to 3, 7 and then 14 days.
3. Complete Quick Check to see a rough readiness estimate for this tab. Expand **Skill map & badges** to preview an optional share. Copying the summary does not publish it.
4. Open **Résumé & job description match**. The browser checks keywords locally. The authenticated application also supports optional AI analysis. Never paste sensitive information into a shared device.

Practice Studio stores up to 28 days of question IDs and aggregate skill counters locally. The browser demo does not create a server account. Full accounts use the setup below. Public practice answers are visible to learners. Do not use this bank for secure hiring decisions.

![PrepPath practice dashboard](docs/screenshots/practice-dashboard.jpg)

| Edition | What you get |
| --- | --- |
| Public browser edition | Quick Check, timed hiring rounds, study planner, interview rehearsals and offer comparison. Browser storage is device-specific. |
| Full local app | Accounts, database, skill reports, adaptive daily practice, mistake notebook, applications, peer interviews, consent controls and admin tools. AI and Judge0 are optional. |

## Run locally

Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) with Linux containers or Docker Engine with Compose v2.24+. Start Docker. The first build downloads dependencies and needs several GB of free disk space. The containers include Java 25, Maven, Node 24, PostgreSQL 17 and Nginx.

Download and extract the source ZIP or clone the repository. Open a terminal in the directory containing `docker-compose.yml`.

**macOS, Linux or WSL** with OpenSSL

```sh
sh scripts/start.sh
```

**Windows PowerShell** with Docker Desktop

```powershell
.\scripts\start.ps1
```

The launchers create random local credentials on first use and keep your existing .env on later runs. To run manually use `sh scripts/configure.sh` once, then `docker compose up --build -d`.

1. Open [localhost:8088](http://localhost:8088). Allow the backend time to start.
2. Try **Free 10-minute check** or **Get started** to register a student. No API keys are needed for the core app.
3. Select a role, hiring type and salary range. Choose **Dashboard → Placement toolkit** for a simulation.
4. Use [Swagger UI](http://localhost:8088/swagger-ui/index.html) to inspect the API.

| Situation | Command or fix |
| --- | --- |
| Starting again | `docker compose up -d` |
| New code | `docker compose up --build -d` |
| Stop while keeping the database | `docker compose down` |
| Blank page or 502 | `docker compose ps` then `docker compose logs --tail=80 backend` |
| Port 8088 in use | Change only the host port in the frontend port mapping. Open that port and use the manual startup command. |
| Windows script blocked | Use the WSL command with Docker Desktop integration enabled. |
| Database login fails after changing .env | Restore the original database password. Existing PostgreSQL volumes keep their initial credentials. |

Keep .env private. The web port binds to localhost by default. Do not expose the development stack directly to the internet.

| Local account | Password source |
|---|---|
| demo@preppath.test | DEMO_PASSWORD in your .env |
| admin@preppath.test | ADMIN_PASSWORD in your .env |

The demo includes a selected target and an example task. Registration only creates students. Demo and admin provisioning happens on first startup with a password of at least 10 characters. Changing environment values later does not reset existing accounts. Keep the admin password private and use a fresh database without demo credentials for production.

## Low-disk runtime option

Use Java 25 LTS, Maven 3.9+, Node.js 24 and Docker. Compile on the host to avoid pulling build-stage images. If you already ran the setup script, keep your existing .env.

```sh
mvn -B -f backend/pom.xml verify
(cd frontend && npm ci && npm run build)
sh scripts/runtime.sh
```

The runtime script mounts only the built JAR, static assets and Nginx configuration. Use the same Compose files when stopping.

```sh
docker compose -f docker-compose.yml -f compose.runtime.yml down
```

For separate development processes, run PostgreSQL 17 on localhost with a database named prep. Export DB_PASSWORD, JWT_SECRET and COOKIE_SECURE=false. Override DB_USER and DB_URL if needed. Run `mvn -f backend/pom.xml spring-boot:run` and `cd frontend && npm ci && npm run dev` in separate terminals. Vite proxies /api to localhost:8080. No cross-origin configuration is required.

## Optional integrations

For Gemini with Groq fallback, follow the [AI setup and testing guide](docs/AI-INTERVIEW.md). All cloud credentials belong in the backend environment.


Core assessments, roadmap, organizer, local résumé keyword comparison, interview practice guides and resources work when AI and code execution are disabled.

| Setting | Local Ollama | Hosted OpenAI |
|---|---|---|
| AI_ENABLED | true | true |
| AI_PROVIDER | ollama | hosted |
| AI_URL | http://host.docker.internal:11434 | https://api.openai.com |
| AI_MODEL | qwen3:8b or an installed chat model | A chat model enabled on your account |
| AI_KEY | ollama | Your API key |

Both profiles use Spring AI's OpenAI-compatible chat client. Use a base URL without /v1. Run `ollama pull qwen3:8b` on a suitable machine for the example model. For native Java set AI_URL=http://localhost:11434. For Docker, the server must accept connections from the backend container. Restrict that access to trusted machines. The server enforces AI_DAILY_LIMIT and AI_TIMEOUT in seconds. Invalid output and timeouts trigger an unavailable response. Attempts count toward quota even if a provider fails. No cloud AI account or paid usage is bundled. Avoid sharing sensitive text. Hosted providers receive the supplied content and relevant learning context.

Set JUDGE_URL to a trusted, isolated Judge0 CE base URL and JUDGE_TOKEN if your installation uses X-Auth-Token. It must support synchronous submissions and language IDs 62 (Java), 71 (Python), and 82 (SQLite). Confirm these against your deployment. SQL uses SQLite fixtures, not the application PostgreSQL database. Submit a complete Java Main class, Python script or SQLite query. Expected output uses standard line endings and pipe-delimited SQLite columns. The server requests disabled networking and bounded CPU, wall time and output. Enforce these settings in the judge itself. Never run the judge with access to application data or secrets. Judge0 is a separate deployment and is not started by Compose. Without it, code and SQL drafts can be saved, and execution reports an unavailable service. Use the standard assessment if the judge is offline.

## Verification

The [question review batches](docs/review/README.md) contain answer keys. Keep them out of the static web root. Run `python3 scripts/smoke.py` against a disposable local deployment on port 8088 for an API journey including mixed-test draft persistence, server-side scoring and application tracking.

```sh
python3 scripts/verify.py
mvn -B -ntp -f backend/pom.xml verify
cd frontend
npm ci
npm run build
npx playwright install chromium
BASE_URL=http://localhost:8088 npm test
```

The first command regenerates the baseline seed files from fixed authoring inputs, checks prerequisites and scores, and independently verifies all numeric and programming fixtures. Use a clean checkout. Testcontainers requires Docker. The Playwright test uses the running application and creates a new student, task and practice attempt. Run against a disposable development database. For an installed Chromium set CHROMIUM_PATH to its executable. The workflow under .github/workflows repeats checks when pushed to GitHub.

![Resumed practice quiz](docs/screenshots/quiz.png)

<img src="docs/screenshots/mobile.png" alt="Mobile dashboard" width="300">

## Scope and deployment limits

The seed includes 630 MCQs across 21 skills, 21 exact-term items, 107 interview prompts, 40 coding exercises and 30 SQL exercises. The MCQs include forward and reverse concept pairs and numeric variations. Automated checks do not establish expert review, difficulty calibration or an employer's actual hiring policy. AI-created items enter the draft queue. Resource links start unverified. An administrator can check a link without following redirects. A successful HTTP response cannot establish content quality.

The dashboard uses persisted activity. AI messages stay in the current screen. Server-side code drafts persist with attempts. Self-ratings never inflate scores. The mixed test includes executable problems. An unanswered question scores zero. The application stores personal notes and code drafts in its database. Use local sample data for a demo.

This configuration binds the web service to loopback. Before hosting externally, use a TLS reverse proxy, set COOKIE_SECURE=true, restrict Swagger and administrative access, provision backups, add retention and rate-limit policies and test any external processors. Never expose a development database or reuse example credentials.

### Prebuilt release

If your download contains backend/target/preppath-1.0.0.jar and frontend/dist, you can skip Maven and npm for first launch. Run `sh scripts/configure.sh` followed by `sh scripts/runtime.sh`. Docker will pull the PostgreSQL, Temurin and Nginx runtime images. This uses the same application as the source build. No database, personal records or .env are included.

## Public practice build

For static hosting, run `npm ci` and `npm run build:practice` inside frontend. Serve the generated practice-dist folder from the root of an HTTP site. The standalone build uses the public questions in src/practice.json, without credentials or private records. Regenerate this snapshot after diagnostic changes using `python3 scripts/export-practice.py` with the local backend running. To reproduce the hosted download, put the sanitized project archive at practice-dist/PrepPath.zip and copy the legacy browser dashboard from docs/classic to practice-dist/classic. The public edition does not connect to your local database.

### Rebuild the public edition

Run `python3 scripts/practice_bank.py` in the project root. In `frontend`, run `npm ci` and `npm run build:practice`. Back at the root, `python3 scripts/vercel_static.py frontend/practice-dist /tmp/preppath-stage` stages a fresh directory for a Vercel site serving it under `/preppath`. Put the sanitized project download at `PrepPath.zip` inside that directory before deployment. Exclude .env, database dumps, credentials, local dependencies, test outputs and pending editorial drafts from the archive. The browser edition is for self-study. Use Docker Compose when you need authentication, synced progress, Spring AI or Judge0.

The deployment uses the existing independently configured Vercel portfolio. Editing this source alone does not republish the static copy. Keep the runtime environment file private. The default Docker services bind the web port to localhost.

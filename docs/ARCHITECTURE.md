# Architecture and database

Each HTTP request crosses Spring Security before reaching its controller. Controllers bind user input to records. Services manage workflows, transactions and scoring. Repository objects load accounts, catalog data and attempts. Some small CRUD handlers use JdbcTemplate directly. Errors are mapped centrally by Errors.java.

```mermaid
flowchart LR
  Browser[React and TypeScript] --> Edge[Vite or Nginx]
  Edge --> Auth[Spring Security]
  Auth --> API[Spring MVC controllers]
  API --> Services[Application services]
  Services --> Engine[Pure Java scoring]
  Services --> Repo[JPA and JDBC]
  Repo --> Database[(PostgreSQL)]
  Flyway --> Database
  Services --> AI[Spring AI]
  AI --> Provider[Ollama or hosted API]
  Services --> Sandbox[External Judge0]
```

## Physical ER diagram

```mermaid
erDiagram
  TARGETS ||--o{ REQUIREMENTS : specifies
  TARGETS o|--o{ USERS : selected
  TARGETS ||--o{ ATTEMPTS : evaluates
  USERS ||--o{ SESSIONS : authenticates
  USERS ||--o{ RATINGS : estimates
  USERS ||--o{ ATTEMPTS : takes
  USERS ||--o{ SEEN : tracks
  QUESTIONS ||--o{ SEEN : appears
  USERS ||--o{ ENTRIES : owns
  USERS ||--o{ ACTIVITY : earns
  USERS ||--o{ AI_USAGE : requests
  USERS ||--o{ AUDIT : administers
  TARGETS {
    int id PK
    text role
    text company
    text band
  }
  REQUIREMENTS {
    int target PK,FK
    text skill PK
    int weight
    int required
    text prerequisites
  }
  USERS {
    bigint id PK
    text email UK
    int target FK
    text role
  }
  ATTEMPTS {
    bigint id PK
    bigint uid FK
    int target FK
    text items
    text requirements
    text answers
    text report
  }
  QUESTIONS {
    bigint id PK
    text skill
    text kind
    text status
    jsonb tests
  }
  ENTRIES {
    bigint id PK
    bigint uid FK
    text kind
    date due
  }
  RESOURCES {
    bigint id PK
    text skill
    text url
    text status
  }
```

Skill names are shared labels across requirements, resources, ratings and questions. They are not relational foreign keys. Roles, company categories and bands are flattened into 36 unique target rows. Entries share a small CRUD schema for dated tasks, revision, bookmarks, notes and applications. Reports and item snapshots are serialized by the backend. Chats are transient. These simplifications reduce joins and entity count compared with the initial conceptual diagram.

## Request map

Open Swagger UI through the same origin at /swagger-ui/index.html for current paths and schemas. Use POST /api/v1/auth/login and paste the returned token under Authorize.

| Path under /api/v1 | Behavior |
|---|---|
| auth/register, login, refresh, logout | POST. Refresh and logout require X-PrepPath set to 1 |
| profile | GET or PUT name, target and hours |
| targets, targets/{id}, ratings | GET catalog and self-ratings. PUT ratings as a skill to rating object |
| attempts | GET history. POST without parameters for benchmark, or supply skill and kind for practice |
| attempts/{id} | GET and resume |
| attempts/{id}/{qid} | PUT answer object with value field |
| attempts/{id}/submit | POST for idempotent scoring |
| attempts/{id}/execute | POST source, language and submit flag |
| entries, entries/{id}, roadmap | GET entries and streak, POST new entry, PUT or DELETE by ID, POST roadmap |
| resources, interviews | GET library and reviewed practice prompts |
| ai/{feature} | POST text to mentor, weekly, interview, explanation or resume |
| admin/overview, users/{id}, targets/{id} | Account activity, account status changes, matrix edits |
| admin/questions, questions/{id}, generate | Search, draft, review and generate |
| admin/resources | Add, delete by ID or check one link with POST /admin/resources/{id}/check |

## Seed maintenance

scripts/facts.txt and scripts/resources.tsv are sources for scripts/seed.py. Python is authoring tooling only. The running application reads Flyway data and does not require Python. Running the script rewrites baseline migrations and is intended for reproducibility on a clean checkout. Never change migrations already applied to a shared database. Publish updates as new numbered SQL files. Active means available to learners. It does not imply external certification. Retire ambiguous prompts, create corrected drafts and approve a replacement without changing completed reports.

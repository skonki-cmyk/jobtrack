# JobTrack

A full-stack **job application tracker** built with the **MERN stack** (MongoDB, Express.js, React, Node.js).

Job hunting means juggling dozens of applications across companies, each at a different stage, with notes, links and follow-ups scattered between emails, spreadsheets and bookmarks. JobTrack keeps every application, its status, priority and notes in one searchable place, so nothing slips through the cracks.

> Built as the technical assessment for the Software Developer Intern position at Frigga Cloud Labs.

| | |
|---|---|
| **Repository** | `<paste your GitHub repo URL>` |
| **Demo video** | `<paste link, or remove this row>` |

## Screenshots

<!-- Add your own screenshots to docs/screenshots/ after running the app, then keep these lines. -->

| Dashboard | Add / edit form | Mobile |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Form](docs/screenshots/form.png) | ![Mobile](docs/screenshots/mobile.png) |

## Features

**Core workflow**
- Add an application: company, role, status, priority, location, job link, applied date, notes
- Move an application through the pipeline: `wishlist → applied → interview → offer / rejected`
- Change status in one click straight from the list
- Edit and delete applications (delete asks for confirmation)

**Finding things**
- Search across company, role and location (debounced, case-insensitive)
- Filter by status and priority, sort by newest, oldest, applied date or company
- Server-side pagination (10 per page)
- Status counters at the top double as one-click filters

**Quality and robustness**
- Validation on both client (instant feedback) and server (the source of truth), with field-level error messages
- Consistent JSON error format and a central error handler
- Loading, empty, error and retry states; stale requests are cancelled so old responses cannot overwrite new ones
- Accessible dialogs, labelled controls, keyboard support, responsive layout down to phone width

## Tech stack

| Layer | Technology |
|---|---|
| Database | MongoDB with Mongoose 8 |
| Backend | Node.js 20+, Express 4, helmet, cors, morgan |
| Frontend | React 18, Vite 6 (plain CSS, no UI library) |
| Tests | Node's built-in test runner (`node:test`), Supertest, mongodb-memory-server |
| Tooling | Docker Compose (optional MongoDB), GitHub Actions CI, Code0 (VS Code AI assistant) |

## Architecture

```mermaid
flowchart LR
    subgraph Browser["React app (Vite)"]
        UI[Components] --> Hook[useApplications hook]
        Hook --> Api[api/client.js]
    end
    Api -- "HTTP /api (JSON)" --> Express
    subgraph Server["Express API"]
        Express[app.js: helmet, cors, json] --> Routes[routes]
        Routes --> Ctrl[controllers]
        Ctrl --> Val[validators]
        Ctrl --> Model[Mongoose model]
        Express --> Err[errorHandler]
    end
    Model --> DB[(MongoDB)]
```

**Request flow:** route (checks the `:id` format) → controller → validator (whitelists and sanitises input, returns field errors) → Mongoose model → MongoDB. Any thrown error ends up in one central error handler that produces a consistent response.

### Project structure

```
jobtrack/
├── client/                     # React frontend (Vite)
│   └── src/
│       ├── api/client.js       # fetch wrapper, ApiError, one function per endpoint
│       ├── hooks/              # useApplications (server state), useDebouncedValue
│       ├── components/         # StatsBar, Filters, ApplicationList, ApplicationForm, Modal, ...
│       ├── utils/              # client-side validation (+ unit test), date formatting
│       └── App.jsx             # composes everything and owns UI state
├── server/                     # Express API
│   ├── src/
│   │   ├── config/             # env loading, database connection
│   │   ├── controllers/        # request handlers (thin, no validation rules inside)
│   │   ├── middleware/         # errorHandler, notFound
│   │   ├── models/             # Mongoose schema + indexes
│   │   ├── routes/             # URL -> controller mapping, :id param check
│   │   ├── utils/              # ApiError, asyncHandler, escapeRegex
│   │   ├── validators/         # pure validation functions (easy to unit test)
│   │   ├── app.js              # builds the Express app (exported for tests)
│   │   ├── server.js           # connects to the DB and starts listening
│   │   └── seed.js             # sample data
│   └── tests/                  # unit tests + API integration tests
├── docs/screenshots/
├── docker-compose.yml          # optional local MongoDB
└── .github/workflows/ci.yml    # runs tests and the client build on every push
```

### Design decisions

- **Validators are pure functions**, separate from Express and Mongoose, so every rule is unit-tested without a database. Mongoose schema validation stays in place as a second layer.
- **Unknown fields are ignored** (whitelisting), so a client cannot set fields such as `_id` or `createdAt`.
- **Query parameters must be plain strings.** `?status[$ne]=x` is parsed by Express into an object; rejecting non-strings blocks NoSQL operator injection. Search text is regex-escaped before it reaches MongoDB.
- **`app.js` is separate from `server.js`**, so tests import the app and never open a port.
- **Server state lives in one hook** (`useApplications`) with request cancellation (`AbortController`), so components stay presentational.
- **Dates:** `new Date('2024-02-31')` silently becomes March 2nd in JavaScript, so date-only input is round-trip checked.

## API reference

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Description | Success |
|---|---|---|---|
| GET | `/health` | API and database status | 200 |
| GET | `/applications` | List with filters, sorting, pagination | 200 |
| GET | `/applications/stats` | Counts per status | 200 |
| GET | `/applications/:id` | One application | 200 |
| POST | `/applications` | Create | 201 |
| PATCH | `/applications/:id` | Partial update (at least one valid field) | 200 |
| DELETE | `/applications/:id` | Delete | 204 |

**List query parameters:** `status`, `priority`, `search`, `sortBy` (`createdAt`, `updatedAt`, `appliedDate`, `company`), `order` (`asc`/`desc`), `page`, `limit` (1-50).

**Fields:** `company*` and `role*` (text, max 100), `status` (`wishlist|applied|interview|offer|rejected`, default `applied`), `priority` (`low|medium|high`, default `medium`), `location` (max 100), `jobUrl` (http/https URL), `appliedDate` (`YYYY-MM-DD` or `null`), `notes` (max 1000).

**Example**

```bash
curl -X POST http://localhost:5000/api/applications \
  -H "Content-Type: application/json" \
  -d '{"company":"Acme","role":"MERN Intern","status":"applied","jobUrl":"https://acme.example/jobs/1"}'
```

**Errors** always have the same shape:

```json
{ "error": { "message": "Validation failed", "details": { "company": "Company is required" } } }
```

| Status | When |
|---|---|
| 400 | Validation failed, malformed JSON, invalid id, invalid query parameter |
| 404 | Application or route not found |
| 409 | Duplicate key |
| 413 | Request body larger than 10 KB |
| 500 | Unexpected error (details hidden in production) |

## Setup and installation

**Prerequisites:** Node.js 20 or newer, npm, and a MongoDB instance (local install, Docker, or a free MongoDB Atlas cluster).

```bash
# 1. Clone and install dependencies
git clone <your-repo-url> jobtrack
cd jobtrack
npm run install:all

# 2. Start MongoDB (skip if you already run one or use Atlas)
docker compose up -d

# 3. Configure the API
cp server/.env.example server/.env
# edit server/.env if your MongoDB is not on localhost:27017
```

## Running the application

Use two terminals:

```bash
# Terminal 1 - API on http://localhost:5000
npm run dev:server

# Terminal 2 - React app on http://localhost:5173
npm run dev:client
```

Open **http://localhost:5173**. Optionally load sample data (this clears the collection first):

```bash
npm run seed
```

**Production-style run:** `npm run build` then `NODE_ENV=production npm start` serves the built React app and the API together on port 5000.

## Testing

```bash
npm test                      # server + client
npm --prefix server test      # server only
npm --prefix client test      # client only
```

| Suite | What it covers |
|---|---|
| `server/tests/validators.test.js` | Every validation rule: required fields, trimming, enums, URLs, impossible dates, NoSQL-injection shaped input, partial updates, paging limits |
| `server/tests/applications.api.test.js` | Full API against a real MongoDB: create/read/update/delete, validation errors, pagination, filters, search (including regex characters), sorting, stats, 404 / 400 / 413 handling, malformed JSON |
| `client/src/utils/validate.test.js` | Client-side form validation |

The API tests start an in-memory MongoDB via `mongodb-memory-server` (it downloads a MongoDB binary the first time). To use your own database instead, set `TEST_MONGODB_URI` to a throwaway database, because the collection is wiped between tests.

**Manual workflows checked in the browser:** add (valid and invalid), inline validation messages, edit pre-filled form, inline status change, delete with confirmation, search, status-card filtering, pagination, empty state, API-down error with Retry, mobile layout.

## Known limitations

- **No authentication.** It is a single-user app; anyone who can reach the API can read and change all data. A natural next step is JWT auth with per-user data.
- **Search uses a case-insensitive regex**, which is fine for hundreds of records but does not use an index. A MongoDB text index would scale better.
- **No rate limiting** on the API.
- **No component or end-to-end tests committed** for the React UI (only the validation utility is unit tested).
- **Pagination is offset-based**, so heavily edited data could shift between pages.
- Dates are stored in UTC and shown in the browser's locale, so a date can appear a day off across time zones.

## AI development experience: Code0

<!--
  REPLACE EVERYTHING BELOW WITH YOUR OWN, TRUE ACCOUNT.
  Use Code0 for real in VS Code, keep notes as you go, and write 3-5 activities.
  Be specific and honest, including anything Code0 got wrong or you changed.
-->

I used the **Code0 VS Code extension** during development to `<one sentence: how it fit into your workflow>`.

### Activity 1: `<short title, e.g. "Understanding the codebase">`
- **Goal:** `<what you needed>`
- **How I used Code0:** `<the prompt / feature you used>`
- **What Code0 suggested:** `<summary of the output>`
- **What I verified myself:** `<tests you ran, docs you checked, edge cases you tried, changes you made>`
- **Outcome:** `<final result, files affected>`

### Activity 2: `<title>`
- **Goal:**
- **How I used Code0:**
- **What Code0 suggested:**
- **What I verified myself:**
- **Outcome:**

### Activity 3: `<title>`
- **Goal:**
- **How I used Code0:**
- **What Code0 suggested:**
- **What I verified myself:**
- **Outcome:**

### Activity 4 (optional): `<title>`
- **Goal:**
- **How I used Code0:**
- **What Code0 suggested:**
- **What I verified myself:**
- **Outcome:**

### Activity 5 (optional): `<title>`
- **Goal:**
- **How I used Code0:**
- **What Code0 suggested:**
- **What I verified myself:**
- **Outcome:**

### Reflection
`<2-3 sentences: where Code0 helped most, where you had to correct or override it, what you learned>`

## Author

**Konki Snehal**

# JobTrack

A full-stack **job application tracker** built with the **MERN stack** (MongoDB, Express.js, React, Node.js).

Job hunting means juggling dozens of applications across companies, each at a different stage, with notes, links and follow-ups scattered between emails, spreadsheets and bookmarks. JobTrack keeps every application, its status, priority, follow-up date and notes in one searchable place, so nothing slips through the cracks.

> Built as the technical assessment for the Software Developer Intern position at Frigga Cloud Labs.

| | |
|---|---|
| **Repository** | https://github.com/skonki-cmyk/jobtrack |
| **Demo** | Screenshots below |

## Screenshots

| Dashboard | Add / edit form | Mobile |
|---|---|---|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Form](docs/screenshots/form.png) | ![Mobile](docs/screenshots/mobile.png) |

## Features

**Core workflow**
- Add an application: company, role, status, priority, location, job link, applied date, follow-up date, notes
- Move an application through the pipeline: `wishlist → applied → interview → offer / rejected`
- Change status in one click straight from the list
- Edit and delete applications (delete asks for confirmation)
- Track an optional follow-up date, shown in its own column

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
- **Dates:** `new Date('2024-02-31')` silently becomes March 2nd in JavaScript, so date-only input is round-trip checked (for both `appliedDate` and `followUpDate`).

## API reference

Base URL: `http://localhost:5000/api` (see the port note under "Running the application")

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

**Fields:** `company*` and `role*` (text, max 100), `status` (`wishlist|applied|interview|offer|rejected`, default `applied`), `priority` (`low|medium|high`, default `medium`), `location` (max 100), `jobUrl` (http/https URL), `appliedDate` (`YYYY-MM-DD` or `null`), `followUpDate` (`YYYY-MM-DD` or `null`), `notes` (max 1000).

**Example**

```bash
curl -X POST http://localhost:5000/api/applications \
  -H "Content-Type: application/json" \
  -d '{"company":"Acme","role":"MERN Intern","status":"applied","jobUrl":"https://acme.example/jobs/1","followUpDate":"2026-12-28"}'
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
git clone https://github.com/skonki-cmyk/jobtrack.git jobtrack
cd jobtrack
npm run install:all

# 2. Start MongoDB (skip if you already run one or use Atlas)
docker compose up -d

# 3. Configure the API
cp server/.env.example server/.env
# edit server/.env: set MONGODB_URI if your MongoDB is not on localhost:27017
# (for Atlas, paste your connection string and add /jobtrack as the database name)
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

**Port note (macOS):** port 5000 may already be used by AirPlay Receiver. If the server fails with `EADDRINUSE`, set `PORT=5001` in `server/.env` and change the proxy target in `client/vite.config.js` to `http://localhost:5001`.

**Production-style run:** `npm run build` then `NODE_ENV=production npm start` serves the built React app and the API together on port 5000.

## Testing

```bash
npm test                      # server + client (52 server tests, 4 client tests)
npm --prefix server test      # server only
npm --prefix client test      # client only
```

| Suite | What it covers |
|---|---|
| `server/tests/validators.test.js` | Every validation rule: required fields, trimming, enums, URLs, impossible dates (including `followUpDate`), NoSQL-injection shaped input, partial updates, paging limits |
| `server/tests/applications.api.test.js` | Full API against a real MongoDB: create/read/update/delete, validation errors, pagination, filters, search (including regex characters), sorting, stats, 404 / 400 / 413 handling, malformed JSON, and create/update/clear of `followUpDate` |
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
- The `followUpDate` tests for empty and cleared values use loose equality, so they do not distinguish `null` from `undefined`. Tightening them to `strictEqual` is a known improvement.

## AI development experience: Code0

The initial project scaffold was generated with Claude. I then used the **Code0 VS Code extension** (with an OpenRouter free model) to understand the code, add a feature and extend the tests, and checked each result myself. At first Code0 could not see the project ("no repository is open"), because it only indexes repositories that have a remote. After I initialised Git, pushed to GitHub and added the repository to Code0, it could read the code.

### Activity 1: Understanding the request flow
- **Goal:** Understand how "Add application" travels from the React form to MongoDB.
- **How I used Code0:** Asked: "Explain step by step what happens when a user clicks 'Add application' in this project, from the React form to the saved document in MongoDB. Name the files and functions involved."
- **What Code0 suggested:** A ten-step trace through `ApplicationForm.jsx` (`handleSubmit`, client validation), `App.jsx` (`handleSave`), `api/client.js` (`api.create`), the route, `applicationController.create`, `validateApplicationInput`, `Application.create`, the `201` response and `reload()`.
- **What I verified myself:** Called the endpoint with `curl -X POST /api/applications -d '{}'` and got a `400` with "Company is required" and "Role is required", matching the validation path it described. Its summary table put `Application.create` in the model file, although its own steps correctly placed it in the controller, so I treated its line numbers as approximate.
- **Outcome:** I can explain the full flow and why validation runs on both client and server.

### Activity 2: Adding a `followUpDate` field
- **Goal:** Add an optional follow-up date across the stack.
- **How I used Code0:** Asked it to update the model, validator, create/update handling, form and table (same date rules as `appliedDate`) and add validator tests.
- **What Code0 suggested:** Changes to five files: model, validator, form, list (new "Follow-up" column) and validator tests. Two controller edits failed to match; it re-read the file and concluded that no controller change was needed, since the controller passes the validated value to Mongoose.
- **What I verified myself:** Ran `npm test` (47 server and 4 client tests passed). `curl` with `"followUpDate":"2026-02-31"` returned a `400` with a `followUpDate` error, and `"2026-12-28"` returned a `201` with the saved date. I commented out the validator block: two new tests failed (value never set as a `Date`; empty value `undefined` instead of `null`). I restored it and all 47 passed.
- **Outcome:** The field is validated, saved and returned by the API, and shown in the UI.

### Activity 3: API integration tests for `followUpDate`
- **Goal:** Cover create, update and clear through the API, which the validator tests do not.
- **How I used Code0:** Asked for integration tests in `applications.api.test.js` in the style of the existing ones.
- **What Code0 suggested:** Five tests (create with a date, reject an impossible date, empty value, PATCH update, PATCH clear). Its first version expected `200` instead of `201` for POST and called `.toISOString()` on a date that arrives as a string; it fixed both after running the tests.
- **What I verified myself:** Read the new tests in the diff and ran the full suite: 52 server and 4 client tests pass. Code0's own summary of changed files was inaccurate (it listed unchanged files), so I relied on `git status` and the diff.
- **Outcome:** Create, update and clear behaviour for the field is covered by API tests. The empty-value and clear tests use loose `assert.equal`, so they would not distinguish `null` from `undefined`; tightening them to `strictEqual` is a known improvement.

### Reflection
Code0 was most useful for getting a quick map of the code and for making a change that touched several files. I had to check its claims, because its summaries contained mistakes (line numbers, a file list and two wrong assertions), and checking them with curl, the test suite and a deliberately broken validator is how I learned the code well enough to explain it.

## Author

**Konki Snehal**
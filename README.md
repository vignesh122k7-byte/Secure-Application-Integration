# Internship Board

A beginner-friendly internship listing website connected to a secure Express REST API and a persistent SQLite database. Internship cards and applications are loaded from and saved to the API; the browser does not use mock responses.

## Features

- Responsive internship board with search, type/location filters, pagination, loading, empty, retry, and error states.
- Application form with browser-side and server-side validation, duplicate-submit protection, and a submission receipt.
- SQLite persistence, parameterized SQL, Helmet security headers, API rate limiting, restricted CORS, and generic server errors.
- Jest and Supertest API tests.

The database is seeded with three clearly illustrative sample internships the first time it is created. Remove or replace these rows with your own opportunities as needed. Applications sent through the form are stored in the local SQLite database.

## Technologies

- Frontend: HTML, CSS, vanilla JavaScript
- Backend: Node.js 20+, Express 5
- Database: SQLite via `better-sqlite3`
- Security: Helmet, `express-rate-limit`, CORS allowlist, server-side validation, parameterized SQL
- Tests: Jest, Supertest

## Project layout

```text
.
├── frontend/
│   ├── index.html
│   ├── script.js
│   └── style.css
├── backend/
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   ├── package-lock.json
│   ├── config/
│   ├── controllers/
│   ├── database/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   └── validators/
├── .gitignore
└── README.md
```

## Run in VS Code

Prerequisites: install Node.js 20 or newer and VS Code. Open this project folder in VS Code.

1. Review `backend/.env.example`; adjust values in your local `backend/.env` if needed. `.env` is ignored by Git.
2. Open **Terminal → New Terminal** and run:

   ```powershell
   cd backend
   if (!(Test-Path .env)) { Copy-Item .env.example .env }
   npm install
   npm start
   ```

   The backend serves the frontend and API together at `http://localhost:3000`. The first run creates `backend/data/internship-board.sqlite` and inserts sample internship listings.
3. Visit `http://localhost:3000` in your browser. The frontend and API are already connected. Alternatively, you can open `frontend/index.html` with the VS Code **Live Server** extension; its default addresses (`http://127.0.0.1:5500` and `http://localhost:5500`) are also in the CORS allowlist.

To use a different frontend origin, add its exact origin (scheme, host, and port, without a trailing slash) to `FRONTEND_ORIGINS` in `backend/.env`, comma-separated. If the API URL changes, update the `api-base-url` meta tag in `frontend/index.html`.

### Environment variables and database

`backend/.env.example` documents the variables. Defaults:

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | API listening port |
| `NODE_ENV` | `development` | Runtime environment |
| `DATABASE_PATH` | `./data/internship-board.sqlite` | SQLite file path, relative to `backend/` when started there |
| `FRONTEND_ORIGINS` | `http://localhost:3000,http://127.0.0.1:5500,http://localhost:5500` | Exact browser origins permitted by CORS |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Rate-limit window in milliseconds |
| `RATE_LIMIT_MAX` | `100` | API requests allowed per window per client IP |

SQLite needs no database server or credentials. Back up the SQLite file to preserve internships and applications. Do not commit the database or `.env`.

## API

All responses are JSON. API rate limiting applies under `/api`.

### `GET /api/internships`

Returns internships with `id`, `title`, `company`, `location`, `type`, `description`, and `skills`.

Query parameters: `page` (default `1`), `limit` (default `20`, maximum `100`), `search` (searches text fields), `type`, and `location` (exact match). The `meta` object also includes all available type and location filter values.

Example:

```http
GET http://localhost:3000/api/internships?search=javascript&type=Remote&page=1&limit=10
```

```json
{
  "data": [
    {
      "id": 1,
      "title": "Frontend Engineering Intern",
      "company": "Northstar Labs",
      "location": "Remote",
      "type": "Remote",
      "description": "Help build accessible, responsive product experiences with a small engineering team.",
      "skills": ["JavaScript", "HTML", "CSS", "Accessibility"]
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1,
    "filters": {
      "types": ["Hybrid", "On-site", "Remote"],
      "locations": ["Austin, TX", "Boston, MA", "Remote"]
    }
  }
}
```

### `GET /api/internships/:id`

Returns one internship as `{ "data": { ... } }`. Invalid IDs return `400`; unknown IDs return `404`.

### `POST /api/applications`

Accepts JSON with required fields: `fullName` (2–100 chars), `email` (valid, up to 254 chars), `phone` (7–15 digits), `collegeName` (up to 150 chars), `department` (up to 100 chars), `graduationYear` (current year −10 through current year +8), `internshipId` (existing positive ID), and `coverLetter` (up to 2,000 chars).

Example:

```http
POST http://localhost:3000/api/applications
Content-Type: application/json
```

```json
{
  "fullName": "Alex Student",
  "email": "alex@example.com",
  "phone": "+1 (555) 123-4567",
  "collegeName": "Example University",
  "department": "Computer Science",
  "graduationYear": 2027,
  "internshipId": 1,
  "coverLetter": "I am excited to learn and contribute to your team."
}
```

Success is `201 Created` with a minimal receipt:

```json
{ "data": { "id": 1, "status": "received", "submittedAt": "2026-12-17 05:27:09" } }
```

Invalid fields return `400` with a field-error map; an unavailable internship returns `404`. The response never echoes submitted personal details.

### `GET /api/applications/:id`

Returns only the receipt ID/status, internship title/company, and submission time. It does **not** return name, email, phone, college, department, or cover letter. Invalid IDs return `400`; unknown IDs return `404`. This endpoint intentionally uses an unguessable-by-default database ID only as a basic receipt lookup, not as an authorization system; add authentication/verification before exposing it on a public production service.

### Other responses

- `GET /api/health` → `{ "status": "ok" }`
- Unknown routes → `404`
- Too many requests → `429`
- Unexpected server/database errors → generic `500` message (internal details remain in server logs)

## Tests and test report

From the project root:

```powershell
cd backend
npm install
npm test
```

To also write a machine-readable Jest report to `backend/test-report.json`:

```powershell
npm run test:report
```

The suite covers frontend serving, database-backed listing and empty results, search/filter/pagination, valid application submission and private-field handling, email/required-field/phone validation, unknown internship IDs, generic database-error handling, rate limiting, and Helmet headers.

**Latest test report:** See [backend/test-report.md](./backend/test-report.md). Regenerate the machine-readable output with `npm run test:report`.

## Security checklist

- [x] Helmet adds security-related HTTP headers; Express `X-Powered-By` is disabled.
- [x] API requests are rate limited; override defaults through environment variables.
- [x] Input is validated on the server, including field lengths and internship existence.
- [x] All SQLite values are bound as SQL parameters; user text is never interpolated into SQL.
- [x] CORS is restricted to configured frontend origins.
- [x] `.env` and local SQLite files are excluded from Git.
- [x] Unexpected errors return generic messages; detailed database internals are not sent to clients.
- [x] Public application receipt responses omit personal application data.
- [ ] Before production, add authenticated/verified access to application receipts, TLS, backups, retention/deletion policy, and a production-grade database deployment.

## Screenshots

No screenshots are included yet. To capture one, run both servers, open the board in a browser, and save a screenshot in this section (for example `docs/screenshots/internship-board.png`).

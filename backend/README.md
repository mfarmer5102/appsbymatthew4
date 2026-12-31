# Portfolio backend

One Express app over a Supabase (PostgreSQL) data layer: the site's REST API under `/api`,
with public reads, admin writes, and the AI chat. It runs on AWS Lambda behind API Gateway,
and as an ordinary server locally.

## Setup

Requires Node 24, the version Lambda runs it on.

```bash
cd backend
npm install
cp .env.example .env   # then fill in the three secrets
npm run dev            # http://localhost:2021/api, restarting on file changes
npm test               # integration tests against the real database; writes nothing
```

The frontend's dev server (`frontend/`, port 2020) already points at
`http://localhost:2021/api`.

## Layout

```
app.js                      the Express app: middleware, /api routes, errors
_express.js                 serves the app on a port (local, npm start)
_aws_lambda.mjs             serves the app from API Gateway events (the Lambda handler)
src/configuration/          wiring - one instance of each thing, built at import
  routing.js                every /api route, and which ones need the admin code
  middleware.js             admin-code check, client metadata, rate limits
  http.js                   CORS policy
  secrets.js                Secrets Manager in AWS, .env locally
  database.js               the Postgres pool, schema name, embedding model version
  openai.js, vector_search.js, errors.js
src/controllers/            Express handlers: read req, call src/data, send JSON
src/data/                   all SQL; each function takes {query} or {body}, not a request
src/_library/               reusable classes and helpers (Postgres, OpenAI, vector search)
scripts/                    check-db and vectorize-existing-apps
test/                       node:test integration tests
```

`src/data` knows nothing about HTTP: a function takes `{query}` (read filters) or
`{body}` (write payload) and returns plain data.

## REST API

Responses are JSON. Errors are a JSON string with the message, e.g. `"Not found."`.

### Public reads

All return `{data: [...], pagination: {total, limit, offset, hasMore}}`, and accept
`limit` (default 50, max 200) and `offset`.

| Route | Filters |
| --- | --- |
| `GET /api/applications` | `title` (exact), `search` (substring of title or description), `featured`, `support_status_key` |
| `GET /api/skills` | `skill`, `skill_type_key`, `skill_type` (name), `proficient`, `visible`, `include_hidden`, `sort` (`skill`, `skill_type`, `is_proficient`, `created_at`, `updated_at`), `order` (`asc`/`desc`) |
| `GET /api/skill-types` | `skill_type` |
| `GET /api/support-status` | `support_status` |

Hidden skills are left out unless `include_hidden=true`.

### Chat

`POST /api/chat` with `{message, session_id?}` embeds the message, finds related
projects by vector search, and answers with a chat completion. It returns
`{message, session_id, sources}`. Projects that are new or changed since they were last
embedded are re-embedded first, so edits made directly in the database need no extra
step. Every turn is logged to `fact_chat_message`, but the
model never sees earlier turns.

### Admin writes

Each requires the `APPSBYMATTHEW_ADMIN_CODE` value in the `Authorization` header.

| Route | Body |
| --- | --- |
| `POST /api/admin/verify` | none — answers 200 if the code is right, which is how the site decides whether to show admin mode |
| `POST /api/applications` | `title`, `publish_date`, `support_status_key` (required); `description`, `image_filename`, `deployed_url`, `is_featured`, `skill_keys`, `repository_urls` |
| `PUT /api/applications` | the same, plus `application_key` |
| `DELETE /api/applications` | `application_key` |
| `POST /api/applications/vectorize` | none — re-embeds every application |
| `POST` / `PUT` / `DELETE /api/skills` | `skill`, `skill_type_key` (required); `is_proficient`, `is_visible_in_app_details`, `is_hidden`, `provide_disclaimer`; `skill_key` to update or delete |
| `POST` / `PUT` / `DELETE /api/skill-types` | `skill_type`; `skill_type_key` to update or delete |
| `POST` / `PUT` / `DELETE /api/support-status` | `support_status`; `support_status_key` to update or delete |

Deletes are soft. Writing an application embeds it for chat;
if that OpenAI call fails, the application still saves and the next chat message embeds it.

## Security

- **Admin code** — compared in constant time; the header name is case-insensitive.
- **Rate limits** — per client IP, per minute: 300 across `/api`, 10 for chat. Counts are
  kept in memory per Lambda environment, and the IP comes from `x-forwarded-for`, which a
  client can spoof, so these slow a flood rather than stop a determined attacker.
- **CORS** — the site's own origins (`appsbymatthew.com`, `www.`), plus any localhost
  port locally and `FRONTEND_URL` if set.
- **Errors** — unexpected failures return a generic `"Internal server error."`; the
  details go to the log only.
- **Headers** — `helmet` sets the standard security headers.

## Environment

See `.env.example`. Locally, `_express.js` loads `backend/.env` before anything reads it.
In AWS there is no `.env`: `SUPABASE_DB_URL`, `OPENAI_API_KEY` and
`APPSBYMATTHEW_ADMIN_CODE` come from Secrets Manager's `prd-secrets` secret.

Supabase's pooler presents a chain rooted in its own CA, which is not in Node's trust
store. That CA ships in `certs/` and is trusted by default; it must be in every deploy
package.

## Deploying

`.github/workflows/backend-awsecr.yml` runs on every push to `main` that touches
`backend/`: it builds `dockerfiles/DockerfileLambda`, pushes the image to ECR, and points
the Lambda function `appsByMatthew4_allRoutes` at it. The function's handler is
`_aws_lambda.handle_lambda_request`; that file and export must keep their names.

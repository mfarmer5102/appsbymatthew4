# Portfolio backend

One Express app over a Supabase (PostgreSQL) data layer: the site's REST API under `/api`,
with public reads and the AI chat. Portfolio content is edited directly in the database. It runs on AWS Lambda behind API Gateway,
and as an ordinary server locally.

## Setup

Requires Node 24, the version Lambda runs it on.

```bash
cd backend
npm install
cp .env.example .env   # then fill in the two secrets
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
  routing.js                every /api route
  middleware.js             client metadata, rate limits
  http.js                   CORS policy
  secrets.js                Secrets Manager in AWS, .env locally
  database.js               the Postgres pool, schema name, embedding model version
  openai.js, errors.js
src/controllers/            Express handlers: read req, call src/data, send JSON
src/data/                   all SQL; each function takes {query} or {body}, not a request
  chat.js, chat_tools.js    the chat's loop, and what the model can look up
  search_index.js           the background job that indexes changed projects
src/_library/               reusable classes and helpers (Postgres, OpenAI, splitting text)
scripts/                    check-db
evals/                      questions with known answers, for npm run eval
test/                       node:test tests
```

`src/data` knows nothing about HTTP: a function takes `{query}` (read filters) or
`{body}` (the chat message) and returns plain data.

## REST API

Responses are JSON. Errors are a JSON string with the message, e.g. `"Not found."`.

### Public reads

All return `{data: [...], pagination: {total, limit, offset, hasMore}}`, and accept
`limit` (default 50, max 200) and `offset`.

| Route | Filters |
| --- | --- |
| `GET /api/applications` | `title` (exact), `search` (substring of title or description), `featured`, `support_status_key` |
| `GET /api/skills` | `skill`, `skill_type_key`, `skill_type` (name), `proficient`, `visible`, `sort` (`skill`, `skill_type`, `is_proficient`, `created_at`, `updated_at`), `order` (`asc`/`desc`) |
| `GET /api/skill-types` | `skill_type` |
| `GET /api/support-status` | `support_status` |

Hidden skills are never listed.

### Chat

`POST /api/chat` with `{message, session_id?}` returns `{message, session_id, sources}`. The model
chooses what to look up, by searching passages or querying projects, and answers from the results.
`sources` are the projects the answer names. Turns with the same `session_id` are remembered for a
day, and every turn is logged to `fact_chat_message`.

`npm run eval -- <api url> [output.json] [case-id ...]` asks the questions in `evals/questions.js`
and checks the answers. A full run takes about four minutes because of the rate limit.

### Search index

`POST /api/search-index/refresh` works through `search_index_queue` and returns
`{indexed, failed}`. The database calls it after an edit, so nothing else needs to.

## Security

- **Read-only** — no route changes portfolio content, so there is no admin code to protect. The
  chat model can only call fixed, read-only queries, and `/search-index/refresh` takes no input.
- **Rate limits** — per client IP, per minute: 300 across `/api`, 10 for chat, 30 for the index refresh. Counts are
  kept in memory per Lambda environment, and the IP comes from `x-forwarded-for`, which a
  client can spoof, so these slow a flood rather than stop a determined attacker.
- **CORS** — the site's own origins (`appsbymatthew.com`, `www.`), plus any localhost
  port locally and `FRONTEND_URL` if set.
- **Errors** — unexpected failures return a generic `"Internal server error."`; the
  details go to the log only.
- **Headers** — `helmet` sets the standard security headers.

## Environment

See `.env.example`. Locally, `_express.js` loads `backend/.env` before anything reads it.
In AWS there is no `.env`: `SUPABASE_DB_URL` and `OPENAI_API_KEY` come from Secrets Manager's `prd-secrets` secret.

Supabase's pooler presents a chain rooted in its own CA, which is not in Node's trust
store. That CA ships in `certs/` and is trusted by default; it must be in every deploy
package.

## Deploying

Run any new file in `migrations/` against the database first; nothing applies them for you. Then
`.github/workflows/backend-awslambda.yml` runs on every push to `main` that touches
`backend/`: it installs the production dependencies, zips them with the source and `certs/`, and
uploads the zip to the Lambda function `appsByMatthew4_api`. A new top-level file or folder that
the app needs must be added to the zip step. The function's handler is
`_aws_lambda.handle_lambda_request`; that file and export must keep their names.

The function logs to `/aws/lambda/appsByMatthew4_allRoutes`, the log group of the image function it
replaced, because that is the only one its role may write to.

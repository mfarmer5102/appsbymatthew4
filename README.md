# AppsByMatthew IV

My portfolio, live at [appsbymatthew.com](https://www.appsbymatthew.com). It is a React site with
an AI assistant that answers questions about my projects by looking them up in Postgres.

## Architecture

```mermaid
flowchart LR
    visitor([Visitor]) --> site[React site<br/>S3 + CloudFront]
    site -- /api --> api[Express API<br/>AWS Lambda]
    api --> db[(Supabase Postgres<br/>pgvector)]
    api <--> openai[OpenAI]
    db -- project changed --> api
    db --> spark[Spark chat report]
    spark --> out[S3, Postgres, Slack]
```

| Folder | What it is |
| --- | --- |
| [`frontend/`](frontend) | React and Vite. Every page is also saved as HTML for search engines. |
| [`backend/`](backend) | Express API, the assistant, database migrations and test questions. |
| [`data/`](data) | PySpark job that summarizes a day of chats. |

## How the assistant answers

```mermaid
flowchart LR
    q[Question +<br/>earlier turns] --> model{Model picks<br/>a tool}
    model -- how, why --> search[Meaning + keyword<br/>search]
    search --> rerank[Merge and<br/>re-rank]
    model -- how many, which --> sql[Exact SQL<br/>filters]
    rerank --> answer[Answer with<br/>sources]
    sql --> answer
```

- **Passages:** each project's details and documents are split into short passages, each with its own vector.
- **Background indexing:** when a project changes, database triggers queue it and call the API, which
  embeds only the passages that changed. Failures retry on their own.
- **Measured:** `npm run eval` asks a fixed set of questions with known answers and scores the replies.
- **Logged:** every turn is saved with its lookups, timing and token counts.

## Run it

Needs Node 24, a Postgres connection string and an OpenAI key.

```bash
cd backend && npm install && cp .env.example .env   # add the two secrets
npm run dev                                         # API on :2021

cd frontend && npm install && npm run dev           # site on :2020
```

Pushing to `main` deploys whichever of `frontend/` and `backend/` changed. Database migrations are
run by hand, before the code that needs them.

More detail: [backend README](backend/README.md) and [CLAUDE.md](CLAUDE.md).

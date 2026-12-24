# Deep Search

Deep Search is a research assistant that shows its work as it searches the web. Ask a question, watch the search steps appear in chat, then open the sources behind the answer. You can return to the conversation later.

**Example question** — “How do PostgreSQL and Redis handle data durability? Compare their defaults and cite the documentation for each.”

A useful run finds the two reference pages, extracts relevant passages and explains what happens after a crash. The model chooses its own queries, so two runs can follow different paths.

## How a question becomes an answer

```mermaid
flowchart TD
    UI[Next.js chat] --> API[Clerk authentication and Redis rate limit]
    API --> Plan{Gemini chooses an action}
    Plan -->|Research| Search[Serper web search]
    Search --> Read[Read selected URLs with Firecrawl]
    Read --> Context[Keep snippets and page summaries]
    Context -->|Steps remaining| Plan
    Context -->|Step limit reached| Answer[Generate a cited answer]
    Plan -->|Answer| Answer
    Plan -. Action events .-> UI
    Answer --> DB[(PostgreSQL via Drizzle)]
    DB --> UI
```

- **Decisions are structured.** [A Zod schema](src/output-schema.ts) restricts the model to research or answer actions. [The planner](src/get-next-action.ts) retries failed decisions up to three attempts, then falls back to an initial search or an answer from the available context.
- **The loop has a stopping rule.** [The agent](src/run-agent-loop.ts) can take up to 10 steps. If it reaches that limit, it generates a best-effort answer. A failed page read can leave gaps, so check citations against the originals.
- **Progress and persistence have different timing.** [The chat route](src/app/api/chat/route.ts) streams action events through the Vercel AI SDK. It waits for the final text, saves the conversation and action history, then forwards the answer stream to the client.
- **Usage is bounded per user.** [Redis](src/server/redis/index.ts) counts up to 20 chat requests in a one-hour window. A single request can trigger multiple paid provider calls. The request limit is not a spending cap.

## Local setup

Use Node.js 22.22 or newer, npm and a Bash shell. The included database launchers need Docker. If you already have PostgreSQL and Redis, supply their URLs and skip the Docker commands.

```sh
git clone https://github.com/arogya01/deepsearch.git
cd deepsearch
npm ci
cp .env.example .env
```

Edit the new `.env` file. Use a dedicated development database and fresh provider credentials. Never commit this file.

| Setting | What to supply |
| --- | --- |
| `DATABASE_URL`, `REDIS_URL` | For Docker, replace both password placeholders with different random values. Keep the example hosts, ports, username and database name. Use letters, digits, hyphens or underscores for these local passwords. |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Keys from the same Clerk development application for sign-in. Only the publishable key belongs in the browser. |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Google AI access for planning, summarization and answer generation. Check the model IDs in [the planner](src/get-next-action.ts), [summarizer](src/summarize-url.ts) and [answer generator](src/answer-question.ts) against your account. |
| `SERPER_API_KEY` | Serper search access. |
| `FIRECRAWL_API_KEY` | Firecrawl access for [reading selected pages](docs/firecrawl-impl.md). |
| `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_BASEURL` | Optional Langfuse project credentials and endpoint for OpenTelemetry traces. Without keys, the SDK may warn that tracing is disabled. |

Start local services from the project root. The launchers bind new containers to loopback and reuse existing named containers. Editing the file does not rotate passwords inside existing containers.

```sh
./start-database.sh
npm run redis:start
npm run redis:check
docker exec deepsearch-postgres pg_isready -U postgres
```

Wait for Redis to return `PONG` and PostgreSQL to accept connections. Check that `DATABASE_URL` points to the intended development database before applying the schema.

```sh
npm run drizzle:push
npm run dev
```

Open [localhost:3000](http://localhost:3000), sign in and visit [the chat](http://localhost:3000/chat). Try the question above, inspect the action cards and reopen the saved conversation. For local service failures, check the URLs, container state and provider credentials before retrying.

## Development checks

```sh
npm run lint
npx tsc --noEmit
npm run build
```

The build fetches Google Fonts and needs a valid Clerk publishable key. Use `npm start` to serve a completed build. The sample Evalite exercise is a placeholder and provides no evidence of research accuracy.

## Data handling and limits

Questions and web content go to external providers. Chat history lives in PostgreSQL. Logs and optional traces may include questions, URLs, identifiers and generated answers. Use public material for demos. Review retention and provider access before handling sensitive information.

This project uses a single agent with web search and page summaries. It does not require a vector database. The active chat route does not guarantee stream recovery after a disconnect.

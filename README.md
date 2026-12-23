# Workspace dashboards demo (sample data)

Three dashboards in one pnpm monorepo, rebuilt to run entirely on **generated sample data**. No Google Cloud, BigQuery,
Google Sheets or other accounts are needed. Districts are real Punjab district names; schools, users, emails and all
numbers are made up. The data is deterministic and always runs up to yesterday.

| App | What it shows | Folder | Local port |
|---|---|---|---|
| Network A | Workspace analytics for about 100,000 accounts in about 620 generated schools | `apps/pecta` | 3001 |
| Network B | The same dashboard for a smaller network (about 48,000 accounts, about 330 schools) | `apps/pef` | 3002 |
| Demo Media Lab | Gemini adoption dashboard (countries, organisations, funnel, app mix) | `apps/newslab` | 3000 |

## Run it

```bash
npm install -g pnpm        # once
pnpm install
pnpm --filter @dashboards/pecta dev      # http://localhost:3001
pnpm --filter @dashboards/pef dev        # http://localhost:3002
pnpm --filter @dashboards/newslab dev    # http://localhost:3000
```

No environment variables are needed.

## How it works

```
packages/sample/index.ts     generated data for Network A / B (districts, schools, daily usage, every app's detail views)
packages/sample/newslab.ts   generated rows for the Demo Media Lab dashboard
apps/*/app/api/*/route.ts    thin API routes that call the sample package (same JSON the real routes returned)
apps/pecta, apps/pef         each has lib/profile.ts: seed, size and start date of that network
packages/ui                  shared chart and layout components (unchanged)
```

The pages are the original dashboards; only the data layer was replaced. To change how big a demo network is,
edit `apps/pecta/lib/profile.ts` or `apps/pef/lib/profile.ts`.

## Deploy on Vercel

Create one Vercel project per app and set **Root Directory** to `apps/pecta`, `apps/pef` or `apps/newslab`.
Leave "Include source files outside of the Root Directory" switched on (the apps import `packages/*`).

## Connecting real data later

Replace the code inside each `route.ts` with your own queries. The JSON shape each route returns is the contract
the pages expect, and `packages/sample/index.ts` shows that shape for every route.

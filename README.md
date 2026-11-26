# Codefolio

A private coding workspace for LeetCode, CodeChef, Codeforces and HackerRank. Built with React, Vinext and Cloudflare Workers; D1 stores user-owned records and R2 stores uploaded files. Authentication and owner-only site access are provided by Sites.

## Features

- Overview with platform snapshots, completed problems, remaining work and weekly goals.
- Problem tracker with platform/topic filters, difficulty, links, due dates and completion dates.
- Current/best streaks and activity calendar in Asia/Kolkata, calculated from the problem log.
- Searchable, editable plain-text notes, including code snippets.
- Private document upload/download/delete, with a 10 MB per-file limit.
- Codeforces public API sync (up to 10,000 recent submissions) and best-effort LeetCode public profile sync.
- CodeChef and HackerRank manual snapshots with direct profile links. No passwords or scraping credentials.

Default profiles: LeetCode `krishna_0409`; other platforms `jay4ignite`. No statistics or activity history are fabricated. Sync runs on request; the app does not send background notifications. The daily reminder appears in the dashboard. Platform totals and logged problems are separate to avoid double-counting.

## Development

Node 22.13+ is required. Install using the Sites `install-dependencies.mjs` helper, then `npm run dev`. The local preview starts at http://localhost:5173. Visit `/signin-with-chatgpt?return_to=/` to use the starter's loopback-only mock identity. This mock is excluded from production.

Generate schema migrations with `npm run db:generate`; inspect SQL before committing. Build with `npm run build`, then apply pending local migrations with:

```powershell
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_salty_black_bolt.sql
```

Hosted and local data are separate. Sites applies production migrations on publication. Do not replay applied migrations.

## Verification

```powershell
node --test lib/progress.test.mjs lib/models.test.mjs
npx tsc --noEmit
npm run build
node scripts/check-api.mjs
```

The API checks require a running local dev server and migrated preview database. They create and remove only their own verification records. Browser screenshots and the requested taste skill's audit are saved under ignored `shots/` and `.taste-skill/` folders.

## Security and scope

Each API authenticates and scopes records to the dispatch-supplied user ID. Writes require a matching Origin. User data renders as text, URLs are HTTPS-only, queries are parameterized, and request bodies are bounded. Downloads are attachments with `nosniff`. An upload is never treated as executable site content.

Do not make the site public without reviewing the sharing model. User records are isolated, but this is designed as the owner's personal workspace. File limits are per upload; no overall storage quota UI is implemented. Keep separate backups of irreplaceable documents.

## Design

The requested `Leonxlnx/taste-skill` is installed for this project under `.agents/skills/design-taste-frontend/`. It will be discoverable in subsequent turns. See DESIGN.md for the selected palette and dashboard-specific application of its guidance.

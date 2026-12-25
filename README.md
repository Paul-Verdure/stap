# Stap

A Dutch-learning Progressive Web App. Step by step — _stap voor stap_.

The UI is available in **English** (default) and **French**; the learning
target language is **Dutch** only.

One real-life challenge a day: a Dutch phrase to actually say to someone,
with the situation to look out for, what to watch in your pronunciation, and
what the other person is likely to say back. The point is practising in a
real-life context, so the app works to bring you back: reminders are on by
default and progress is a weekly target, not a streak — a missed day is
"missed", never "failed" (see [ADR 0007](docs/decisions/0007-retention-reminders-by-default.md)).

> Status: feature-complete for v1. Onboarding, the daily challenge and its
> preparation/validation flow, the journal, three micro-games, the profile,
> Web Push reminders and the PWA shell are all in place, on a catalog of 226
> reviewed phrases across five levels — every one of them voiced, along with
> the 218 replies. See
> [docs/roadmap-and-deployment.md](docs/roadmap-and-deployment.md) for what is
> deliberately deferred to v2 (the journal entry detail, the seasonal recap and
> the weekly vocabulary review), and
> [docs/audit-2026-08-13.md](docs/audit-2026-08-13.md) for a readiness audit
> and the plan it produced.

## Stack

| Concern | Choice | Version |
| --- | --- | --- |
| Framework | Next.js (App Router, Turbopack) | 16.2.4 |
| Language | TypeScript | ^5 |
| UI runtime | React | 19.2.4 |
| Styling | Tailwind CSS v4 (CSS-first, no `tailwind.config`) | ^4 |
| Fonts | Syne + Inter via `next/font` (self-hosted) | — |
| Database ORM | Prisma (driver adapter, Rust-free client) | 7.8.0 |
| Database / Auth | Supabase (PostgreSQL) via `@supabase/ssr` | 0.10.3 |
| PWA | Serwist via `@serwist/turbopack` | 9.5.11 |
| i18n | next-intl (`[locale]` routing) | 4.12.0 |
| Package manager | pnpm (workspace: web root, `mobile/`, `packages/*`) | 10.x |
| Deployment target | Vercel | — |

### Design system — "soft brutalism"

Frozen palette and typography, exposed as Tailwind v4 tokens in
`app/globals.css`:

- Colors: `background` `#F5F0E8`, `foreground` `#1A1A1A`, `surface` `#FFFFFF`,
  `accent` `#E8A020`, `muted` `#5A5650`, `border` `#E8E4DC`,
  `destructive` `#B45309`. No other colors.
- Type: Syne (`font-display`, headings/accents) + Inter (`font-sans`, body).
- Visible borders, sharp grid, radius scale 6 / 12 / 16 / 28px.
- Custom utility `border-structural` (1.5px solid foreground).

## Prerequisites

- Node.js 22 (`^22.13`): the workspace install includes `mobile/`, and Expo
  SDK 58 / React Native 0.88 require it. CI runs on Node 22 too.
- pnpm (`corepack enable && corepack prepare pnpm@latest --activate`)
- A Supabase project (for real database/auth — see below)

## Getting started

```bash
pnpm install            # whole workspace; also runs `prisma generate` (postinstall)
cp .env.example .env    # then fill in the Supabase values
pnpm dev                # http://localhost:3000 (redirects to /en)
```

`pnpm dev` runs Turbopack. The service worker is disabled in development by
default; to exercise the PWA, run a production build.

### Native app (`mobile/`)

The app uses native modules outside Expo Go, so it runs as a **development
build**. iOS needs Xcode and CocoaPods (`brew install cocoapods`).

```bash
cp mobile/.env.example mobile/.env.local   # Supabase keys + EXPO_PUBLIC_API_URL
pnpm dev --port 3001                       # the /api/v1 the app talks to
cd mobile && npx expo run:ios              # builds, installs and starts Metro
```

`npx expo run:android` does the same with an Android emulator. Cloud builds use
the `eas.json` profiles: `development` (internal devices),
`development-simulator`, `preview` and `production`.

- Routes live in `mobile/src/app/` (Expo Router): the `(auth)` group when
  signed out, the `(tabs)` group when signed in.
- Screens are built from `mobile/src/ui` (the web tokens and primitives).
- Strings come from `packages/core/messages` via `use-intl`; native-only keys
  sit under the `Native` namespace.
- Server data goes through TanStack Query (`mobile/src/lib/queries.ts`).
- Reminders are local notifications: `packages/core/src/reminders.ts` plans
  them (pure, tested), `syncReminders()` in `mobile/src/lib/reminder.ts` arms
  them.
- Offline, today's phrase and its audio stay available
  (`mobile/src/lib/offline.ts`); preparing and validating need the network.

## Environment variables

See `.env.example` for the documented template. All values come from the
Supabase dashboard ("Connect" → Prisma / ORMs).

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled connection (Supavisor, port 6543, `?pgbouncer=true`) — app runtime |
| `DIRECT_URL` | Direct connection (port 5432) — Prisma CLI / migrations |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon (public) key |

`.env` is gitignored; only `.env.example` is committed.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Dev server (Turbopack) |
| `pnpm build` | Production build (Turbopack) |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm test` | Unit tests (Vitest) — `pnpm test:watch` to iterate |
| `pnpm content:check` | Validate the seed catalog (add `--strict` to enforce coverage) |
| `pnpm stats` | Read-only retention funnel from the database: signed up, onboarded, reminder set, notifications enabled, first challenge done, returned D+1 / D+7 |
| `pnpm icons:generate` | Rasterize the app icons from their two SVG masters |
| `pnpm db:seed` | Sync the catalog from `prisma/seed-data/` |
| `pnpm db:generate` | Generate the Prisma client |
| `pnpm db:migrate` | Run a dev migration |
| `pnpm db:push` | Push the schema without a migration |
| `pnpm db:studio` | Open Prisma Studio |

## Project structure

```
app/
  [locale]/            Localized routes (/en, /fr)
    (app)/             Authenticated shell: today/, journal/, games/, profile/
    (public)/          onboarding/, login/, legal/
    ~offline/          PWA offline fallback page
  api/cron/reminders/  Daily Web Push sender (Vercel Cron)
  api/v1/              Bearer-token JSON API for the native app (today/,
                       challenge/, onboarding/, life-contexts/)
  auth/confirm/        Sign-in link target: verifies the OTP, sets the session
  manifest.ts          Web app manifest
  sw.ts                Service worker (Serwist)
  serwist/[path]/      Route handler that bundles & serves the SW
  globals.css          Tailwind v4 + design tokens
components/            ui/, layout/, challenge/, games/, onboarding/, profile/
i18n/                  routing.ts, request.ts, navigation.ts
lib/
  *-actions.ts         Server actions: thin wrappers (session auth -> service)
  services/            Domain logic as plain functions of a userId, shared by
                       the server actions and /api/v1; rules.ts = pure checks
  api/http.ts          /api/v1 plumbing: bearer auth, { error: code }, zod
  challenge.ts         Daily-challenge selection + weekly rhythm
  db.ts                Prisma client singleton (pg driver adapter)
  supabase/            client.ts (browser), server.ts (RSC), middleware.ts
mobile/                Expo (React Native) app — pnpm workspace member, own
                       toolchain; excluded from the web's tsc, ESLint and Vercel
packages/core/         @stap/core, shared by web and mobile (TS sources, no build)
  messages/            en.json, fr.json (next-intl and the native app)
  src/
    api-types.ts       The /api/v1 contract (response and error shapes)
    challenge-config.ts  Level band, repeat window, derived pool floor (ADR 0002)
    date.ts            UTC day/week keys
    locales.ts         UI locale list (en, fr)
    reminders.ts       Which reminders to send and when (ADR 0007)
    week.ts            Weekly progress in the user's timezone
    localize.ts        The localized-column accessor required by ADR 0001
prisma/
  schema.prisma        Business models (see ADR 0001 for localized columns)
  migrations/          Includes hand-written RLS and CHECK constraints
  seed-data/           Catalog sources: themes, life contexts, phrases/<level>.json
scripts/
  catalog-source.ts    Shared reader for the seed JSON
  content-check.ts     Catalog lint (`pnpm content:check`)
  db-seed.ts           Idempotent catalog sync
  stats.ts             Read-only retention funnel (`pnpm stats`)
tests/                 Vitest unit suite (pure logic; no DB, no network)
proxy.ts               Next 16 middleware: next-intl + Supabase session
types/                 Shared TypeScript types
```

## Architecture notes

- **Tailwind v4**: configuration is CSS-first (`@theme`, `@utility` in
  `globals.css`); there is no `tailwind.config.ts`.
- **Prisma 7**: ships no Rust query engine — the runtime connection uses the
  `@prisma/adapter-pg` driver adapter. The generated client lives in
  `lib/generated/prisma` (gitignored, regenerated via `postinstall`).
- **PWA**: `@serwist/turbopack` compiles the service worker with esbuild,
  independently of the Next bundler, so **Turbopack is kept for both dev and
  build** (no `--webpack`). The SW is served from a route handler at
  `/serwist/sw.js`; the offline fallback is `/en/~offline`.
- **The catalog**: phrases live in `prisma/seed-data/phrases/<level>.json`, one
  file per level so a content pull request stays reviewable. `pnpm db:seed` is
  idempotent and treats the JSON as authoritative — re-running fully resyncs,
  including the tag join tables. Slugs are append-only: `Challenge.phraseId` is
  `onDelete: Restrict`, so a phrase someone has already been served can be
  edited or re-tagged but never removed.
- **Challenge selection**: a user is served their own level plus the one below
  (ADR 0002), intersected with their chosen life contexts, then narrowed to
  avoid recent phrases and yesterday's theme. Each narrowing falls back rather
  than leaving a user with nothing. `pnpm content:check` validates the sources
  without a database and enforces the volume the rule needs — it imports the
  runtime's own constants from `packages/core/src/challenge-config.ts` so the thresholds
  cannot drift from the behaviour they protect.
- **i18n**: `next-intl` with an always-prefixed `[locale]` segment and
  browser/cookie locale detection. The middleware lives in `proxy.ts`
  (Next 16 renamed `middleware.ts` → `proxy.ts`); next-intl runs first to
  resolve the locale, then Supabase refreshes the session onto the same
  response so neither the locale nor the session is lost.

## Tests and CI

`pnpm test` runs a small Vitest suite over the pure logic — no database, no
network, no Next runtime — so it stays fast and needs no secrets. The scope is
deliberate: it targets the rules that already had a written rationale, so the
tests read as the decision rather than as a restatement of the code.

- `tests/challenge-config.test.ts` — the sliding level band (ADR 0002) and the
  derived pool floor.
- `tests/localize.test.ts` — the ADR 0001 accessor and its English fallback.
- `tests/date.test.ts` — the UTC day/week boundaries the whole cadence rests on.
- `tests/services-rules.test.ts` — the input rules every service enforces
  before writing (heard words, onboarding payload, reminder slot).
- `tests/game-content.test.ts` — deterministic seeding, so a refresh cannot
  reshuffle a board mid-game.
- `tests/theme-contrast.test.ts` — the palette's contrast contract, checked in
  **both** themes.
- `tests/selection-treatment.test.ts` — a source guard: the invariant ink hero
  must never be used to mean "selected", because it cannot invert and so
  disappears in dark mode.

Those last two exist because of a specific failure: three invisible-state
defects shipped and all of them passed axe, which compares text to its own
background and never a selected control to an unselected one. They are the
regression guard for a bug class that automated a11y testing does not cover.

CI (`.github/workflows/ci.yml`) runs typecheck, lint, the catalog check and the
tests on every push and pull request. It runs **without secrets** on purpose,
so a fork gets the same green tick and nothing in CI can reach real user data;
`pnpm build` is left to Vercel, which has the environment for it.

There is no end-to-end suite yet. It is the obvious next step and the reason it
has not happened is honest rather than accidental: it needs a disposable
database and a way past the magic link, which is a decision about test
infrastructure rather than a missing afternoon.

## The design system, live

`/en/design-system` renders the primitives, tokens and type ramp as a real
page. It is public and ships in production — worth knowing it is there, since
nothing in the app links to it. It is English-only and aimed at reviewers
rather than learners.

## Decisions

Architecture decisions with lasting consequences are recorded in
`docs/decisions/`:

| ADR | Decision |
| --- | --- |
| [0001](docs/decisions/0001-i18n-db-strategy.md) | Localized catalog fields use one column per locale (`_en` / `_fr`), read through the `localize()` accessor. |
| [0002](docs/decisions/0002-daily-challenge-level-band.md) | The daily challenge is drawn from a sliding two-level band, not from everything at or below the user's level. |
| [0003](docs/decisions/0003-account-deletion.md) | Account deletion is an irreversible hard delete through the Supabase admin API, not a tombstone. |
| [0004](docs/decisions/0004-catalog-audio-source.md) | Catalog audio is synthesized with Google Cloud TTS using one `nl-NL` voice throughout, not recorded and not varied by register. |
| [0005](docs/decisions/0005-sign-in-code.md) | Sign-in is a numeric code typed into the app, with the emailed link kept as a shortcut — iOS never opens a link in an installed web app. |
| [0006](docs/decisions/0006-app-icon.md) | The app icon is a drawn staircase, rasterized to PNG from two SVG masters by a committed script — an icon cannot load a webfont, and iOS needs a raster. |
| [0007](docs/decisions/0007-retention-reminders-by-default.md) | Retention is a goal: reminders are on by default (plus an evening follow-up), regularity is a weekly target rather than a streak, and success is measured in real-life steps per active user per week. |

## Connecting Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. In the dashboard, open **Connect** and copy the Prisma connection
   strings into `.env` (`DATABASE_URL`, `DIRECT_URL`) plus the project URL
   and anon key.
3. Define models in `prisma/schema.prisma`, then `pnpm db:migrate`.

## Deployment (Vercel)

The Prisma client is gitignored, so `postinstall` regenerates it during the
Vercel build. Set the four environment variables in the Vercel project
settings. No build flag overrides are required (Turbopack throughout).

<div align="center">

<img src="public/edh-tournaments-icon.svg" alt="EDH Tournaments logo" width="96" height="96" />

# EDH Tournaments

**Run multiplayer Commander tournaments without the spreadsheet.**

Pairings, pods, results and live standings in one place, with a public page anyone can follow.

[Live app](https://edh-tournaments.vercel.app) · [Try it without an account](https://edh-tournaments.vercel.app/trial)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)
[![License: All rights reserved](https://img.shields.io/badge/License-All_rights_reserved-red.svg)](LICENSE)

<br />

<img src="docs/images/landing.webp" alt="EDH Tournaments landing page" width="880" />

</div>

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Roles](#roles)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [License](#license)

## Features

Built for **multiplayer Commander (EDH)**: casual, cEDH or your group's house rules, in pods of 3 to 5. Already used by several game stores in Costa Rica.

### 🏆 For organizers

- **Tournaments** with name, format, number of rounds, player and table limits, and public visibility.
- **Players** can be added manually (no account needed) or join with their own `player` account. Search, rename, retire or remove them before they play.
- **Invitations** through a revocable link, a QR code or a short manual code.
- **Pods of 3 to 5 players.** Pairing avoids repeat opponents first, then groups players with similar scores.
- **House rules**: track kills, first blood and how each table was won (combat, commander damage, combo, poison…), plus informational rules for the public page: max bracket, proxies, banlist and mulligan.
- **Round control**: draft, start, timer and a "3/6 tables" progress count. In the draft, move players between tables by dragging or by tapping a player and picking a table. The latest round can be reopened to fix a result.
- **Fast results per table**: "Who won the table?" marks everyone else as a loss in one tap, then points, kills and the time the table finished (recorded automatically, editable). Errors show next to each field, saved tables fold into a compact summary, and each table shows whether it was really saved, with a retry if the connection fails. A round only closes once every table has valid results, and it tells you which ones are missing.
- **Live standings**, ranked by points, then wins, draws, fewer losses, win rate, kills and the average points of the opponents faced. Players tied on everything share the place. An info button explains the order, and an informational "average win time" column shows how fast each player wins.
- **Battle log** with the player of the tournament, records with clear owners (hunter, unstoppable, fastest win, best round…), tables of the night, records still up for grabs, and how the tournament was won.
- **Organizer statistics** across all their tournaments: recent champions, regular players, most played commanders with their win rate, and how games are won.
- **Automatic closing**: a tournament finishes by itself 24 hours after its last planned round, or after 30 days without activity.

### 🎴 For players

- An account with a **private name and a public nickname**, which is what tournaments show.
- Join with an invitation link (`/unirse/:token`), the manual code or a QR.
- **My decks** (`/mazos`): save your Moxfield or Archidekt deck links with their commander, searched on Scryfall. Optionally pick the deck you play in each tournament, until the first round starts; its commander shows next to your name in the standings.
- **My statistics** (`/estadisticas`): win rate, recent form, best result, win time, favorite way to win and per-tournament history.
- **Public profile** (`/u/:nickname`), off by default: when turned on, anyone with the link sees your stats, history and commanders from public tournaments. Never your email or name.
- **Life counter** (`/contador`) for 2 to 6 players, with dice, coin flip and a "who goes first" roulette.

### 🌐 For everyone

- **Public read-only page** at `/t/:slug` with standings, current round, tables, table times and the timer.
- **Trial mode** at `/trial`, no account required.
- **About** page (`/about`) with what the app does and how to get in touch.
- Email and password or Google sign-in with per-field validation, password recovery, profile photo, password change and self-service account deletion.
- **Settings**: language, reduce motion on this device, public profile, and **My data** (`/mis-datos`), a readable page with everything the app stores about your account, ready to save as PDF.
- **Spanish and English** interface.

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/images/rounds.webp" alt="A round in progress: one table saved and folded, another being recorded with Who won the table?" /></td>
    <td width="50%"><img src="docs/images/standings.webp" alt="Live standings with the podium and full ranking table" /></td>
  </tr>
  <tr>
    <td align="center"><b>Rounds</b>: progress, saved tables and one-tap results</td>
    <td align="center"><b>Standings</b>: podium and full ranking, updated live</td>
  </tr>
</table>

## Architecture

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/arquitectura/arquitectura-dark.png" />
  <img src="docs/arquitectura/arquitectura.png" alt="Architecture: the React + Vite app on Vercel talks directly to Supabase Auth and Postgres (RLS and RPC); the admin console goes through the admin-users Edge Function; Google handles sign-in and Scryfall the commander search; GitHub deploys to Vercel." />
</picture>

A single-page app on Vercel on top of Supabase. The browser talks directly to Supabase Auth and Postgres, where row-level security and RPC functions enforce permissions; only the admin console goes through an Edge Function. The diagram labels are in Spanish, like the rest of the docs; the source is [docs/arquitectura/arquitectura.html](docs/arquitectura/arquitectura.html).

## Roles

| Role          | Can                                                                                     |
| ------------- | --------------------------------------------------------------------------------------- |
| `player`      | Join tournaments, choose a deck, and see their own history and statistics.              |
| `organizer`   | Create and manage their own tournaments.                                                |
| `admin`       | Browse all data from `/admin`. Cannot create tournaments.                               |
| `super_admin` | Everything `admin` can do, plus manage any tournament, manage users and change roles.   |

New accounts pick `player` or `organizer` on first sign-in. Accounts that arrive through an invitation become `player` automatically. After that, only a `super_admin` can change the role. Permissions are enforced in Supabase (RLS, triggers and functions), not just in the UI.

## Project structure

```text
src/
├── app/          Bootstrapping, routes (AppRouter.tsx) and form limits
├── features/     One folder per screen or area (tournaments, player, admin, landing…)
├── components/   Shared pieces: ui/, layout/, feedback/, tournament/ and decks/
├── domain/       Pure logic: tables, pairing, scoring, statistics, timing and their tests
├── state/        Auth and tournament contexts
├── data/         Supabase repositories
├── lib/          Supabase client (loaded on demand), validation, Scryfall, motion and utilities
├── i18n/         Spanish (es/) and English (en/) strings, one file per area
└── styles/       Layered CSS, imported in order from index.css
supabase/         Migrations, the admin-users Edge Function and config
docs/             Architecture, design system, decisions, backlog and screenshots
public/           Images, robots.txt and sitemap
```

Imports use the `@/` alias, for example `@/components/ui/button`.

## Documentation

The project docs are in Spanish.

| Document                                             | What's inside                                 |
| ---------------------------------------------------- | --------------------------------------------- |
| [docs/architecture.md](docs/architecture.md)         | Layers, flows and sources of truth.           |
| [docs/design-system.md](docs/design-system.md)       | Colors, tokens and visual guidelines.         |
| [docs/decisions/](docs/decisions/)                   | Architecture decision records.                |
| [docs/auditoria-visual.md](docs/auditoria-visual.md) | Visual normalization: done and pending.       |
| [docs/pendientes.md](docs/pendientes.md)             | Product backlog.                              |
| [AGENTS.md](AGENTS.md)                               | Rules for coding agents.                      |

## License

© 2026 Jocsan Perez C. **All rights reserved.** See [LICENSE](LICENSE).

This repository is public so the work can be seen, not reused. Viewing it does not grant permission to copy, modify, run, host or deploy the code, in whole or in part. The app itself is free to use at [edh-tournaments.vercel.app](https://edh-tournaments.vercel.app). For any other use, ask first through its About page.

# TDD Evidence — Fases 1–2 (Fundação + Autenticação/Usuários)

**Source plan:** inline `/plan` output in session (2026-11-28). Decisions: Público = logged-in users; soft delete; owner+admin edit; **keep last 4 versions** (applies to fase 3).
**Branch:** `feat/fase-1-2-fundacao-auth`

## User journeys
1. As the first person to run the app, I create the administrator on `/instalacao`, which then locks itself.
2. As a user, I log in with e-mail/senha; wrong credentials give one generic PT-BR message.
3. As an admin, I create users, promote/demote, deactivate/reactivate and reset passwords — without ever leaving the system with zero active admins or deactivating myself.
4. As a non-admin, I cannot reach `/admin/*`; without a session I am sent to `/login`.
5. As an operator, the app runs on a local SQLite file by default, configured via `data/config.json` / `SQLITE_CAMINHO`.

## Task report
| Task | RED | GREEN | Guarantee |
|---|---|---|---|
| Config (`src/lib/config.ts`) | `npm test` → module not found (commit `c3256c9`) | 7/7 pass | default SQLite, round-trip save, invalid/malformed file → `ErroValidacao`, env override |
| DB + migrations (`src/lib/db.ts`) | same | 4/4 pass | tables created, idempotent migrate, FK on, unique e-mail at DB level |
| Errors (`src/lib/erros.ts`) | same | 8/8 pass | typed codes, PT-BR defaults, internals never leaked |
| Password + session (`senha.ts`, `sessao.ts`) | same | 10/10 pass | bcrypt hash, JWT HS256 8h, tamper/expiry/wrong-secret → null, secret required in prod |
| Validations (`validations/usuario.ts`) | same | 4/4 pass | e-mail normalization, PT-BR messages, min 8 password |
| `usuarioService` | same | 19/19 pass | journeys 1–3 incl. last-admin and self-deactivation guards, audit log |

GREEN commit: `dbe15c1` — `npm test` → 7 files, 52 tests passed.

## Refactor (tests kept green)
- bcrypt cost 4 under `NODE_ENV=test` (suite 10.5s → 0.5s); production stays 12.
- Unknown-e-mail path now compares against a real decoy hash (constant-time behaviour).
- `/login` and `/instalacao` forced dynamic (they were being prerendered and created the DB at build time).
- Turbopack `fs` tracing warnings silenced with `turbopackIgnore` on runtime config paths.

## Validation actually run
| Command | Result |
|---|---|
| `npm test` | 7 files, 52 tests passed |
| `npm run test:coverage` | Stmts 94% · Branches 88% · Funcs 95.16% · Lines 96.11% |
| `npx tsc --noEmit` | clean |
| `npx eslint .` | clean |
| `npm run build` | success, 0 warnings, all routes dynamic |
| HTTP smoke (real server actions, no JS) against `next start` | 10/10 PASS: install → lock, admin creates user, duplicate e-mail error, wrong password msg, user login, no admin link, `/admin` blocked, no cookie → `/login` |

## Known gaps
- `src/lib/auth.ts` (depends on Next `cookies()`) excluded from unit coverage; covered by the HTTP smoke test now and Playwright E2E in fase 6.
- No browser-based visual check yet: Chrome isn't installed on this machine. Playwright (fase 6) will add it.
- No rate limiting on login yet — tracked for fase 6 hardening.

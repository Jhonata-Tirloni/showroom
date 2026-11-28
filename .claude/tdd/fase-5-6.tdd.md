# TDD Evidence — Fases 5–6 (PostgreSQL/MongoDB, hardening, E2E, README)

**Source plan:** inline `/plan` output (2026-11-28), continued from phases 1–4.
**Branch:** `feat/fase-1-2-fundacao-auth`

## User journeys
1. As an admin, I switch data to PostgreSQL and/or files to MongoDB from **Configurações**, test the connection first, and apply. An empty destination receives a full copy with the same ids, so nobody has to log in again.
2. As an admin, if the destination already has data, the app connects to it without copying. If only the storage changes, file contents are re-homed.
3. As an operator, environment variables (`POSTGRES_URL`, `MONGODB_URL`, …) override the saved configuration, and the screen says so.
4. As a user, a wrong password doesn't wipe what I typed. After 5 failures (per e-mail + IP, 15 min) login is blocked with a PT-BR message.
5. As anyone, the app's pages are protected by a per-request nonce CSP and standard security headers, and uploaded HTML still runs isolated.

## Task report
| Task | RED | GREEN | Guarantee |
|---|---|---|---|
| Config providers (`lib/config.ts`) | `d849d7f`: 12 assertion failures | 18/18 | postgres/mongodb schemas, legacy config default, URL validation, env overrides, password masking |
| Storage contract (`tests/storage/contrato.ts`) | module not found | SQLite 5/5, PostgreSQL bytea 5/5, MongoDB GridFS 5/5 | same behaviour on all three backends |
| `lib/conexao.ts` + `configuracaoService` | module not found | unit 14/14 (SQLite); integration 10/10 (real PG 17 + MongoDB) | resolve form (blank URL keeps current), masked summary, test without migrating, copy-if-empty with ids preserved, content re-homed, config saved only after success, failure leaves config untouched, secrets never in error messages |
| Login rate limit (`lib/limitador.ts`, `services/loginService.ts`) | `npm run test:unit` → module not found | 10/10 | blocks after N failures, per e-mail+IP, normalized e-mail, success resets, bounded memory |
| Security headers (`lib/seguranca.ts`, `proxy.ts`) | module not found | 4/4 | nonce + strict-dynamic, no inline/eval in prod, `frame-ancestors 'none'`, `frame-src 'self'`, XFO DENY, nosniff, referrer and permissions policy; the content route keeps its own sandbox CSP |

## Bugs found by the E2E suite (each reproduced RED first, then fixed)
1. **Viewer showed a stale version** after publishing v2: the iframe URL for "current" never changed. Fix: the version number is always in the URL.
2. **Forms wiped user input on error** (React 19 resets uncontrolled fields after any action, including errors). Wrong password cleared the e-mail, and "Testar conexão" cleared the path, so "Salvar e aplicar" sent nothing. Regression assertion added to E2E step 10. Fix: `useFormularioAcao` submits via `onSubmit` + transition (no auto-reset) and keeps `action` as a no-JS fallback. Applied to all 7 forms.
3. **Horizontal overflow on phones** (admin header 535px at 375px; viewer 409px). The E2E screenshot helper now asserts `scrollWidth <= viewport` on every captured screen. Fix: wrapping header with a scrollable nav row, `min-w-0` on grid/flex children.
4. **Native file picker in English** ("Choose File"). Replaced with a PT-BR control.

## Validation actually run
| Command | Result |
|---|---|
| `npx tsc --noEmit` / `npx eslint .` | clean |
| `npm run test:coverage` (unit + integration) | **18 files, 154 tests passed**; Stmts 94.57% · Branches 87.57% · Funcs 93.45% · Lines 96.54% |
| `npm run test:integracao` | 15/15 against embedded PostgreSQL 17.12 + MongoDB memory server |
| `npm run test:e2e` (production build, Chromium) | **12/12**: install lock; CSP nonce headers; user admin; private upload shared with one user, with iframe script proven unable to read the parent page or cookie; tag required; new version + view old + restore; shared-user read-only; non-shared 404; tag grouping and filter; soft delete + admin restore; login lockout + input preserved; SQLite→SQLite migration via UI with 4 contents copied; zero CSP console violations. Screens captured at 375/1440 px with no horizontal overflow. |

## Known gaps
- The settings UI was exercised E2E only for SQLite→SQLite; Postgres/Mongo switching is covered by integration tests at the service level, not clicked in a browser (no PG/Mongo server available to the browser run).
- Rate limit and live connection swap are per process (documented in README: single Node process deployment).
- Old data is intentionally left in the source after a migration (no automatic cleanup).

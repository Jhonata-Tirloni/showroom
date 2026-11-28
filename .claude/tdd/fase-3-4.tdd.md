# TDD Evidence — Fases 3–4 (Arquivos, versionamento e galeria)

**Source plan:** inline `/plan` output (2026-11-28). Decisions applied: Público = logged-in users; soft delete (admin restores/purges); only owner + admin edit; **retain last 4 versions**.
**Branch:** `feat/fase-1-2-fundacao-auth` (continued)

## User journeys
1. As a user, I upload an `.html` file with a **required tag** (Dados/Simuladores/Descritivos/Outros) and choose Público or Privado; for Privado I pick who can access it.
2. As a viewer, I open a file and it renders as a React component (`VisualizadorHtml`) inside a sandboxed iframe; I can go fullscreen or open it in a new tab.
3. As the owner, I publish new versions; only the last 4 are kept; I can view and restore older ones (restoring creates a new version).
4. As the owner, I edit title/description/tag/visibility/sharing (no new version) and delete the file (soft delete).
5. As an admin, I see all files (including others' private ones and deleted ones), restore or purge deleted files, and transfer ownership.
6. As anyone without access, a private file is indistinguishable from a non-existent one (404).

## Task report
| Task | RED | GREEN | Guarantee |
|---|---|---|---|
| SQLite storage (`src/storage/sqliteArmazenamento.ts`) | `npm test` → module not found (commit `99f5719`) | 4/4 | save/read/remove binary, unique keys |
| Sandboxed response (`src/lib/respostaHtml.ts`) | same | 3/3 | CSP `sandbox allow-scripts` **without** `allow-same-origin`, `frame-ancestors 'self'`, nosniff, no-store |
| File validation (`src/validations/arquivo.ts`) | same | 5/5 | .html/.htm only, non-empty, ≤10 MB, rejects binary |
| `arquivoService` | same | 36/36 | upload, access matrix, listing/filters/counts, versioning + 4-version retention (rows **and** blobs), identical-version rejection, restore, edit, owner transfer, soft delete, admin restore/purge |
| `usuarioService.listarParaCompartilhar` | runtime RED: not a function | 1/1 | active users only, excludes self, minimal fields |

GREEN commit: `e3eb954`. `npm test` → 11 files, 97 tests passed.

## Refactor / hardening (tests kept green)
- Single composition root `src/lib/servicos.ts`; every page and action now gets services from it (Phase 5 will select Postgres/Mongo there).
- Storage writes happen **outside** DB transactions (works for a separate Mongo store later): content is written first, and removed if the transaction fails; old-version blobs are deleted only after commit. Two tests force a foreign-key failure inside each transaction to prove the cleanup (99 tests total).
- Strictly monotonic timestamps (`src/lib/relogio.ts`) for stable "most recent first" ordering.
- Tailwind classes for selected tags made literal (runtime-built classes aren't detected).
- `serverActions.bodySizeLimit` and `proxyClientMaxBodySize` set to 11 MB (10 MB file + multipart overhead).

## Validation actually run
| Command | Result |
|---|---|
| `npm test` | 11 files, 99 tests passed |
| `npm run test:coverage` | Stmts 94.29% · Branches 88.77% · `arquivoService` lines 100% |
| `npx tsc --noEmit` / `npx eslint .` | clean |
| `npm run build` | success, 0 warnings, all routes dynamic |
| HTTP smoke against `next start` (real multipart server actions) | **26/26 PASS**: upload redirect; required tag; non-HTML rejected; owner/shared/admin read 200, others 404, anonymous redirected; sandbox CSP without same-origin; gallery visibility; tag filter; v6 current with only 4 versions and 4 blobs kept; `?versao=3` ok, discarded v1 404, invalid 400; identical version rejected; shared user sees no edit actions and is redirected from edit; admin sees all files and the owner-transfer form; regular user blocked from `/admin/arquivos` |

## Known gaps
- Delete/restore/purge buttons use client JS (`BotaoAcao`); they're unit-tested in the service, but not yet clicked end to end. Playwright in Phase 6 will cover them.
- No visual or browser check (Chrome isn't installed on this machine).
- The server logs "Missing origin header" during the smoke test only because Node `fetch` doesn't send `Origin`; browsers always do.

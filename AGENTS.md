# AGENTS.md

Repo contract for OpenCode sessions.

## Product
Personal travel map browser. Static site. v1 is vanilla HTML/CSS/JS + Leaflet.
Read `specs/0001-v1.md` before any product change.

## Execution Rules
- Use **Superpowers** for any non-trivial task (multi-file, architectural, or behavioral changes).
- Use raw OpenCode only for single-file edits under 20 lines.
- Run `scripts/verify` before declaring any task complete.
- If you are confident with the code, feel free to add and commit your changes.

## Done Criteria
- Code exists and is committed-ready.
- `scripts/verify` passes (or fails with a clear, explained reason).
- Manual smoke test performed for UI changes.
- No secrets or API keys committed.
- Scope matches the spec or an explicit deviation is documented in `decisions/`.

## Commands
- `scripts/bootstrap` — set up repo after clone.
- `scripts/verify` — single source of truth for quality.
- `python3 -m http.server 8000` — serve locally for manual testing.

## Forbidden / Risky
- Do not add a backend, auth, or database in v1.
- Do not add a build tool or bundler without a new ADR in `decisions/`.
- Do not modify `Shanghai.md` source of truth; derive data into `data/`.
- Do not commit `.env` files or API keys.
- Do not add dependencies without updating `scripts/bootstrap` and `scripts/verify`.
- Do not skip `scripts/verify` for "quick fixes."

## Testing
- Every behavior change needs a test or a manual verification step recorded in the PR description.
- For UI: open the page, perform the user flow, screenshot if needed.
- For data: validate JSON with `python3 -m json.tool` or similar.

## Memory
- `specs/` — product specs (read before building).
- `decisions/` — ADRs (read before changing architecture).
- `docs/` — process and reference docs.
- `runs/` — session notes and retros.

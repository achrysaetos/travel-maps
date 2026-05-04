# Workflow

## Tiny Task Flow (< 20 lines, single file)
1. Read `AGENTS.md` and relevant spec.
2. Make the change.
3. Run `scripts/verify`.
4. Manual smoke test if UI-related.
5. Summarize and stop.

## Normal Shippable Task Flow
1. **Plan mode**: analyze the spec, ask clarifying questions if ambiguous.
2. **Build mode**: implement with tests/verification steps.
3. Run `scripts/verify`.
4. Manual smoke test.
5. Summarize changes, risks, and verification performed.
6. Stop for user review.

## Large Feature Flow
1. Create or update a spec in `specs/`.
2. Create an ADR in `decisions/` if architectural.
3. Break into vertical slices; propose order.
4. Implement slice 1 with tests.
5. Run `scripts/verify`.
6. User approval before slice 2.

## UI / Browser QA Flow
1. Implement the UI change.
2. Serve locally (`python3 -m http.server 8000`).
3. Open browser, perform the user flow.
4. Check console for errors.
5. Verify responsive layout if applicable.
6. Record results in task summary.
7. Future: Playwright tests run in CI for regression.

## Production Debugging Flow (for later)
1. Reproduce locally first.
2. Add logging or inspect state.
3. Fix with test covering the bug.
4. Run `scripts/verify`.
5. Document root cause in `runs/` retro if notable.

## Retro / Improvement Loop
- After every major feature or incident, create a note in `runs/`.
- Format: what happened, what worked, what slowed us down, action items.
- Update `AGENTS.md` or `WORKFLOW.md` if a process gap is found.

## Plan Mode vs Build Mode
- **Plan mode**: analysis, architecture, questions, breaking down work. No file changes.
- **Build mode**: writing code, running commands, verifying. File changes expected.
- Default to Plan mode for anything ambiguous or >3 files.

## Raw OpenCode vs Superpowers
- **Raw OpenCode**: tiny edits, quick research, reading files.
- **Superpowers**: multi-file changes, feature implementation, refactoring, any task where verification matters.
- When in doubt, use Superpowers.

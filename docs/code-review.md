# Code Review

## What to Review
- Does the change match the spec?
- Is the scope minimal? Any accidental files included?
- Does `scripts/verify` pass?
- Are there manual test steps recorded?
- Any secrets, API keys, or debug code left behind?
- Does the code follow the existing plain-JS style?

## Review Process
1. Agent completes task and summarizes changes.
2. User reads summary and inspects diff.
3. If changes are >3 files or architectural, do a line-by-line review.
4. Approve or request changes with specific files/lines.
5. Agent addresses feedback and re-runs `scripts/verify`.

## Review Checklist for Agents
Before submitting for review, confirm:
- [ ] Only intended files were changed.
- [ ] `scripts/verify` passes.
- [ ] Manual smoke test performed for UI changes.
- [ ] No `console.log` or debug code left in production paths.
- [ ] Data files are valid JSON.
- [ ] No new dependencies added without discussion.

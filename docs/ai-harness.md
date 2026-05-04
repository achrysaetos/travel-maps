# AI Harness

This document describes the mature agent stack for this repository.

## Current Stack

### Implementation: OpenCode + Superpowers
- **OpenCode** is the primary coding agent.
- **Superpowers** is the default execution process for any non-trivial task.
- Raw OpenCode is reserved for tiny edits (<20 lines, single file).

### Memory: AGENTS.md + Instructions Files
- `AGENTS.md` is the repo contract; every agent session must read it.
- `WORKFLOW.md` defines process: Plan mode vs Build mode, task sizes, review rules.
- `specs/` and `decisions/` are durable memory for product and architecture.
- `runs/` holds session notes and retros.

### Browser QA: Playwright MCP
- **Playwright MCP** is enabled in `opencode.json` for browser inspection.
- Use it to debug DOM state, take screenshots, and verify interactive behavior.
- Committed Playwright tests will be added post-v1 for regression protection.

### External Automation: browser-use MCP
- **browser-use MCP** is configured but **disabled by default**.
- Enable only for external web automation tasks (e.g., scraping data from a website).
- Do not use for local UI QA; use Playwright instead.

## Future Additions (post-v1)

### Datadog MCP
- Add when the project has production logs, APM, or traces.
- Not needed for a static site.

### Ranger-Style Auto QA
- Consider when UI QA becomes a bottleneck.
- An agent loop that runs tests, inspects failures, and proposes fixes.
- Requires a stable test suite first.

## Human Authority
- Human remains the merge and release authority.
- Agents do not commit or push without explicit permission.
- Agents do not enable disabled MCPs without explicit permission.

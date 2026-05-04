# Agent Readiness Checklist

Use this checklist before declaring the repo ready for autonomous agent work.

- [ ] `scripts/bootstrap` runs without errors on a clean clone.
- [ ] `scripts/verify` runs and passes (or fails clearly with actionable output).
- [ ] CI runs `scripts/bootstrap` then `scripts/verify` and matches local behavior.
- [ ] `.env.example` exists if the project needs environment variables.
- [ ] No production secrets are required for local development.
- [ ] `docs/architecture.md` exists and is current.
- [ ] `docs/testing.md` exists and is current.
- [ ] `AGENTS.md` exists and has been followed on at least one task.
- [ ] At least one tiny agent PR/task has been completed, reviewed, and merged.
- [ ] Branch protection and secret scanning are enabled once a remote repo exists.

## Not ready yet?

If any item is unchecked, fix it before asking an agent to build a feature.
An incomplete harness leads to spec drift, weak verification, and rework.

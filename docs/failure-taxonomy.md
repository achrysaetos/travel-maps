# Failure Taxonomy

Use these categories when something goes wrong. Document in `runs/`.

| Category | Symptom | Prevention |
|----------|---------|------------|
| **Spec ambiguity** | Built the wrong thing because the spec was vague. | Ask clarifying questions in Plan mode before building. |
| **Missing context** | Agent did not read `AGENTS.md`, spec, or ADR. | Require agent to confirm context read. Keep docs short. |
| **Wrong architecture** | Chose a pattern that conflicts with existing code. | Read `docs/architecture.md` first; propose changes in Plan mode. |
| **Scope creep** | Delivered extra features not in spec. | Strict non-goals list; new features need new specs. |
| **Weak tests** | Change passed verify but broke in production. | Add a test or manual verification step for every behavior change. |
| **Broken verification** | `scripts/verify` passed but should have failed. | Make verify strict; no silent success. |
| **Environment issue** | Works on agent machine but not user machine. | Use `scripts/bootstrap` to standardize setup. |
| **Dependency mistake** | Added dependency that is hard to install or unnecessary. | Prefer vanilla; discuss before adding deps. |
| **Security risk** | Committed secret, used HTTP, introduced XSS. | Scan for secrets in verify; review all external script inclusions. |
| **UI not verified** | Layout broken or console errors on load. | Mandate manual smoke test for UI changes. |
| **Review missed issue** | Obvious bug made it past review. | Use checklist; require specific test evidence. |
| **Overengineering** | Added abstraction for a simple problem. | Prefer boring solutions; match existing complexity. |
| **Agent ignored instruction** | Violated `AGENTS.md` or spec constraint. | Short, enforced contracts; verify at end of task. |

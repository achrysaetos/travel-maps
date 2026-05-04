# Release

## v1 Release Process
1. All acceptance criteria in `specs/0001-v1.md` are met.
2. `scripts/verify` passes.
3. Manual QA completed on the target browser(s).
4. User approves the final state.
5. Tag the commit: `git tag v1.0.0`
6. Push tag to remote.
7. Enable GitHub Pages (or deploy to static host).

## Post-v1 Releases
- Follow semantic versioning for data and code changes.
- Any breaking change to data schema requires a minor version bump.
- Bug fixes require a patch version bump.
- Document changes in a `CHANGELOG.md` once the project matures.

## Deployment
- This is a static site. Deployment is copying files to a static host.
- No database migrations, no rolling deploys, no feature flags.
- If a build step is added later, update this doc.

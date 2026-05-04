# Travel Maps Planner

An interactive map for curated city travel guides.

## Current Status
- v1 spec defined in `specs/0001-v1.md`
- Harness created for OpenCode + Superpowers workflow
- No product code yet — awaiting implementation approval

## Quick Start
```bash
scripts/bootstrap
scripts/verify
python3 -m http.server 8000
# open http://localhost:8000
```

## Project Structure
```
├── index.html          # App entrypoint (not yet created)
├── app.js              # Map logic (not yet created)
├── style.css           # Styles (not yet created)
├── data/
│   └── shanghai.json   # POI data (not yet created)
├── specs/              # Product specs
├── decisions/          # Architecture Decision Records
├── docs/               # Process and reference docs
├── scripts/            # Bootstrap and verification
└── runs/               # Session notes and retros
```

## Contributing (Agent Workflow)
1. Read `AGENTS.md` and `WORKFLOW.md`.
2. Read the relevant spec in `specs/`.
3. Use Superpowers for any non-trivial task.
4. Run `scripts/verify` before finishing.
5. Stop for approval before merging.

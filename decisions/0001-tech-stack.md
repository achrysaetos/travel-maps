# Decision 0001 — Tech Stack for v1

## Context
We need the smallest possible working version of an interactive travel map. The user explicitly asked for "raw html file for starters" and a static site with real maps.

## Decision
Use vanilla HTML/CSS/JS with Leaflet.js, served as static files.

## Rationale
- **Raw HTML for starters:** Matches the user's explicit preference. Keeps cognitive load minimal. No build step means no toolchain drift.
- **Static site:** Perfect for a personal, read-only browsing tool. Hosts free on GitHub Pages.
- **Leaflet.js:** Mature, open-source, works via CDN, no API key required for the library itself. Tiles can use free OSM/CartoDB layers.
- **JSON data:** Simple to hand-edit, simple to validate, easy to migrate later if we add a build step.
- **No framework:** v1 has one view (map + sidebar). A framework adds more complexity than value.
- **No build tool:** We have <5 source files. A bundler is overkill.

## Consequences
- **Positive:** Immediate load in any browser; trivial to debug; zero dependency management.
- **Negative:** No type safety; no component reuse; scaling to 10+ cities may warrant a generator.
- **Migration path:** If we later adopt Astro/Next.js, `data/*.json` and the JS logic migrate cleanly.

## Alternatives Considered
| Option | Why Rejected |
|--------|--------------|
| Next.js + React | Build step, bundler, and framework overhead for a single page. |
| Mapbox GL JS | Requires access token; licensing complexity for self-hosting. |
| Google Maps Embed | Requires API key; limited customization; not fully offline. |
| Astro | Excellent static generator, but still a build step. Defer to v2 if page count grows. |

## Status
Accepted for v1. Revisit after v1 ships and we have user feedback.

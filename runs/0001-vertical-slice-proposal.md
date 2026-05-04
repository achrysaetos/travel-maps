# Vertical Slice Proposal — v1 Shanghai Map

## Goal
Deliver the smallest working version of the interactive Shanghai map that satisfies the v1 spec.

## What This Slice Includes
1. A structured data file with 20–30 top-tier POIs from `Shanghai.md`.
2. A single `index.html` that loads Leaflet via CDN.
3. A vanilla JS app that renders markers, shows a sidebar with category filters, and opens popups on click.
4. Basic CSS for a two-pane layout (sidebar + map).
5. Verification that the page loads without errors and markers appear.

## Files to Create
| File | Purpose |
|------|---------|
| `data/shanghai.json` | POI array (~20–30 items, Tier S and A only) |
| `index.html` | HTML shell, Leaflet CDN, script/css links |
| `app.js` | Fetch data, init map, render markers, handle filters |
| `style.css` | Layout, sidebar, popup styles |

## Tests / Verification
- `scripts/verify` must pass (JSON valid, no secrets).
- Manual smoke test: open page, confirm map tiles load, confirm ≥20 markers visible.
- Manual interaction test: click category filter, confirm markers hide/show; click marker, confirm popup opens.
- Console check: zero errors on load.

## Risks
| Risk | Mitigation |
|------|------------|
| Coordinate research is tedious | Use approximate coords from Wikipedia/quick search for top 30 only |
| Leaflet CDN blocked | Test locally; document tile fallback if needed |
| Scope creep (itinerary builder, multi-city) | Strict non-goals enforcement; any new feature needs new spec |
| Mobile layout issues | Keep CSS simple; test resize but do not optimize for mobile as a hard requirement in v1 |

## Implementation Plan
1. **Data**: Extract top 30 places from `Shanghai.md`, create `data/shanghai.json` with id, name, category, tier, lat, lng, description.
2. **HTML**: Create `index.html` with Leaflet CSS/JS CDN, container divs for map and sidebar.
3. **JS**: Write `app.js` — fetch JSON, init Leaflet map centered on Shanghai, loop POIs to create markers, build category filter UI, bind popups.
4. **CSS**: Write `style.css` — full-height map, fixed sidebar, popup styling.
5. **Verify**: Run `scripts/verify`, perform manual smoke test.
6. **Stop**: Present results for approval.

## Out of Scope (Non-Goals)
- More than one city.
- Itinerary builder or user preferences.
- Search or autocomplete.
- Marker clustering.
- Offline service worker.
- Build tool or bundler.

## Approval Request
If you approve this slice, I will implement it in one Superpowers session and stop for review.

If you want changes (e.g., fewer POIs, different categories, start with a different city), tell me now.

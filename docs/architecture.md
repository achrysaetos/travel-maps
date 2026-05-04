# Architecture

## Overview
A single-page static site. No backend. No build step for v1.

## Directory Layout
```
/
├── index.html          # Entrypoint
├── app.js              # Map init, data load, filtering, UI logic
├── style.css           # Layout: map + sidebar + detail panel
├── data/
│   └── shanghai.json   # POI array (source of truth)
├── specs/              # Product specs
├── decisions/          # ADRs
├── docs/               # Repo docs
└── runs/               # Session notes, retros
```

## Components

### Map Layer
- Leaflet.js loads via CDN in `index.html`.
- Tile layer: CartoDB Positron (light, minimal, free) with OpenStreetMap fallback.
- Marker layer: standard Leaflet markers; colored by tier (S=red, A=orange, B=blue, C=gray).

### Data Layer
- `fetch('data/shanghai.json')` on load.
- Parsed into an in-memory array.
- Filtered reactively when user selects categories.

### UI Layer
- Sidebar: category checkboxes + place list.
- Map: marker cluster (v1 uses simple markers; clustering is future).
- Detail: Leaflet popup or a small overlay panel.

## Constraints
- No framework (React, Vue, etc.) in v1.
- No bundler (Webpack, Vite, etc.) in v1.
- No external API calls except Leaflet CDN and map tiles.
- All data lives in the repo.

## Future Evolution (post-v1)
- Add more cities as `data/<city>.json`.
- Introduce a static site generator (Astro, 11ty) if page count grows.
- Add marker clustering if a city exceeds 100 POIs.
- Add a lightweight itinerary builder (localStorage only).

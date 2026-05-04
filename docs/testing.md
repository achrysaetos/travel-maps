# Testing

## Philosophy
Every behavior change needs a verification step. If you cannot verify it, do not ship it.

## Current Stack (v1)
- **Manual testing**: open `index.html` in a browser, perform the user flow.
- **JSON validation**: `python3 -m json.tool data/*.json` (run via `scripts/verify`).
- **Console check**: zero errors on page load.
- **Network check**: no unexpected external requests beyond Leaflet CDN and map tiles.

## Future Stack (post-v1)
- **Playwright**: end-to-end browser tests for regression protection.
- **Visual regression**: screenshot diffing if UI stabilizes.

## How to Test UI Changes
1. Serve locally: `python3 -m http.server 8000`
2. Open `http://localhost:8000`
3. Perform the user flow from `specs/0001-v1.md`.
4. Check browser console for errors.
5. Test responsive layout by resizing the browser.
6. Record results in the task summary.

## How to Test Data Changes
1. Validate JSON syntax: `python3 -m json.tool data/shanghai.json`
2. Load the page and confirm new markers appear.
3. Confirm filters still work.

## Adding New Test Types
When the project grows beyond raw HTML:
1. Add the test runner to `scripts/bootstrap`.
2. Add the test command to `scripts/verify`.
3. Document the test type here.
4. Add a sample test that proves the harness works.

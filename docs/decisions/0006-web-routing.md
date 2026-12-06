Status: Accepted

# 0006 Web client routing for the notes and health screens

Date: 2026-12-06
Spec: docs/specs/0001-simple-notes-app.md (AC-1, AC-2, AC-4, AC-8 to AC-11; assumption "The health screen is a separate screen/route")

## Context
The web client has two screens: notes (list, add, delete) and health. The spec states that the health screen is a separate screen/route from the notes screen. The web app currently has no routing and no dependencies besides React. The Vite dev server proxies `/api` to the backend.

## Decision
1. Use **React Router** in library (declarative) mode with browser history (`BrowserRouter`, `Routes`, `Route`, `Link`). No data loaders, actions or framework mode.
2. Routes:
   - `/` renders the notes screen.
   - `/health` renders the health screen.
   - Any other path redirects to `/`.
3. A minimal navigation link to each screen is rendered so both screens are reachable.
4. The exact version and API are verified against the installed package by web-dev before use.

## Alternatives Considered
- **A. React Router, library mode (chosen).**
  Pros: standard, well-known API; real URLs per screen with back/forward and deep links; easy to test with an in-memory router.
  Cons: adds one runtime dependency for two routes.
- **B. Hand-written router on `window.location.pathname` and the History API.**
  Pros: no dependency; a few dozen lines.
  Cons: reinvents link handling, `popstate` and testing helpers; custom code to maintain.
- **C. Hash routing (`#/health`), hand-written.**
  Pros: works on any static host without a fallback rule; no dependency.
  Cons: less clean URLs; same custom-code cost as B.
- **D. No URL routing (screen switch held in React state).**
  Pros: simplest.
  Cons: no URL per screen, no deep link to the health screen, no back button; weak fit for "separate screen/route".

## Consequences
- `web/package.json` gains `react-router` as a dependency.
- Browser-history routing needs an SPA fallback to `index.html` on any production static host. The Vite dev and preview servers already provide it. No production hosting is defined in this project.
- The `/health` web route does not collide with the API, which lives under `/api/v1`.

## Recommendation
Adopt alternative A.

## Questions for the owner
None.

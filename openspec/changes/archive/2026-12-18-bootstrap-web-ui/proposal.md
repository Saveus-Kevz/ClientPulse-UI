# Proposal

## Why

`ClientPulse-UI` is a freshly scaffolded Vite + React + TypeScript app that currently renders
the default Vite splash page. There is no routing, no shared layout, no way to reach the
ClientPulse backend, and no authentication. Every future UI change — starting with customer
management — depends on those foundations, so they need to land as one focused, reviewable
slice before feature work begins.

## What Changes

- Replace the Vite starter screen with an **application shell**: a router, a shared layout
  (header, navigation, content region), and route-level not-found/error presentation.
- Add a **typed API client** that calls the backend through the relative `/api` prefix, so the
  Vite dev proxy handles CORS and no absolute backend URL appears in application code.
- Add **authentication**: login, registration, logout, session persistence across reloads, and
  an `Authorization: Bearer <token>` header on authenticated requests.
- Add **protected routes** that redirect unauthenticated users to login, plus a single global
  handler that clears the session and redirects to login on any `401` response.
- Add **form validation** for the login and registration forms.
- Establish a **test baseline** for these behaviors with Vitest + Testing Library.
- Configure **Tailwind CSS v4** (`@tailwindcss/vite`) and record a clean enterprise blue
  token palette in `src/index.css` and `.agents/design-context.md`.

Deliberately out of scope: customer list/search/pagination/create/edit/delete. That is the
follow-up change `add-customer-management-ui`. The design system itself (shared component
library) is also out of scope beyond the token palette and utility-class convention.

## Capabilities

### New Capabilities

- `app-shell`: application routing, shared layout, navigation, and not-found presentation.
- `api-client`: typed HTTP access to the backend through the `/api` prefix, including bearer
  token injection and error normalization.
- `user-auth`: registration, login, logout, session persistence, protected-route guarding, and
  `401` handling.

### Modified Capabilities

None. This is the first change in the repository; `openspec/specs/` is empty.

## Impact

- **Code**: `src/main.tsx` and `src/App.tsx` replaced; new `src/app/` (shell, router, layout),
  `src/features/auth/` (pages, session context, forms), `src/lib/api/` (client, error types),
  plus tests alongside each. `src/index.css` becomes the Tailwind entry with `@theme` tokens;
  the old Vite splash styles (`src/App.css`) are removed with the template.
- **Dependencies**: adds `react-router-dom`; `tailwindcss` and `@tailwindcss/vite` are
  installed as dev dependencies. Vitest, jsdom, and Testing Library are already installed.
- **Backend**: consumes existing auth endpoints on `http://localhost:8080` through the dev
  proxy. Exact endpoint paths are an assumption to confirm — see `design.md`.
- **Config**: `vite.config.ts` already proxies `/api` → `http://localhost:8080`; it gains the
  `tailwindcss()` Vite plugin. The backend is not modified from this repo.

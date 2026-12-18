# Design

## Context

See `proposal.md` — Why. The relevant current state:

- The app is the untouched Vite `react-ts` template: `src/main.tsx` mounts `src/App.tsx`, which
  renders a splash page. There is no router, no state management, no HTTP layer.
- `vite.config.ts` already proxies `/api` → `http://localhost:8080` with `changeOrigin`, and
  Vitest is configured with the `jsdom` environment.
- `AGENTS.md` fixes the conventions this design must satisfy: functional components, typed API
  responses, no `any`, form validation, `Authorization: Bearer <token>`, and `401` → clear
  session + redirect to login.
- The backend is not in this repo and must not be modified from here.

## Goals / Non-Goals

**Goals:**

- One place that declares routes, one layout, one HTTP client, one auth store.
- Auth state readable from anywhere in the tree without prop drilling.
- A single chokepoint for `401` handling, so no screen implements its own redirect.
- Behaviors in the delta specs are covered by tests that run under `npm test`.

**Non-Goals:**

- Server-side rendering, code splitting per route, or a design system.
- Refresh tokens or silent re-auth (the brief specifies bearer tokens only).
- Role-based authorization or permission gating — there are no roles in scope.
- Any customer-management screen (separate change).

## Decisions

### Routing: `react-router-dom` v7, data-router API

Use `createBrowserRouter` with a route-object tree, rendered through `RouterProvider`.

- *Why*: it is the ecosystem default, the route tree is declarative and readable in one file,
  and `errorElement` gives per-route error containment for free (satisfies "route failures are
  contained" without hand-rolled error boundaries).
- *Alternatives*: `BrowserRouter` + `<Routes>` is simpler but puts error/loading handling in
  every component; TanStack Router offers better type safety but a heavier concept count for a
  four-route app.
- Protected routes are expressed as a layout route (`ProtectedLayout`) that renders
  `<Outlet />` only when a session exists, otherwise `<Navigate to="/login" state={{ from }} />`.

### Auth state: a React context backed by `localStorage`

A single `AuthProvider` owns `{ user, token, status }` and exposes `login`, `register`,
`logout`, plus a `sessionExpired` handler.

- *Why*: context is enough for one small, app-wide slice; no state library is justified yet.
- *Token storage*: `localStorage` under a single namespaced key, chosen for survival across
  reloads and tabs. Accepted trade-off: readable by any script on the origin (XSS). Mitigated by
  keeping no other secrets client-side and by short-lived backend tokens.
- *Alternatives*: `sessionStorage` (re-login per tab, rejected as user-hostile here); in-memory
  (re-login on every refresh, rejected because no refresh-token flow exists).

### Session bootstrap: confirm the stored token before trusting it

On startup, if a token exists, `AuthProvider` calls `GET /api/auth/me` and only then marks the
session active; a `401` during bootstrap clears storage and falls through to unauthenticated.

- *Why*: a stale token in `localStorage` must not render protected screens before it is proven
  valid (spec: "Stored session is not trusted blindly").
- *Trade-off*: one extra request on cold start; the shell renders a neutral loading state until
  bootstrap settles.

### HTTP: a thin typed `fetch` wrapper, no axios

`src/lib/api/client.ts` exports `apiRequest<T>(path, options)` which:

1. prefixes `path` with `/api`,
2. sets `Content-Type: application/json` when a body is present,
3. attaches `Authorization: Bearer <token>` from a token accessor injected at module init,
4. parses JSON, and
5. throws a single `ApiError { status, code?, message, details? }` for non-2xx or transport
   failures,
6. calls the registered `onUnauthorized` callback on `401`.

- *Why*: zero dependencies, full control over the error shape, and the `401` hook lives in one
  function. A module-level token accessor avoids importing React state into the client.
- *Alternatives*: axios — interceptors are convenient but the dependency buys nothing the
  wrapper does not already do in ~60 lines.

### Errors: one `ApiError` type, rendered per form/route

Forms show `error.message` inline; route-level failures fall through to the router's
`errorElement`. The backend's error body is mapped best-effort (`message`/`error`/`detail`
fields) with a status-based fallback string.

### Validation: hand-written field validators, no schema library

Each form declares a `validate(values) => Record<field, string>` function; submission is blocked
while any message is non-empty.

- *Why*: two forms with four fields do not justify `zod` + `react-hook-form` yet; the convention
  in `AGENTS.md` is "validate form input", not "use a library".
- *Revisit when*: customer-management forms arrive (many fields, cross-field rules) — that is
  the natural point to adopt `react-hook-form` + `zod` in a dedicated change.

### Layout and styling: plain CSS modules

`AppLayout` renders a header (brand, nav, session actions) and a `<main>` content region; each
component imports its own `*.module.css`.

- *Why*: no build-config change, no new convention to document, and the shell is small.

### Testing: Vitest + Testing Library, colocated

- Pure units (client, validators) tested directly.
- `AuthProvider` and route guards tested by rendering a memory router with a stubbed `fetch`.
- `localStorage` is cleared between tests; explicit `afterEach(cleanup)` stays, since
  `globals: false` means Testing Library's auto-cleanup does not register.

### Directory shape

```
src/
  app/            router.tsx, AppLayout.tsx, ProtectedLayout.tsx, NotFound.tsx
  features/auth/  AuthProvider.tsx, useAuth.ts, LoginPage.tsx, RegisterPage.tsx, validators.ts
  lib/api/        client.ts, errors.ts, auth.ts (endpoint wrappers + response types)
  test/           setup helpers (fetch stub, renderWithProviders)
```

Feature-first folders keep the follow-up `add-customer-management-ui` additive: it introduces
`src/features/customers/` and one route entry.

## Risks / Trade-offs

- **Backend endpoint paths are assumed, not confirmed.** The design assumes
  `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`,
  and a JSON body containing at least a token. → Confirm against the backend (Swagger/OpenAPI or
  the controller) before implementation; if paths differ, only `src/lib/api/auth.ts` changes.
  This is the one unknown that could alter task order, so it is verified in the first task.
- **Token in `localStorage` is XSS-readable.** → Accepted; no other secrets client-side, tokens
  short-lived. Documented in `AGENTS.md` boundaries so it is a conscious choice.
- **`/api/auth/me` on every cold start adds latency.** → Neutral loading state in the shell;
  the call is small and cached implicitly by the browser only when the backend sets headers.
- **Router v7 data APIs are newer than most examples.** → Keep to `createBrowserRouter`,
  `RouterProvider`, `Outlet`, `Navigate`, `useNavigate`, `useLocation` — the stable subset.
- **Two `401` sources (bootstrap vs. in-session) can double-redirect.** → The handler is
  idempotent: clearing an already-empty session and navigating to `/login` when already there is
  a no-op, which also satisfies the "no redirect loop" scenario.

## Open Questions

- Whether the backend returns the user profile alongside the token on login (if it does, the
  bootstrap `/me` call can be skipped on the first load). Does not change the specs or task
  breakdown.

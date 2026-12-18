# Design

## Context

See `proposal.md` — Why. The relevant current state:

- The app is the untouched Vite `react-ts` template: `src/main.tsx` mounts `src/App.tsx`, which
  renders a splash page. There is no router, no state management, no HTTP layer.
- `vite.config.ts` already proxies `/api` → `http://localhost:8080` with `changeOrigin`, and
  Vitest is configured with the `jsdom` environment. Tailwind CSS v4 is wired through
  `@tailwindcss/vite`, with design tokens declared in `src/index.css` (`@theme`) and documented
  in `.agents/design-context.md`.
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

On startup, a stored token is trusted only if it is still within its recorded expiry. If it is,
`AuthProvider` calls `GET /api/auth/me` and marks the session active only on success; a `401`
clears storage and falls through to unauthenticated. If the recorded expiry has already passed,
storage is cleared without any request.

- *Why*: a stale token in `localStorage` must not render protected screens before it is proven
  valid (spec: "Stored session is not trusted blindly").
- *Expiry*: `AuthResponse.expiresInSeconds` is converted to an absolute timestamp at sign-in and
  stored beside the token, so an obviously dead token costs nothing on cold start and there is no
  timer to manage — expiry is evaluated whenever the session is read.
- *Trade-off*: one extra request on cold start for a live token; the shell renders a neutral
  loading state until bootstrap settles.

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

### Layout and styling: Tailwind CSS v4 with a clean enterprise blue theme

`AppLayout` renders a header (brand, nav, session actions) and a `<main>` content region, styled
with Tailwind utility classes. Design tokens live in `src/index.css` under `@theme` (primary,
neutral, status, chart, fonts, radius) and are documented in `.agents/design-context.md`;
components use token classes (`bg-primary`, `text-neutral-700`, `border-neutral-200`) rather
than raw hex values.

- *Why*: utility classes keep styles beside the markup, the Vite plugin requires no PostCSS or
  `tailwind.config`, and the installed `dashboard-design` skill's patterns are Tailwind-native.
- *Why this palette*: clean enterprise blue — `#2563EB` primary on slate neutrals, Inter stack,
  restrained surfaces — matches ClientPulse's professional/CRM audience.
- *Trade-off*: long class strings are possible; extract a small component when a class list
  repeats. The `dashboard-design` skill's Tailwind examples use placeholder `indigo-*`/`gray-*`
  classes and must be mapped to our token classes.
- *Alternatives*: plain CSS modules (rejected — user chose Tailwind to align with the design
  skill); a component library (out of scope for this change).

### Testing: Vitest + Testing Library, colocated

- Pure units (client, validators) tested directly.
- `AuthProvider` and route guards tested by rendering a memory router with a stubbed `fetch`.
- `localStorage` is cleared between tests; explicit `afterEach(cleanup)` stays, since
  `globals: false` means Testing Library's auto-cleanup does not register.

### API contract (confirmed)

Read directly from `ClientPulse/src/main/java/com/example/ClientPulse/auth/AuthController.java`
and its records:

- `POST /api/auth/register` → `201`, body `{ email, password }`, returns `AuthResponse`.
- `POST /api/auth/login` → `200`, body `{ email, password }`, returns `AuthResponse`.
- `GET /api/auth/me` → `200`, returns `{ id: UUID, email, role }`; requires a bearer token.
- **No sign-out endpoint.** `SecurityConfig` is `STATELESS` and permits only register/login (plus
  Swagger and H2 console) anonymously; every other path requires a valid JWT.
- `AuthResponse` = `{ accessToken, tokenType, expiresInSeconds, user: { id, email, role } }`.
- Backend validation to mirror in the UI: email required, valid, ≤255 chars; password 8–72.

`src/lib/api/auth.ts` declares these types and is the only file that names the paths.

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

- **The auth contract is confirmed, not assumed.** It was read directly from
  `ClientPulse/src/main/java/com/example/ClientPulse/auth/AuthController.java` and its records —
  see "API contract (confirmed)" below. Notably there is **no sign-out endpoint**, so sign-out is
  client-side only. If the backend changes these paths, only `src/lib/api/auth.ts` is affected.
  Re-verify against `/v3/api-docs` in task 1.1.
- **Token in `localStorage` is XSS-readable.** → Accepted; no other secrets client-side, tokens
  short-lived. Documented in `AGENTS.md` boundaries so it is a conscious choice.
- **`/api/auth/me` on cold start for a live token adds latency.** → Short-circuited entirely for
  expired tokens, bounded to one small call otherwise, with a neutral loading state in the shell
  while it settles.
- **Router v7 data APIs are newer than most examples.** → Keep to `createBrowserRouter`,
  `RouterProvider`, `Outlet`, `Navigate`, `useNavigate`, `useLocation` — the stable subset.
- **Two `401` sources (bootstrap vs. in-session) can double-redirect.** → The handler is
  idempotent: clearing an already-empty session and navigating to `/login` when already there is
  a no-op, which also satisfies the "no redirect loop" scenario.

## Open Questions

None. The login response already carries the user profile, so bootstrap only needs the extra
`/me` call when restoring a session from storage — already covered by the design above.

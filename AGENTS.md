# AGENTS.md

Guidance for AI agents working in this repository. Follow these rules unless the user
explicitly overrides them.

## Stack

React + TypeScript + Vite + Tailwind CSS v4 (`@tailwindcss/vite`).

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server with hot reload on http://localhost:5173 |
| `npm run build` | Type-check (`tsc -b`) then bundle for production into `dist/` |
| `npm test` | Run the unit test suite once (Vitest) |
| `npm run lint` | Lint with oxlint |
| `npm run preview` | Serve the built `dist/` locally |

Use `npm test` / `npm run build` / `npm run lint` to verify work before reporting it done.
Do not claim something works without running the relevant command.

## Backend

- The backend runs at **http://localhost:8080**.
- **Dev proxy:** `/api` → `http://localhost:8080`, configured in `vite.config.ts`, so you
  avoid CORS during development.
- Call the API through relative `/api/...` paths. Never hard-code an absolute
  `http://localhost:8080` URL in application code — that bypasses the proxy and breaks CORS.

## Auth convention

- Confirmed auth endpoints: `POST /api/auth/register` (201), `POST /api/auth/login` (200), and
  `GET /api/auth/me` (200). There is **no sign-out endpoint** — signing out is client-side only
  and must not call the backend.
- Send `Authorization: Bearer <token>` on authenticated requests.
- Persist the session (`token`, `expiresAt`, `user`) under the single `localStorage` key
  `clientpulse.auth.session`; derive `expiresAt` from `expiresInSeconds` and treat expired
  sessions as absent. A stored token is confirmed with `GET /api/auth/me` on startup.
- Backend errors are RFC 9457 `ProblemDetail` responses; the API layer maps them into `ApiError`
  (`status`, `code`, `message`, `details`).
- Handle `401` by clearing the session and redirecting to login.
- Read auth state through `AuthProvider`/`useAuth` in `src/features/auth/`; make API calls through
  `src/lib/api/client.ts` using relative `/api/...` paths.

## Customer contract

- Confirmed customer endpoints (all authenticated):
  - `GET /api/customers` → `CustomerPage` (`content`, `page`, `size`, `totalElements`, `totalPages`).
    Query parameters: `q` (trimmed search), `status` (`LEAD` | `ACTIVE` | `INACTIVE`), `page`
    (0-based, default `0`), `size` (default `15`, max `100`), and optional `sort` (`name`,
    `email`, `phone`, `status`, `createdAt`, `updatedAt`; default name ascending).
  - `POST /api/customers` (201) → created `Customer`; body is `CustomerInput`.
  - `GET /api/customers/{id}` (200) → `Customer`; unknown ID → 404.
  - `PUT /api/customers/{id}` (200) → updated `Customer`; full replace with `CustomerInput`.
  - `DELETE /api/customers/{id}` (204) → **ADMIN only**; non-admin receives 403.
- `Customer` fields: `id`, `name`, `email`, `phone`, `status`, `notes`, `createdAt`, `updatedAt`;
  `email`, `phone`, and `notes` are nullable. Backend trims strings and maps blank optional fields
  to `null`; `PUT` with `status: null` preserves the existing status.
- Validation mirrors the backend in `src/features/customers/validators.ts`: name required,
  max 120 chars; email optional, valid, max 255; phone optional, max 30 matching
  `^\+?[0-9().\-\s]{7,30}$`; status `LEAD` | `ACTIVE` | `INACTIVE`; notes optional, max 2000.
  Duplicate customer email returns 409.
- Customer API calls live in `src/lib/api/customers.ts`. RFC 9457 `ProblemDetail` `details`
  matching form fields become inline errors; other failures show a form-level alert.
- Protected customer routes: `/customers` (list), `/customers/new` (create), `/customers/:id`
  (detail), `/customers/:id/edit` (edit). Signed-in navigation includes a `Customers` link.
- The list is URL-driven: `q`, `status`, and 1-based `page` live in the query string (invalid or
  blank values are ignored); search/status changes reset the page; the UI requests fixed size 15
  with the API page set to `page - 1`. The detail page shows delete only for `ADMIN` users behind
  an inline confirmation panel.

## UI conventions

- Functional components only — no class components.
- Type all API responses. `any` is forbidden.
- Validate form input.
- Style with Tailwind utility classes. Design tokens (clean enterprise blue palette, Inter
  font stack, radius) are declared in `src/index.css` (`@theme`) and documented in
  `.agents/design-context.md`. Never hard-code hex colors — use token classes such as
  `bg-primary`, `text-neutral-700`, or `border-neutral-200`.
- For dashboard/table/admin screens, follow the `dashboard-design` skill in `.agents/skills/`.

## Boundaries

- Do not modify the backend from this repo.
- Never commit `.env.local`. It holds local overrides and secrets; `.gitignore` covers it.

## OpenSpec workflow

All UI changes go through OpenSpec:

1. Propose a change first (`/openspec-propose <change-name>`) — do not start feature work
   without one.
2. Implement against the change's tasks (`/openspec-apply-change`).
3. Archive it when complete (`/openspec-archive-change`).

Keep each change focused on a single coherent slice of work rather than one giant
"build the whole UI" change.

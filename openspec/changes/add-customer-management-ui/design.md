# Design

## Context

See `proposal.md` for motivation and `specs/customer-management/spec.md` for required behavior.

The UI is a React 19 + TypeScript + Vite 8 app styled with Tailwind CSS v4 tokens. It already
has:

- A central route tree in `src/app/router.tsx` with `AppLayout` and `ProtectedLayout`.
- `AuthProvider`/`useAuth` exposing the signed-in `UserResponse` (`id`, `email`, `role`).
- A typed fetch wrapper in `src/lib/api/client.ts` that prefixes `/api`, attaches the bearer
  token, and throws `ApiError` with `status`, `message`, and optional `details`.
- Vitest + Testing Library helpers in `src/test/`, with explicit cleanup and `stubFetch`.
- Design tokens in `.agents/design-context.md` and `src/index.css`; dashboard/table guidance in
  `.agents/skills/dashboard-design/`.

The backend customer contract was confirmed from source:

| Operation | Endpoint | Result |
| --- | --- | --- |
| List/search | `GET /api/customers?q=&status=&page=&size=&sort=` | `PageResponse<CustomerResponse>` |
| Create | `POST /api/customers` | `201` + `CustomerResponse` |
| Read | `GET /api/customers/{id}` | `CustomerResponse` |
| Update | `PUT /api/customers/{id}` | `CustomerResponse` |
| Delete | `DELETE /api/customers/{id}` | `204`, ADMIN only |

`CustomerResponse` is `{ id, name, email, phone, status, notes, createdAt, updatedAt }` where
`status` is `LEAD | ACTIVE | INACTIVE` and optional text fields may be `null`. List pages are
0-based, default to 15 items, cap at 100, and default to name-ascending order. Backend validation
limits are: name required ≤120; email optional, valid, ≤255; phone optional, ≤30, matching
`^\+?[0-9().\-\s]{7,30}$`; notes optional ≤2000. Duplicate email returns `409`, validation
returns `400` with an `errors` field map, unknown IDs return `404`, and non-admin delete returns
`403`.

## Goals / Non-Goals

**Goals:**

- Deliver a complete, accessible customer area with predictable URL-driven list state.
- Reuse the existing API, auth, routing, and styling layers without adding dependencies.
- Keep forms resilient: client validation, backend error mapping, and no lost input.
- Make the admin-only delete rule visible in the UI while relying on backend authorization.

**Non-Goals:**

- Backend changes or new backend endpoints.
- Sortable table headers, bulk actions, export, dashboard metrics, or real-time updates.
- A shared cache/query layer or a form library; both are deferred until a broader need appears.

## Decisions

### 1. Nested protected routes under the existing router

Add a route group inside `ProtectedLayout`:

```text
/customers                 CustomerListPage
/customers/new             CustomerCreatePage
/customers/:id             CustomerDetailPage
/customers/:id/edit        CustomerEditPage
```

`router.tsx` remains the single route source. `AppLayout` adds a `Customers` link only when
authenticated, and the home overview links to the customer list. `ProtectedLayout` already
handles unauthenticated redirects and `redirectTarget` already restores the requested location
after login, so no new protection mechanism is needed.

**Alternatives:** a single page with dialogs (rejected — less deep-linkable and harder to test);
a new layout/nav shell (rejected — unnecessary duplication).

### 2. URL search params drive the list

`CustomerListPage` reads `q`, `status`, and `page` from `useSearchParams`:

- `q`: trimmed search term; omitted when blank.
- `status`: `LEAD`, `ACTIVE`, or `INACTIVE`; omitted means all.
- `page`: 1-based in the URL; parsed as a positive integer, defaulting to 1. The API request
  sends `page - 1`.
- `size` is fixed at 15 for this change and is not exposed in the URL.

Submitting search or changing the status filter resets `page` to 1. Changing page preserves
`q` and `status`. This makes reloads and shared URLs reproduce the same view. Invalid values are
ignored or normalized rather than sent to the backend.

**Alternatives:** component-local state (rejected — loses state on reload); 0-based URL pages
(rejected — less natural for users); exposing page size (deferred).

### 3. A typed customer API module on the existing client

Add `src/lib/api/customers.ts`:

```ts
export type CustomerStatus = 'LEAD' | 'ACTIVE' | 'INACTIVE'

export interface Customer {
  id: string
  name: string
  email: string | null
  phone: string | null
  status: CustomerStatus
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface CustomerInput {
  name: string
  email: string | null
  phone: string | null
  status: CustomerStatus
  notes: string | null
}

export interface CustomerPage {
  content: Customer[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}
```

Functions: `listCustomers({ q, status, page, size })`, `getCustomer(id)`,
`createCustomer(input)`, `updateCustomer(id, input)`, and `deleteCustomer(id)`. The list function
builds a `URLSearchParams` and omits empty filters; all calls go through `apiRequest` with
relative `/customers...` paths. `deleteCustomer` returns `Promise<void>` (the client handles the
`204` empty body).

No runtime schema validation is added: the project already treats typed JSON as a declared
contract, and no schema library is installed. Keep `any` out of all signatures.

**Alternatives:** adding axios (rejected — existing wrapper is sufficient); adding zod (deferred
to a future validation/forms change).

### 4. Small data-loading hooks with cancellation

Add `useCustomers(query)` and `useCustomer(id)` hooks in `src/features/customers/`:

- Fetch when the relevant inputs change.
- Use an `AbortController` passed through `apiRequest` (`signal` is supported by its `RequestInit`
  extension) plus a mounted/request-id guard so stale responses cannot overwrite newer results.
- Expose `{ data, loading, error, reload }`.
- `useCustomer` maps a `404 ApiError` to a distinct `notFound` state; other failures remain
  general errors.

This keeps pages declarative without introducing a query library. A reload action supports the
error-state retry buttons.

**Alternatives:** fetching inline in each page (rejected — duplicated race/error logic);
TanStack Query (deferred — new dependency for a small surface).

### 5. Shared form component and hand-written validators

`CustomerForm` is used by create and edit:

- Controlled fields: name, email, phone, status select, notes textarea.
- Create starts with `status: 'LEAD'` and blank optional fields. Edit is populated from the loaded
  customer.
- `noValidate`; a shared `validateCustomer(values)` returns per-field messages.
- Empty optional values are normalized to `null` before sending; strings are trimmed.
- On submit, validation errors block the request and focus/announce the first error.
- While pending, the submit button is disabled and shows a progress label.
- On `ApiError`:
  - `details` keys matching form fields become inline field errors;
  - all other failures become a form-level `role="alert"` message;
  - the typed values stay in the form.
- Create success navigates to `/customers/{id}`; edit success navigates back to
  `/customers/{id}`.

Validation mirrors backend limits exactly, including the phone character pattern and email
format. Confirmation fields are not added (the customer form has no password).

**Alternatives:** react-hook-form + zod (deferred — new dependencies and overkill for five
fields); uncontrolled forms (rejected — harder to preserve/map errors).

### 6. Responsive table, status badges, and pagination

The list uses a semantic `<table>` inside a horizontally scrollable container on small screens,
following the dashboard design skill. Columns: customer name (link to detail), email, phone,
status badge, and last updated. Missing optional values render as an em dash.

Status badges pair text with token colors: `ACTIVE` success, `LEAD` warning, `INACTIVE` neutral.
Search is a small form with a labeled input and submit button; the status filter is a labeled
`<select>` including "All statuses". Pagination shows `Page X of Y` and previous/next buttons
disabled at the boundaries, plus the total customer count.

Loading uses a compact row/table skeleton or status text; empty shows a clear "No customers
match this view" state; errors show the `ApiError.message` and a Retry button. All styling uses
Tailwind token classes from the design context — no raw hex.

### 7. Detail screen with not-found and role-aware delete

`CustomerDetailPage` shows a header with the customer name and status, a definition list of
fields, formatted timestamps, and Back/Edit actions. `Intl.DateTimeFormat` renders timestamps in
the browser's local timezone.

- `404` renders a not-found panel with a link back to `/customers`.
- Other load failures render an error panel with retry.
- Delete is rendered only when `useAuth().user?.role === 'ADMIN'`.
- Delete uses an inline confirmation panel (`role="alertdialog"`, labelled heading, Cancel and
  Delete buttons) rather than `window.confirm`, so it is styled and testable. Confirming calls
  `deleteCustomer`, disables the buttons while pending, navigates to `/customers` on success, and
  shows an alert on failure while staying on the detail screen.
- A `403` from a stale role is displayed as an error; the UI does not assume hiding the button is
  security.

**Alternatives:** native `confirm` (rejected — inconsistent styling and awkward in tests); a
modal library (deferred).

### 8. Tests exercise the real route tree

- API module tests use `stubFetch` to assert URLs, methods, bodies, and `204` handling.
- Validator tests cover boundaries, malformed email, phone characters, and optional fields.
- Page tests use `renderRoutes(routes, { initialEntries })` and seed a session in localStorage
  (`clientpulse.auth.session`) so `AuthProvider` bootstraps; stub `/api/auth/me` plus the customer
  requests. Admin tests seed an `ADMIN` user; non-admin tests seed `USER`.
- List tests cover loading, populated rows, search/filter URL changes, pagination, empty, error,
  and reload/deep-link behavior.
- Detail/create/edit tests cover success, backend field errors, duplicate email, 404, and input
  preservation.
- Delete tests cover admin visibility, cancellation without a request, success, and failure.
- Router/layout tests assert the Customers nav entry and protected redirect behavior.

If repeated session seeding becomes noisy, extend the test helper with a session option; do not
change production `AuthProvider` props for tests.

## Risks / Trade-offs

- **No cache:** navigating between list/detail/edit refetches records. Acceptable for a small
  admin UI; a query library can replace the hooks later without changing the API module.
- **URL normalization:** invalid `page`/`status` values must be ignored safely. Mitigation:
  parse and validate before building requests; default to page 1/all statuses.
- **Rapid filter changes:** overlapping requests can race. Mitigation: abort previous requests
  and ignore stale completions in the hooks.
- **Backend/UI validation drift:** limits are duplicated. Mitigation: keep constants in one
  customer validator module and mirror the confirmed backend constraints; backend remains
  authoritative and its `errors` map is displayed.
- **Role changes mid-session:** a user could lose ADMIN rights while the UI still shows delete.
  Mitigation: handle `403` with an error; backend authorization is the real guard.
- **Timestamp/timezone expectations:** timestamps are displayed in local time, which can differ
  from backend UTC. Acceptable for this UI; use a consistent formatter everywhere.
- **Table density on mobile:** horizontal scrolling is a compromise. Mitigation: keep primary
  columns first and allow the container to scroll; revisit card layout if usage demands it.

## Migration Plan

1. Add the typed customer API module and its tests.
2. Add customer validators and tests.
3. Add data-loading hooks and customer pages/components.
4. Wire the routes, header navigation, and home link; update router/layout tests.
5. Run `npm test`, `npm run build`, and `npm run lint`; verify the proxy flow against the
   backend on port 8080.

No data migration is required. Rollback is removing the customer routes/nav entry and the new
feature files; no backend or persisted-data changes are involved.

## Open Questions

None. The list uses the backend default name order and a fixed page size of 15; sorting and page
size controls are deliberately deferred.

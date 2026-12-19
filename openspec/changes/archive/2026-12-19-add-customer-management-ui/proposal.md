# Proposal

## Why

The backend already exposes a complete customer book (search, status filter, pagination, create,
read, update, and ADMIN-only delete), but the UI currently stops at the authenticated shell. Add
a customer management area so signed-in users can actually browse and maintain customers.

## What Changes

- Add a protected `/customers` area reachable from the signed-in header navigation:
  - `/customers` — searchable, status-filterable, paginated customer list.
  - `/customers/new` — create a customer.
  - `/customers/:id` — view a customer's details.
  - `/customers/:id/edit` — edit a customer.
- **List:** server-side `q` search (matches name, email, and phone), exact status filter
  (`LEAD`, `ACTIVE`, `INACTIVE`), and pagination (default size 15, backend max 100). Show
  loading, empty, error, and result-count states; keep search/filter/page state in the URL.
- **View:** show name, email, phone, status, notes, created/updated timestamps, with edit/back
  actions and a not-found state for unknown IDs.
- **Create/edit forms:** validate client-side before submitting, mirroring backend constraints
  (required name ≤120; optional email valid ≤255; optional phone ≤30 allowed characters; status
  select; optional notes ≤2000). Display inline field errors and form-level backend errors, and
  preserve typed input on rejection.
- **Role-aware delete:** only users with the `ADMIN` role see/activate delete; confirm before
  deleting, return to the list on success, and surface `403`/`404`/other failures without
  navigating away. Backend authorization remains the source of truth.
- **API layer:** add typed customer models and wrappers on the existing `apiRequest` client
  using relative `/api/customers...` paths; map RFC 9457 errors through the existing `ApiError`.
- **Navigation:** add a Customers link to the authenticated header and link/update the home
  overview to point at the new area.

Out of scope: backend changes, sortable column headers (list uses the backend default name
order), dashboard metrics, bulk actions, export, and real-time updates.

## Capabilities

### New Capabilities

- `customer-management`: viewing, searching, filtering, paginating, creating, editing, and
  role-aware deleting of customers, including form validation and loading/empty/error states.

### Modified Capabilities

- None — existing `api-client` and `app-shell` requirements already cover typed proxied
  requests and protected routed screens; this change adds a new capability on top of them.

## Impact

- **New code:** `src/features/customers/` (pages, components, validators, UI class constants)
  and `src/lib/api/customers.ts` with colocated Vitest + Testing Library tests; test helpers
  extended only if needed.
- **Modified code:** `src/app/router.tsx`, `src/app/AppLayout.tsx`, `src/app/HomePage.tsx`, and
  their tests.
- **Backend APIs consumed (no changes):** `GET /api/customers`,
  `POST /api/customers`, `GET /api/customers/{id}`, `PUT /api/customers/{id}`,
  `DELETE /api/customers/{id}` (ADMIN only).
- **Dependencies:** none added; reuses React Router, Tailwind tokens, existing API client,
  auth context, and test setup.

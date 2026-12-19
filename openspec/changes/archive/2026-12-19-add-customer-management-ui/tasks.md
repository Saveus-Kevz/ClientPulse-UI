# Tasks

## 1. Customer API module

- [x] 1.1 Add typed customer models (`CustomerStatus`, `Customer`, `CustomerInput`, `CustomerPage`, list query shape) and `listCustomers`, `getCustomer`, `createCustomer`, `updateCustomer`, `deleteCustomer` in `src/lib/api/customers.ts`, built on the existing `apiRequest` with relative `/customers...` paths; add colocated `customers.test.ts` covering query serialization (omitted empty filters, page/size), request methods and JSON bodies, `204` delete handling, and `ApiError` propagation; verify with `npm test -- src/lib/api/customers.test.ts`.

## 2. Customer validation

- [x] 2.1 Add customer form value types, constraints, normalization (trim strings, map blank optional fields to `null`), and `validateCustomer` in `src/features/customers/validators.ts`, mirroring backend limits: name required ≤120, optional valid email ≤255, optional phone ≤30 matching the allowed character pattern, status in `LEAD`/`ACTIVE`/`INACTIVE`, optional notes ≤2000; add `validators.test.ts` covering valid values, blank optional fields, boundaries, malformed email, invalid phone characters, and over-limit values; verify with `npm test -- src/features/customers/validators.test.ts`.

## 3. Customer data hooks

- [x] 3.1 Add `useCustomers(query)` and `useCustomer(id)` hooks in `src/features/customers/` that fetch through the customer API module, expose `loading`/`error`/`data`/`reload` (plus `notFound` for a `404` detail), abort superseded requests, and ignore stale responses; add hook tests covering successful loads, loading state, `404` not-found, error and retry, and stale-response cancellation; verify with the focused hook test file via `npm test -- <hook-test-path>`.

## 4. Customer list

- [x] 4.1 Add list presentation pieces (status badge with token colors and text, responsive customer table, loading/empty/error/retry states, pagination controls, search and status filter form) under `src/features/customers/`, using only Tailwind design tokens from `.agents/design-context.md` and following `.agents/skills/dashboard-design/`; add component tests covering status badges, missing optional values rendered as an em dash, loading, empty, error, and disabled pagination boundaries; verify with the focused component test file via `npm test -- <list-component-test-path>`.

- [x] 4.2 Add `CustomerListPage` in `src/features/customers/` that stores `q`, `status`, and 1-based `page` in the URL via `useSearchParams` (ignoring invalid values), requests fixed size 15 with zero-based API page numbers, resets page to 1 when search or status changes, and preserves filters across paging; add `CustomerListPage.test.tsx` covering initial rows/result count, search submit, status filter, pagination, combined filters, deep-link/reload, empty and error states, and retry; verify with `npm test -- src/features/customers/CustomerListPage.test.tsx`.

## 5. Customer detail and role-aware delete

- [x] 5.1 Add `CustomerDetailPage` in `src/features/customers/` that loads the customer, shows name, email, phone, status, notes, and formatted created/updated timestamps with Back and Edit actions, and renders loading, `404` not-found with a list link, and error-with-retry states; add `CustomerDetailPage.test.tsx` covering field display, missing optional values, not-found, error/retry, and action links; verify with `npm test -- src/features/customers/CustomerDetailPage.test.tsx`.

- [x] 5.2 Add the admin-only delete flow to `CustomerDetailPage`: render the action only when `useAuth().user?.role === 'ADMIN'`; use an accessible inline confirmation panel (`role="alertdialog"`, Cancel and Delete buttons); disable actions while pending; navigate to `/customers` on success and show an alert without navigating on failure; extend `CustomerDetailPage.test.tsx` to cover `USER` sees no delete action, admin cancel sends no request, admin confirm sends `DELETE` and returns to the list, and failed deletion stays on the page with an error; verify with `npm test -- src/features/customers/CustomerDetailPage.test.tsx`.

## 6. Customer create and edit

- [x] 6.1 Add shared `CustomerForm` in `src/features/customers/` with controlled name, email, phone, status, and notes fields; `noValidate`; client validation before submit; disabled/pending submit state; inline field errors; backend `details` mapped to matching fields; form-level `role="alert"` errors; and preserved input on rejection; add `CustomerForm.test.tsx` covering invalid submit blocking the handler, valid normalized payload, field-level backend errors, and form-level errors preserving values; verify with `npm test -- src/features/customers/CustomerForm.test.tsx`.

- [x] 6.2 Add `CustomerCreatePage` in `src/features/customers/` reachable at `/customers/new` that starts with status `LEAD`, submits through `createCustomer`, navigates to `/customers/{id}` on success, and keeps typed input with an alert on rejection; add `CustomerCreatePage.test.tsx` covering initial form, successful create and navigation, and duplicate-email/backend rejection preserving input; verify with `npm test -- src/features/customers/CustomerCreatePage.test.tsx`.

- [x] 6.3 Add `CustomerEditPage` in `src/features/customers/` reachable at `/customers/:id/edit` that loads and prefills the current customer, shows loading/not-found/error states, submits through `updateCustomer`, navigates to `/customers/{id}` on success, and preserves typed input with errors on rejection; add `CustomerEditPage.test.tsx` covering prefill, successful update and navigation, not-found, and rejected save preserving input; verify with `npm test -- src/features/customers/CustomerEditPage.test.tsx`.

## 7. Routing, navigation, and documentation

- [x] 7.1 Register `/customers`, `/customers/new`, `/customers/:id`, and `/customers/:id/edit` under `ProtectedLayout` in `src/app/router.tsx`; add a Customers link for authenticated users in `src/app/AppLayout.tsx`; update `src/app/HomePage.tsx` to link to the customer list instead of the placeholder copy; update/add router, layout, and home tests to verify signed-in nav shows Customers, signed-out nav does not, `/customers` redirects an unauthenticated visitor to login and returns them to the requested customer path after sign-in, and the home link points to `/customers`; verify with `npm test -- src/app/router.test.tsx` plus any updated home/layout test files.

- [x] 7.2 Document the confirmed customer contract and UI conventions in `AGENTS.md`: customer endpoints and query parameters, validation mirrors, ADMIN-only delete, `/customers` route structure, and URL-driven list state; verify by matching the documented endpoints/limits against `src/lib/api/customers.ts` and `src/features/customers/validators.ts` with `Select-String`, and confirm the doc reads cleanly.

## 8. Integration verification

- [x] 8.1 Run the full verification suite: `npm test`, `npm run build`, and `npm run lint`; scan `src/` for TypeScript `any` and absolute `localhost:8080` origins (PowerShell `Select-String`); verify all commands pass and both scans return no matches.

- [x] 8.2 Exercise the customer workflow through the Vite dev proxy and browser against the backend on `http://localhost:8080`: sign in, open Customers from navigation, search/filter/paginate, view details, create a customer, edit it, and validate the non-admin view hides delete; if an ADMIN account is available, verify confirmed deletion returns to the list and removes the customer; record any environment limitation that prevents the admin path check (do not modify backend source).

## Workflow follow-up

- Review the implemented customer management change with the user before archiving.
- Archive the change after review/merge; sync and verify main specs during archive.

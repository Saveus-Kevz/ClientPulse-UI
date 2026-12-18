# Tasks

## 1. Confirm the backend contract and add dependencies

- [ ] 1.1 Confirm the auth endpoints against the running backend (Swagger/OpenAPI or the
      controller): register, login, logout, current-user, plus the response body shape and token
      field name. Record the confirmed paths in `design.md` under Decisions. Verified by: the
      confirmed list is written down and each path matches what the backend exposes.
- [ ] 1.2 Install `react-router-dom` and confirm `npm run build` still succeeds.
- [ ] 1.3 Add `src/test/renderWithProviders.tsx` (memory router + auth provider) and a `fetch`
      stub helper. Verified by: a trivial placeholder test using both passes under `npm test`.

## 2. Typed API client

- [ ] 2.1 Implement `src/lib/api/errors.ts` with the single `ApiError` shape (`status`, `code`,
      `message`, `details`) and a mapping from backend error bodies. Verified by: unit tests for
      a known error body, an unknown body, and a transport failure.
- [ ] 2.2 Implement `src/lib/api/client.ts`: `/api` prefixing, JSON headers, bearer token
      injection via an injected accessor, JSON parsing, `ApiError` conversion, and the
      `onUnauthorized` hook invoked once per `401`. Verified by: unit tests asserting the
      request URL starts with `/api`, the `Authorization` header appears only when a token is
      set, and a `401` calls the hook exactly once.
- [ ] 2.3 Implement `src/lib/api/auth.ts` with typed wrappers and response types for register,
      login, logout, and current user, using only relative `/api/...` paths. Verified by: unit
      tests with stubbed responses returning correctly typed values, and `npm run build`
      type-checks with no `any`.

## 3. Session state

- [ ] 3.1 Implement `AuthProvider` + `useAuth` in `src/features/auth/`, owning
      `{ user, token, status }` with `login`, `register`, `logout`, and `sessionExpired`.
      Persist the token under one namespaced `localStorage` key. Verified by: tests for login
      writing storage, logout clearing it, and `sessionExpired` clearing it.
- [ ] 3.2 Implement startup bootstrap: if a stored token exists, confirm it with the
      current-user call before reporting an active session; a `401` during bootstrap falls
      through to unauthenticated. Verified by: tests for a valid stored token, an invalid stored
      token, and no stored token.
- [ ] 3.3 Wire the client's `onUnauthorized` to `sessionExpired` so any `401` clears the session
      once. Verified by: a test where a `401` from an arbitrary request leaves storage empty and
      the auth status unauthenticated.
- [ ] 3.4 Make sign-out resilient: clear the client session and navigate to login even when the
      backend logout call rejects. Verified by: a test stubbing a failing logout call and
      asserting storage is cleared.

## 4. Application shell

- [ ] 4.1 Implement `src/app/router.tsx` with the central route tree: public routes
      (`/login`, `/register`), protected routes, and a catch-all not-found route, using
      `createBrowserRouter` and a route `errorElement`. Verified by: router tests rendering a
      declared route and an unmatched path.
- [ ] 4.2 Implement `AppLayout` with a persistent header (brand, nav, session actions) and a
      content region rendering `<Outlet />`, styled with a CSS module. Verified by: a test
      asserting the header stays mounted while the routed content changes.
- [ ] 4.3 Implement `ProtectedLayout`: render the outlet when a session is active, otherwise
      redirect to `/login` carrying the requested location. Verified by: tests for authenticated
      and unauthenticated access.
- [ ] 4.4 Implement the not-found screen with a link back to the home route. Verified by: a test
      asserting the screen renders for an unknown path and the link targets `/`.
- [ ] 4.5 Replace `src/App.tsx` with the router provider mount and delete the Vite splash
      content and its unused assets. Verified by: `npm run dev` serves the shell, `npm run build`
      succeeds, and no unused template assets remain imported.

## 5. Login, registration, and validation

- [ ] 5.1 Implement hand-written validators for login and registration (required fields, email
      shape, matching passwords) in `src/features/auth/validators.ts`. Verified by: unit tests
      for each rule, including the matching-passwords case.
- [ ] 5.2 Implement `LoginPage` with inline validation, an authentication error message for
      rejected credentials, and redirect to the originally requested route on success. Verified
      by: tests for invalid input blocking submission, rejected credentials showing an error,
      and success navigating to the requested route.
- [ ] 5.3 Implement `RegisterPage` with inline validation and backend-rejection handling that
      preserves typed input. Verified by: tests for a successful registration ending signed in
      and a rejected registration leaving the form populated with a reason.
- [ ] 5.4 Add the sign-out action to the layout header for signed-in users. Verified by: a test
      asserting the action clears the session and returns to `/login`.

## 6. Integration verification

- [ ] 6.1 Run `npm test`, `npm run build`, and `npm run lint` and confirm all pass with no `any`
      reported.
- [ ] 6.2 With the backend running, exercise the proxy end to end: sign in through the UI, reload
      the page and confirm the session survives, then confirm a request to a protected screen
      returns data through `/api` with no CORS error in the browser console.
- [ ] 6.3 Update `AGENTS.md` if any convention changed during implementation (for example the
      confirmed auth endpoint paths) and confirm the file still describes the code.

## Workflow follow-up

- Archive the change with `/openspec-archive-change` once review is complete.
- Verify `openspec/specs/` now contains `app-shell`, `api-client`, and `user-auth`.

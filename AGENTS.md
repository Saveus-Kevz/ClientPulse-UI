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

- Send `Authorization: Bearer <token>` on authenticated requests.
- Handle `401` by clearing the session and redirecting to login.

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

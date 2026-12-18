# Design Context — ClientPulse UI

**Style direction:** Clean enterprise blue — restrained, high-trust, professional. Light mode
first, generous whitespace, crisp slate neutrals, blue reserved for primary actions and active
states. No gradients, no playful colors, no decorative illustrations.

## Color tokens

| Token | Hex | Use |
| --- | --- | --- |
| `--color-primary` | `#2563EB` | Primary buttons, links, active nav, focus rings |
| `--color-primary-light` | `#EFF6FF` | Primary-tinted surfaces, selected rows, subtle badges |
| `--color-primary-dark` | `#1D4ED8` | Primary hover / pressed states |
| `--color-secondary` | `#0F172A` | Dark brand surfaces, sidebar/header backgrounds |
| `--color-accent` | `#0EA5E9` | Secondary highlights, informational charts |
| `--color-success` | `#16A34A` | Success badges, confirmations |
| `--color-warning` | `#D97706` | Warnings, pending states |
| `--color-error` | `#DC2626` | Errors, destructive actions |
| `--color-neutral-50` | `#F8FAFC` | App background |
| `--color-neutral-100` | `#F1F5F9` | Subtle panel / table header background |
| `--color-neutral-200` | `#E2E8F0` | Borders, dividers |
| `--color-neutral-300` | `#CBD5E1` | Disabled controls, stronger borders |
| `--color-neutral-400` | `#94A3B8` | Placeholder text, muted icons |
| `--color-neutral-500` | `#64748B` | Secondary text, table headers |
| `--color-neutral-600` | `#475569` | Body text on light surfaces |
| `--color-neutral-700` | `#334155` | Strong body text |
| `--color-neutral-800` | `#1E293B` | Headings and emphasized text |
| `--color-neutral-900` | `#0F172A` | Highest-contrast text |

Chart palette (in order): `--color-chart-1` `#2563EB`, `--color-chart-2` `#0EA5E9`,
`--color-chart-3` `#0D9488`, `--color-chart-4` `#64748B`, `--color-chart-5` `#D97706`.

## Typography

- **Headings / body:** Inter with system fallback — `'Inter', ui-sans-serif, system-ui,
  'Segoe UI', Roboto, sans-serif`. (Inter is used if installed locally; no webfont is loaded.)
- **Mono:** `ui-monospace, 'Cascadia Code', Consolas, monospace`.
- Dashboard density: body text 13–14px, page titles 20–24px semibold, KPI values 28–30px bold
  with `tabular-nums`.

## Shape & spacing

- Base radius `--radius: 0.5rem` (8px); cards use `rounded-xl`, inputs/buttons `rounded-lg`.
- 4px spacing base (Tailwind default scale). Page padding 24px desktop / 16px mobile.
- Elevation: prefer `border border-neutral-200` + subtle shadow over heavy shadows.

## Implementation

Tokens are declared once in `src/index.css` under `@theme` (Tailwind CSS v4) and become
utilities: `bg-primary`, `text-primary-dark`, `bg-primary-light`, `text-neutral-600`,
`border-neutral-200`, `bg-chart-1`, `font-heading`, `rounded-lg`, etc.

**Do not hard-code hex values in components.** Add a token here and in `@theme` first.

## Direction rules

- Primary blue is for the single main action per screen; never use it for large backgrounds
  except `--color-secondary` for chrome (sidebar/top bar) if a dark shell is chosen.
- Status colors always pair with text or an icon — never color alone.
- Use neutral surfaces for grouping; keep borders subtle (`neutral-200`).
- Focus states must be visible: `ring-2 ring-primary ring-offset-2`.
- Auth screens: centered card on `bg-neutral-50`, white surface, `border-neutral-200`,
  blue primary submit button, inline neutral-600 helper text, red error text.

## Accessibility baseline

- Body text ≥ `neutral-600` on white/neutral-50 for WCAG AA contrast.
- Interactive targets ≥ 32px tall (40px for primary buttons).
- All inputs have visible labels; errors linked with `aria-describedby`.

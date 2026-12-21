# Frontend: Smart Business Platform

React + Vite frontend for the business intelligence platform. Owned by Member 1.

## Run it

```bash
cd frontend
npm install
cp .env.example .env.local   # then edit values if needed
npm run dev                  # http://localhost:5173
npm test                     # unit tests for permissions and formatting
npm run build                # production build into dist/
```

## Mock mode vs real API

`VITE_USE_MOCKS=true` (default) serves demo data. A banner shows at the top of every page while
mock mode is on. Each service in `src/api/services.js` picks mock or real data, and feature
pages only call services. Mock data lives in `src/mocks/data.js` and nothing else imports it.

Real endpoints are `null` in `src/api/endpoints.js` until Members 2 and 3 agree them in
`docs/api-contract.md`. In real mode, a call to an unagreed endpoint shows a clear error rather
than guessing a path.

## Structure

```
src/
  api/          Axios clients, endpoint map (agreed paths only), service layer
  auth/         Session context, route guards
  components/   layout (shell, sidebar, topbar), ui (panels, tables, states), charts
  config/       Environment variables, read in one place
  features/     One folder per module: auth, onboarding, dashboard, inventory, billing,
                expenses, attendance, ai, reports
  lib/          Formatting (INR, en-IN), data hook, role permissions
  mocks/        Demo data, used only in mock mode
  styles/       Design tokens and global CSS
docs/
  api-contract.md   Agreed endpoints (draft until Members 2 and 3 confirm)
```

## Roles

The sidebar and route guards hide what a role should not see. This is for usability only. The
backend must reject unauthorised requests. The role matrix is in `src/lib/permissions.js`.

## Not done yet

- Dark theme. Tokens are in `src/styles/tokens.css` so it can be added by redefining them.
- Lint configuration (ESLint).
- Real API wiring. Blocked on the contract.
- CSV export. Button is disabled until the backend provides it.

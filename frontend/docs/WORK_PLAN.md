# NEXORA BI — Integration and Release Work Plan

This is the shared checklist for validating the integrated application. Statuses are a snapshot; do not mark a stage complete until the team records reproducible evidence.

| Stage | Work | Status |
|---|---|---|
| 1 | Verify integrated application and API connections | In progress |
| 2 | Fix AI service integration | Pending |
| 3 | Test login, authentication and RBAC | Pending |
| 4 | Verify business data isolation | Pending |
| 5 | Validate dashboard KPIs and calculations | Pending |
| 6 | Test AI forecasting and recommendations | Pending |
| 7 | Full application testing and bug fixing | Pending |
| 8 | Demo preparation and final merge to `main` | Pending |

## Stage evidence record

For every stage record: date, tester, commit SHA, environment, exact command/test case, expected result, actual result, and linked defect or evidence. A healthy container alone is not proof that a feature works.

## Stage 1 — Integrated application and API connections

- [ ] `docker compose config --quiet` succeeds.
- [ ] All four containers are healthy.
- [ ] Frontend is reachable at `http://localhost:5173`.
- [ ] PHP health endpoint responds at `http://localhost:8000/api/health`.
- [ ] AI health endpoint responds at `http://localhost:8001/health`.
- [ ] PHP establishes a PDO connection to MySQL using `DB_*` variables.
- [ ] Every route include resolves on Linux (case-sensitive filesystem).
- [ ] Frontend real-service mode uses the documented API paths.

## Stage 2 — AI service integration

- [ ] Confirm and freeze request/response contracts with the AI developer.
- [ ] Verify forecast request validation and 1–30 day bounds.
- [ ] Verify forecast behavior for empty, sparse, duplicate-date, and realistic history.
- [ ] Wire recommendations to business-scoped inventory/sales data and test response schema.
- [ ] Keep the natural-language assistant disabled until a grounded backend contract exists.

## Stage 3 — Authentication and RBAC

- [ ] Register, login, and logout with real database records.
- [ ] Verify password hashing, token hash storage, expiry, and invalid-token handling.
- [ ] Verify Owner, Manager, and Employee permissions against a written role matrix.
- [ ] Verify unauthenticated requests receive 401 and forbidden roles receive 403.

## Stage 4 — Business data isolation

- [ ] Create two users and at least two separate businesses.
- [ ] Confirm a user cannot read, update, delete, or infer another business records.
- [ ] Test every business-scoped endpoint with valid and foreign IDs.
- [ ] Verify composite foreign keys and controller queries constrain both business and record IDs.

## Stage 5 — Dashboard KPIs and calculations

- [ ] Compare gross sales, returns, net revenue, expenses, COGS, profit, and margin against hand-calculated fixtures.
- [ ] Verify inventory value and reorder counts.
- [ ] Verify date boundaries, empty states, rounding, void invoices, and refunds.

## Stage 6 — Forecasting and recommendations

- [ ] Test forecast with zero, one, sparse, duplicate, and realistic history.
- [ ] Confirm no negative predicted revenue and correct output dates.
- [ ] Test recommendation inputs for empty inventory, low stock, and best sellers.
- [ ] Label the current linear trend as a baseline, not a trained ML model.

## Stage 7 — Full application testing and bug fixing

- [ ] Run `scripts/verify.ps1` (Windows) or `scripts/verify.sh` (macOS/Linux).
- [ ] Run frontend production build and automated tests.
- [ ] Run backend syntax checks and endpoint tests.
- [ ] Run AI unit tests and HTTP contract tests.
- [ ] Test complete journeys: register → create business → inventory → invoice → expense → dashboard → logout.
- [ ] Resolve all release-blocking defects and document known limitations.

## Stage 8 — Demo preparation and final merge

- [ ] Prepare a clean demo database with reproducible seed data and test accounts.
- [ ] Rehearse from a fresh clone using only README instructions.
- [ ] Confirm no `.env`, credentials, tokens, dumps, or personal data are included.
- [ ] Review feature branches and pull requests with all teammates.
- [ ] Merge to `main` only after explicit team approval and successful release checks.

## Known implementation boundaries in this package

- The current invoice UI collects a single total, while the backend invoice API requires product line items; the live create-invoice action is intentionally guarded rather than sending an invalid payload.
- Attendance has a frontend placeholder but no database migration or backend API yet.
- The natural-language assistant has no grounded backend endpoint and remains explicitly unavailable.
- The forecasting service is a transparent linear-trend baseline, not a trained ML model.
- Existing named MySQL volumes are not reinitialized when migration files are mounted; apply migrations to an existing database only after backup and review.

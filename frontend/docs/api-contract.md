# API contract (DRAFT, not agreed)

Status: **no endpoint is agreed yet.** Every path in `src/api/endpoints.js` is `null`, so the app
runs in mock mode (`VITE_USE_MOCKS=true`). Members 2 and 3 confirm each row below, then the
frontend fills in the path. Nothing here is a real route.

## Open questions

### Member 2 (PHP backend)
| Topic | Question |
|---|---|
| Base URL and port | Final value for `VITE_API_BASE_URL`? |
| Auth | JWT bearer or session cookies? Token lifetime and refresh? |
| Envelope | Success shape and error shape (frontend reads `error.message`) |
| Current user | Does login return role, businessId and businessName, or is there a `/me`? |
| Roles | Confirm the matrix in `src/lib/permissions.js` (Owner = all, Manager = all, Employee = inventory, billing, attendance). |
| Business scoping | Business ID in token, path, or header? |
| Dashboard | Shape of KPIs, monthly series, expense categories and stock levels |
| Products, invoices, expenses, attendance | Paths, payloads, pagination, and the expense category list |
| Reports | Periods supported and whether CSV export exists |

### Member 3 (Python AI, FastAPI)
| Topic | Question |
|---|---|
| Base URL and port | Final value for `VITE_AI_BASE_URL`? |
| Predictions | Request, and response with expected value, low and high bounds, and the interval level |
| Recommendations | Response shape (list of text items, or structured with product IDs) |
| Assistant | Request/response. Streaming or plain? Does it return structured data for charts? |

## Process
1. Members 2 and 3 answer the tables above in a PR that edits only this file.
2. Once agreed, set the path in `src/api/endpoints.js` and set `VITE_USE_MOCKS=false`.
3. Test each module against the real endpoint before removing its mock.

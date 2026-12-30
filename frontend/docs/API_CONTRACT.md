# NEXORA BI — API Contract

**Version:** 1.0  
**Status:** Initial integration draft  
**Purpose:** Shared API agreement between frontend, backend and AI developers.

## 1. Architecture

The application uses three services:

| Service | Technology | Local URL |
|---|---|---|
| Frontend | React + Vite | http://localhost:5173 |
| Backend | PHP | http://localhost:8000 |
| AI Service | Python | http://localhost:8001 |
| Database | MySQL 8.4 | localhost:3306 |

The frontend communicates with PHP and Python through HTTP APIs. The PHP backend communicates with MySQL.

## 2. Base URLs

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_AI_BASE_URL=http://localhost:8001
VITE_USE_MOCKS=false
```

## 3. Authentication

Authentication endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/register` | Register user |
| POST | `/api/login` | Authenticate user |
| POST | `/api/logout` | Log out user |
| GET | `/api/profile` | Retrieve authenticated profile |

For protected endpoints, send:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

The frontend stores the authentication token using the existing `sbp_token` local storage key.

**Request and response body formats:** To be confirmed against the backend controller implementations.

## 4. Business Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/businesses` | List user's businesses |
| POST | `/api/businesses` | Create a business |
| GET | `/api/businesses/{businessId}` | Retrieve a business |
| PUT | `/api/businesses/{businessId}` | Update a business |

The frontend must obtain the business ID from the authenticated user's business list. It must not hardcode business IDs.

## 5. Product Management

Base path: `/api/businesses/{businessId}/products`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | Base path | List products |
| POST | Base path | Create product |
| GET | `/{productId}` | Retrieve product |
| PUT | `/{productId}` | Update product |
| DELETE | `/{productId}` | Delete product |

## 6. Supplier Management

Base path: `/api/businesses/{businessId}/suppliers`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | Base path | List suppliers |
| POST | Base path | Create supplier |
| GET | `/{supplierId}` | Retrieve supplier |
| PUT | `/{supplierId}` | Update supplier |
| DELETE | `/{supplierId}` | Delete supplier |

## 7. Stock Management

Base path: `/api/businesses/{businessId}/stock`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | Base path | Retrieve stock |
| POST | `/in` | Record stock entry |
| POST | `/out` | Record stock removal |
| GET | `/movements` | Retrieve stock movements |

## 8. Customer Management

Base path: `/api/businesses/{businessId}/customers`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | Base path | List customers |
| POST | Base path | Create customer |
| GET | `/{customerId}` | Retrieve customer |
| PUT | `/{customerId}` | Update customer |
| DELETE | `/{customerId}` | Delete customer |

## 9. Billing and Invoice Management

Base path: `/api/businesses/{businessId}/invoices`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | Base path | List invoices |
| POST | Base path | Create invoice |
| GET | `/{invoiceId}` | Retrieve invoice |
| POST | `/{invoiceId}/payments` | Record payment |
| POST | `/{invoiceId}/returns` | Record sales return |

## 10. Expense Management

Base path: `/api/businesses/{businessId}/expenses`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | Base path | List expenses |
| POST | Base path | Create expense |
| GET | `/{expenseId}` | Retrieve expense |
| PUT | `/{expenseId}` | Update expense |
| DELETE | `/{expenseId}` | Delete expense |

## 11. Analytics

Base path: `/api/businesses/{businessId}/analytics`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/products` | Product performance |
| GET | `/inventory` | Inventory analytics |
| GET | `/forecast` | Sales forecasting |
| GET | `/anomalies` | Daily sales anomaly analysis (business-scoped proxy to AI service) |

## 12. Reports

Base path: `/api/businesses/{businessId}/reports`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/sales` | Sales report |
| GET | `/financial-summary` | Financial summary |
| GET | `/sales/export` | Export sales report as CSV |

CSV export must be handled as a binary/blob response in the frontend.

## 13. Health Check

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend availability |

Expected response:

```json
{
  "success": true,
  "message": "Backend API is running",
  "status": "healthy"
}
```

## 14. AI Service

AI service base URL:

`http://localhost:8001`

Implemented service endpoints:

| Method | Endpoint | Request | Response |
|---|---|---|---|
| GET | `/health` | None | Service health |
| POST | `/forecast` | `{ "history": [{"date": "YYYY-MM-DD", "revenue": 100}], "periods": 7 }` | `result` containing forecast rows |
| POST | `/recommendations` | `{ "products": [{"name": "Tea", "stock": 2, "reorder_level": 5, "units_sold": 10}] }` | `recommendations` |
| POST | `/anomalies` | `{ "history": [{"date": "YYYY-MM-DD", "revenue": 100}] }` | `anomalies`, baseline, method and count |

The PHP backend exposes business-scoped `GET /api/businesses/{businessId}/analytics/anomalies`. It authenticates the user, verifies business membership, obtains up to 90 days of daily invoice revenue, and proxies the history to the AI service. Only dates with recorded sales are included; closed days and weekends are not assumed to be zero-sales anomalies. At least five distinct sales dates are required. The browser must use the PHP route for anomaly data; it must not submit arbitrary business IDs or business context to the AI service.

Sales anomaly detection requires at least five distinct days. It uses median absolute deviation, with a conservative percentage-deviation fallback when MAD is zero and the median is positive. If the median is zero, the service reports that a positive baseline is unavailable instead of asserting anomalies.

The natural-language assistant remains disabled. The current archive does not contain all modules imported by `nvidia_assistant.py` or a complete provider adapter, so `/assistant/query` must not be advertised as operational until those dependencies are implemented and configured.

## 15. Features Requiring API Agreement

The following frontend features do not currently have confirmed routes in the supplied PHP route dispatcher:

| Feature | Status |
|---|---|
| Employee attendance | Pending |
| Employee check-in | Pending |
| Dashboard combined summary | Pending |
| AI recommendations | Pending |
| AI assistant | Pending |
| AI predictions endpoint | Pending |

These features require agreement with the responsible developer before real-API integration.

## 16. Frontend Integration Rules

1. The frontend must not modify backend API implementations.
2. All API requests must use the central Axios client.
3. Protected requests must include the authentication token.
4. Business-specific requests must use the selected business ID.
5. API response formats must be confirmed before implementing data transformations.
6. Mock mode must remain available for frontend development.
7. API failures must be displayed as understandable frontend error messages.
8. Do not invent routes, request fields or response properties.

## 17. Items Requiring Developer Confirmation

**Backend developer:**
- Confirm request and response JSON formats.
- Confirm login and registration response structures.
- Confirm business ID and authentication token formats.
- Confirm error response structure.
- Confirm database migration and seed-data instructions.
- Confirm whether dashboard summary and attendance APIs are planned.

**AI developer:**
- Confirm available AI endpoints.
- Confirm request and response structures.
- Confirm authentication requirements.

**Frontend developer:**
- Implement frontend integration using confirmed endpoints.
- Handle dynamic business IDs.
- Preserve mock mode.
- Test all integrations without changing backend implementations.

---

**Contract rule:** This document records the existing backend routes supplied by the backend developer. Any additional endpoint or contract change must be agreed upon by the responsible developers before implementation.
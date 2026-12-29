# NEXORA — AI-Powered Business Intelligence & Business Management Platform

NEXORA is a modular business management and Business Intelligence (BI) platform for small and medium-sized businesses. It brings everyday operations and business insights together in one application, combining inventory, billing, expenses, attendance, reporting and AI-assisted analysis.

The project is being developed collaboratively with a React frontend, PHP REST API, MySQL database and a Python AI service.

## Project Overview

Small businesses often rely on separate tools to manage stock, invoices, expenses, employees and performance reports. NEXORA is designed to bring these workflows into one business-scoped platform with role-based access and actionable insights.

## Current Features

### 1. Authentication and Business Setup
- User registration and login.
- Business creation and onboarding.
- Business-scoped data and API operations.
- Role-based access for Owner, Manager and Employee.
- Account password change flow.

### 2. Dashboard
- Business overview and key performance indicators.
- Revenue, expenses, profit and margin summaries.
- Inventory value and low-stock indicators.
- Operational summaries for the selected business.

### 3. Inventory Management
- Product creation and management.
- Stock-in and stock-out operations.
- Stock movement history.
- Low-stock visibility.
- Product import workflow with spreadsheet preview.
- Supplier records and management.

### 4. Billing and Sales
- Customer records.
- Invoice creation and invoice listing.
- Invoice due dates and payment status.
- Payment recording and payment history.
- Support for cash, UPI and card payment methods.
- Outstanding balance and overdue invoice tracking.
- Invoice returns support in the backend API.

### 5. Expense Management
- Record business expenses with category, date, amount and payment details.
- Search and filter expense records.
- Filter by category and date range.
- Paginated expense listing.

### 6. Attendance
- Employee check-in and check-out.
- Attendance records associated with the selected business.
- Employees can manage their own attendance.
- Owners and Managers have attendance visibility without employee self-service actions.

### 7. Employee Accounts and Access
- Employee account creation and role assignment.
- Employee information management.
- Temporary-password and first-login password-change workflow.
- Employee access is restricted by role and business membership.

Employee account administration and password workflows are still being integrated and verified. Do not treat every employee-management workflow as production-ready.

### 8. AI-Powered Business Intelligence
- Sales forecasting.
- Inventory and business recommendations.
- Sales anomaly detection.
- Natural-language business assistant.
- AI answers use business context supplied by the authenticated backend.
- NVIDIA-hosted Nemotron model integration through an OpenAI-compatible chat-completions API.

The AI assistant requires a valid NVIDIA API key. Forecasting, recommendations and anomaly detection are separate from the external language-model provider.

### 9. Reports and Analytics
- Financial summary including revenue, expenses, profit and order totals.
- Expense summaries by category and month.
- Inventory valuation.
- Product performance reporting.
- Date-range filtering for supported reports.
- CSV export workflows for sales, expenses, inventory valuation and product performance.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 |
| Frontend tooling | Vite 5 |
| Routing | React Router |
| HTTP client | Axios |
| Charts | Recharts |
| Backend API | PHP |
| Database | MySQL 8.4 |
| AI service | Python 3.13 |
| AI provider integration | NVIDIA API (OpenAI-compatible chat completions) |
| Data / numerical processing | Pandas, NumPy (where used by AI modules) |
| Containers | Docker and Docker Compose |
| Version control | Git and GitHub |

The current AI service entry point uses Python's standard-library HTTP server. The project also retains Python dependencies for supporting AI modules; the active runtime and dependencies may evolve as integration continues.

## Architecture

The frontend communicates with the PHP backend. The backend authenticates users, enforces business membership and role permissions, reads and writes business data in MySQL, and sends scoped context to the AI service when an assistant response is requested.

```text
                   USER
                     |
                     v
             REACT + VITE FRONTEND
                     |
                     v
                PHP REST API
                /     |      \
               v      v       v
            MYSQL   BUSINESS  PYTHON AI
           DATABASE  LOGIC    SERVICE
                                |
                                v
                         NVIDIA AI API
                         (Assistant only)
```

## Repository Structure

```text
smart-business-platform/
├── frontend/             # React + Vite application
├── backend/              # PHP REST API and business logic
├── ai-service/           # Python forecasting, recommendations,
│                         # anomaly detection and assistant service
├── database/
│   └── migrations/       # MySQL initialization migrations
├── docs/                 # Technical and feature documentation
├── compose.yaml          # Docker Compose development environment
├── compose.dev.yaml      # Additional development Compose configuration
├── .env                  # Local root environment file (not committed)
└── README.md
```

## Running NEXORA with Docker

Docker Compose is the recommended way to run the integrated development environment.

### Prerequisites
- Git
- Docker Desktop (Windows/macOS) or Docker Engine with Docker Compose
- An NVIDIA API key for natural-language assistant responses

### 1. Clone the repository

```bash
git clone https://github.com/Skulloff0106/smart-business-platform.git
cd smart-business-platform
```

### 2. Configure the root environment

Create a file named `.env` beside `compose.yaml`:

```dotenv
MYSQL_ROOT_PASSWORD=change_this_root_password
MYSQL_DATABASE=smart_business
MYSQL_USER=smart_user
MYSQL_PASSWORD=change_this_database_password

VITE_API_BASE_URL=http://localhost:8000/api
VITE_AI_BASE_URL=http://localhost:8001
VITE_USE_MOCKS=false
```

Use your own strong local passwords. Do not commit this file.

### 3. Configure the AI service

Create `ai-service/.env`:

```dotenv
NVIDIA_API_KEY=your_nvidia_api_key
NVIDIA_MODEL=nvidia/nemotron-3.5-lightning-30b-a3b
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
```

Keep the API key private and do not commit `ai-service/.env`. The AI service health endpoint can run without a provider key, but assistant requests will not succeed until the key is configured.

### 4. Start the services

From the repository root:

```bash
docker compose up -d
```

The Compose configuration starts:
- Frontend: http://localhost:5173
- Backend health endpoint: http://localhost:8000/api/health
- AI service health endpoint: http://localhost:8001/health
- MySQL: localhost:3306

The frontend container installs its npm dependencies on startup. MySQL data is persisted in the `mysql_data` Docker volume. Database initialization scripts are mounted from `database/migrations`.

### 5. Check service status and logs

```bash
docker compose ps
docker compose logs -f frontend
docker compose logs -f backend
docker compose logs -f ai-service
docker compose logs -f mysql
```

To stop the environment:

```bash
docker compose down
```

To stop it and also delete the local database volume (destructive):

```bash
docker compose down -v
```

Do not use `down -v` unless you intentionally want to delete the database data.

## Development Workflow

The team uses separate branches for focused development:

```text
main
feature/frontend
feature/backend
feature/ai
```

- Frontend work belongs in `frontend/`.
- Backend and database API work belongs in `backend/` and relevant migration files.
- AI service work belongs in `ai-service/`.
- Shared integration and deployment configuration is coordinated through the main branch.
- Submit changes through Pull Requests and coordinate API contracts before integration.
- Do not commit credentials, local environment files, generated data or temporary backups.

## API Overview

The PHP backend exposes business-scoped REST endpoints under `/api`. The main endpoint groups include:

| Area | Endpoint group |
|---|---|
| Health | `GET /api/health` |
| Authentication | `/api/register`, `/api/login`, `/api/logout` |
| Account | `POST /api/account/password` |
| Businesses | `/api/businesses` |
| Products and stock | `/api/businesses/{id}/products`, `/stock` |
| Suppliers and customers | `/api/businesses/{id}/suppliers`, `/customers` |
| Billing | `/api/businesses/{id}/invoices` |
| Employees and attendance | `/api/businesses/{id}/employees`, `/attendance` |
| Expenses | `/api/businesses/{id}/expenses` |
| Dashboard and analytics | `/api/businesses/{id}/dashboard`, `/analytics` |
| Reports | `/api/businesses/{id}/reports` |
| AI assistant | `POST /api/businesses/{id}/assistant/query` |

The AI service exposes `GET /health` and POST endpoints for `/forecast`, `/recommendations`, `/anomalies` and `/assistant/query`. The PHP backend is responsible for authentication and passing business-scoped context to the assistant.

## Project Status

**Status:** Active development and integration.

The core application areas are under implementation across the frontend, backend and AI branches. Individual workflows may still require integration testing, especially employee account/password flows and external AI-provider availability. Feature availability can differ between the main branch and active development branches until their Pull Requests are merged.

**Project type:** Academic / Research and Development.

---

Developed collaboratively by a team of three.

**Repository:** https://github.com/Skulloff0106/smart-business-platform

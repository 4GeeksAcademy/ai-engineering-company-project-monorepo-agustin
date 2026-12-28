# Brasaland Backend — Architecture Proposal

**Author:** Agustín
**Date:** 2026-12-28
**Status:** Draft for review
**Audience:** CTO Nicolás Park, Brasaland Digital engineering team

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Architectural Pattern — Modular Monolith](#2-architectural-pattern--modular-monolith)
3. [Folder and Module Structure](#3-folder-and-module-structure)
4. [FastAPI Endpoints and Routers](#4-fastapi-endpoints-and-routers)
5. [Influence of FastAPI Conventions](#5-influence-of-fastapi-conventions)
6. [Frontend and Backend as Separate Systems](#6-frontend-and-backend-as-separate-systems)
7. [Data Modeling Strategy — MongoDB](#7-data-modeling-strategy--mongodb)
8. [API Contracts — Frontend/Backend Alignment](#8-api-contracts--frontendbackend-alignment)
9. [Testing Strategy](#9-testing-strategy)
10. [Risks and Points of Attention](#10-risks-and-points-of-attention)
11. [Next Steps](#11-next-steps)

---

## 1. Executive Summary

This document proposes the backend architecture for **Brasaland Digital**, the internal team responsible for building the digital platform that will transform Brasaland from a 14-location chain run on spreadsheets, WhatsApp, and physical stamp cards into a modern, data-driven company.

The proposal is built around three key decisions:

| Decision | Choice | Why |
|---|---|---|
| **Architectural pattern** | Modular Monolith | Best fit for a small team building 6 connected business domains under a single deployable |
| **Backend framework** | Python + FastAPI | Async by default, native data validation with Pydantic, automatic OpenAPI docs, and seamless AI/ML integration for forecasting and personalisation |
| **Database** | MongoDB (with Beanie ODM) | Schema flexibility for evolving restaurant data, native aggregation pipeline for cross-location reporting, and Pydantic-level validation through Beanie |

The proposal covers the module structure organised by business domain, the RESTful endpoint organisation, how standard FastAPI conventions influence the design, how frontend and backend coexist as separate systems in our monorepo, and the risks the team must watch for.

---

## 2. Architectural Pattern — Modular Monolith

### 2.1 What is a Modular Monolith?

A **Modular Monolith** is a single deployable application whose code is organised into loosely coupled modules, each responsible for a specific business domain. Modules communicate through explicit interfaces (not direct imports), and each module owns its models, schemas, routes, and business logic — as if it were a microservice, but running inside the same process.

### 2.2 Why not the alternatives?

To understand why the Modular Monolith is the right fit for Brasaland, let's examine the alternatives:

| Pattern | Description | Why it doesn't fit Brasaland |
|---|---|---|
| **MVC (Model-View-Controller)** | Separates data (Model), UI logic (View), and input handling (Controller) | MVC was designed for applications that serve a UI directly. Our backend exposes a REST API — there is no "View" in the backend. The View lives in the React frontend. MVC would force us to force-fit API concerns into a pattern that wasn't built for them. |
| **Layered Architecture** (Controller → Service → Repository) | Organises code by technical role (presentation, business logic, data access) | This is the foundation of our proposal — but alone, it doesn't prevent domain mixing. Without module boundaries, a "Service" layer can easily mix Operations logic with Customer logic, creating hidden coupling. We need domain separation on top of layering. |
| **Microservices** | Each domain runs as an independent service with its own database, deploy pipeline, and team | Brasaland has **one small team** and **6 tightly connected domains**. Sales feed inventory, customers feed marketing, employees feed training. Microservices would introduce network latency, eventual consistency, distributed tracing, and coordination overhead — complexity that doesn't pay off at our current scale. |
| **Serverless** (AWS Lambda, etc.) | Individual functions deployed on-demand, billed per execution | Good for event-driven or variable-load workloads. Brasaland needs a central API with complex queries across locations, currencies, and time ranges. Serverless cold starts, execution time limits (15 min on Lambda), and statelessness would fight us on every dashboard and report. |

### 2.3 Why Modular Monolith fits Brasaland specifically

Brasaland is not a generic system. Here is why this pattern matches the company's reality:

**1. Six domains, one team, one deployable.**  
Brasaland has 6 business areas (Operations, Procurement, Customers, People, Training, Executive) but a single small engineering team led by Nicolás. A Modular Monolith means one repository, one CI/CD pipeline, one deployment. The team can understand the entire system without context-switching between services.

**2. Domains are connected by nature.**  
Sales data from Operations feeds inventory forecasting. Customer purchase history from the loyalty programme feeds personalisation. Employee data from People feeds training assignments. In a monolith, these cross-domain queries use the same database with ACID transactions — no eventual consistency, no sagas, no distributed coordination.

**3. FastAPI + asyncio handles 14 locations concurrently.**  
One of the CTO's concerns is real-time telemetry from 14 locations. FastAPI's async support means a single process can handle concurrent POS data ingestion, dashboard queries, and API requests without needing multiple services for throughput.

**4. Growth path is clear.**  
If a domain (e.g., Customers with the loyalty app) grows to need its own service, it can be extracted without rewriting. The module already has its own models, routes, and service layer — it just needs a new `main.py` and a network boundary.

### 2.4 Pattern summary

```
┌─────────────────────────────────────────────┐
│              Modular Monolith               │
│                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐   │
│  │Operations│ │Procurem. │ │Customers │   │
│  │  module  │ │  module  │ │  module  │   │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘   │
│       │            │            │          │
│  ┌────▼────────────▼────────────▼─────┐   │
│  │         Shared / Core              │   │
│  │  (config, security, currency, DB)  │   │
│  └────────────────────────────────────┘   │
│       │            │            │          │
│  ┌────▼────────────▼────────────▼─────┐   │
│  │        Integrations (POS, etc.)    │   │
│  └────────────────────────────────────┘   │
└─────────────────────────────────────────────┘
```

**Modules communicate through interfaces, not direct imports.** Each module exposes a public API (its routes) and optionally a Python interface that other modules can depend on without coupling to internal implementations.

---

## 3. Folder and Module Structure

### 3.1 Criteria for separation

The project is organised by **business domain (Bounded Context)** — each department in Brasaland's organisational chart becomes a module. This is not accidental: when Felipe (Operations) requests a change, the team knows exactly where to look. When Camila (Marketing) needs a new customer endpoint, she knows which module owns it.

The six identified domains are:

| Domain | Department | Key stakeholders |
|---|---|---|
| `operations` | Restaurant Operations | Felipe Guerrero |
| `procurement` | Procurement & Suppliers | Lucía Fernández |
| `customers` | Marketing & Digital Experience | Camila Ospina |
| `people` | People & Culture | Ashley Turner |
| `training` | Training & Quality Standards | Jake Morrison |
| `executive` | Executive Leadership | Mariana Restrepo |

Additional cross-cutting concerns live in `core/` (infrastructure) and `shared/` (domain-agnostic utilities). External system integrations live in `integrations/`.

### 3.2 Proposed folder structure

```
services/
  brasaland-api/
    app/
      main.py                       # FastAPI app instance, lifespan, middleware, router registration
      __init__.py

      core/                         # 🧠 Cross-cutting infrastructure
        config.py                   # Application settings via pydantic-settings
        security.py                 # JWT creation/verification, password hashing, RBAC dependencies
        database.py                 # MongoDB connection via Motor (async driver) and Beanie ODM
        currency.py                 # Currency conversion with historical exchange rates
        exceptions.py               # Global exception handlers and error responses
        pagination.py               # Reusable pagination dependency

      modules/                      # 📦 Business domains (one per department)
        operations/                 # 🍖 Restaurant Operations
          __init__.py
          models.py                 # Beanie documents: Location, Sale, StockAlert, InventoryItem
          schemas.py                # Pydantic models: request/response schemas
          routes.py                 # FastAPI APIRouter: /api/v1/operations/...
          service.py                # Business logic: sales ingestion, alert evaluation, inventory queries
          dependencies.py           # Module-specific dependencies (location ownership check, etc.)

        procurement/                # 🛒 Procurement & Suppliers
          __init__.py
          models.py                 # Supplier, PriceRecord, PurchaseOrder
          schemas.py
          routes.py                 # /api/v1/procurement/...
          service.py
          dependencies.py

        customers/                  # 📱 Customers, CRM, Loyalty
          __init__.py
          models.py                 # Member, Visit, PointsTransaction, Redemption, Recommendation
          schemas.py
          routes.py                 # /api/v1/customers/...
          service.py
          dependencies.py

        people/                     # 🧑‍🤝‍🧑 People & Culture
          __init__.py
          models.py                 # Employee, Absence, OnboardingTask, LocationSchedule
          schemas.py
          routes.py                 # /api/v1/people/...
          service.py
          dependencies.py

        training/                   # 🎓 Training & Quality
          __init__.py
          models.py                 # Recipe, TrainingMaterial, RecipeUpdate, OnboardingPath
          schemas.py
          routes.py                 # /api/v1/training/...
          service.py
          dependencies.py

        executive/                  # 📊 Executive Dashboard
          __init__.py
          models.py                 # Report, DashboardWidget, QueryLog
          schemas.py
          routes.py                 # /api/v1/executive/...
          service.py
          dependencies.py

      integrations/                 # 🔌 External system adapters
        pos/                        # Point-of-Sale system integration
          __init__.py
          base.py                   # Abstract POSAdapter class (interface contract)
          colombia_adapter.py       # Implementation for Colombian POS system
          florida_adapter.py        # Implementation for Florida POS system
        email/
          __init__.py
          provider.py               # Email sending abstraction (SendGrid, SES, etc.)

      shared/                       # 📋 Code shared across modules
        __init__.py
        models.py                   # BaseEntity with id, created_at, updated_at
        enums.py                    # Country, Currency, LocationStatus, MemberTier, etc.
        utils.py                    # Date helpers, currency formatting, string utilities
```

### 3.3 Rules for module interaction

1. **No direct imports between modules.** A module must never `from app.modules.customers.models import Member`. If Operations needs customer data, it must go through an interface defined in `shared/` or through the Customers module's public service layer.

2. **Shared code lives in `shared/` or `core/`.**  
   - `core/`: infrastructure concerns (config, database, security).  
   - `shared/`: domain-agnostic utilities and base models.

3. **Integrations are isolated behind abstractions.** The `operations` module never knows whether the Colombian POS is Toast, Clover, or a CSV file. It only depends on the `POSAdapter` abstract class.

4. **Each module owns its data.** If two modules need the same data, one module is the source of truth and the other requests it through an explicit API or interface — not by sharing the database collection.

### 3.4 Adding new modules in the future

The structure is designed for extension. If a new domain emerges (e.g., `inventory`, `finance`, `notifications`), the process is:

1. Create `modules/new-domain/` with `models.py`, `schemas.py`, `routes.py`, `service.py`, `dependencies.py`.
2. Define its routes under `/api/v1/new-domain/`.
3. Register the router in `main.py`.
4. No new service, no new deployment, no new CI/CD pipeline needed.

---

## 4. FastAPI Endpoints and Routers

### 4.1 Organisation criteria

- **One `APIRouter` per module**, registered with a versioned prefix.
- **RESTful naming**: plural nouns for resources (`/locations`, `/members`), HTTP methods for actions (GET, POST, PUT, DELETE).
- **Explicit versioning** from day one: `/api/v1/...` to allow future breaking changes without disrupting existing clients.
- **Authentication is a cross-cutting concern**, not a module. The `/auth` routes live under `core/security.py` and are registered separately.

### 4.2 Proposed route map

#### Authentication (`/api/v1/auth/`)

| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/login` | Authenticate with email/password → returns JWT |
| POST | `/api/v1/auth/refresh` | Refresh an expiring JWT |
| GET | `/api/v1/auth/me` | Return the authenticated user's profile |

#### Operations (`/api/v1/operations/`)

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/operations/locations` | List all 14 locations (Colombia + Florida) |
| GET | `/api/v1/operations/locations/{id}` | Get location details with current status |
| GET | `/api/v1/operations/locations/{id}/sales` | Sales for a location (query params: date range, currency) |
| POST | `/api/v1/operations/locations/{id}/sales` | Ingest a sale from POS adapter |
| GET | `/api/v1/operations/locations/{id}/inventory` | Current stock levels at a location |
| GET | `/api/v1/operations/locations/{id}/alerts` | Active alerts for a location |
| POST | `/api/v1/operations/alerts/check` | Trigger alert evaluation across all locations |

#### Procurement (`/api/v1/procurement/`)

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/procurement/suppliers` | List suppliers (filterable by country) |
| POST | `/api/v1/procurement/suppliers` | Create a supplier record |
| GET | `/api/v1/procurement/suppliers/{id}/prices` | Price history for a supplier |
| POST | `/api/v1/procurement/suppliers/{id}/prices` | Record a new price entry |
| GET | `/api/v1/procurement/purchases` | List purchase orders |
| POST | `/api/v1/procurement/purchases` | Create a purchase order |

#### Customers (`/api/v1/customers/`)

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/customers/members` | List loyalty members |
| POST | `/api/v1/customers/members` | Register a new Brasa Points member |
| GET | `/api/v1/customers/members/{id}` | Get member profile and tier |
| GET | `/api/v1/customers/members/{id}/points` | Points balance and transaction history |
| POST | `/api/v1/customers/members/{id}/points/redeem` | Redeem points for a reward |
| GET | `/api/v1/customers/members/{id}/visits` | Visit history |
| GET | `/api/v1/customers/members/{id}/recommendations` | Personalised menu recommendations |
| GET | `/api/v1/customers/visits` | All visits (for CRM analytics) |

#### People (`/api/v1/people/`)

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/people/employees` | List employees (filterable by location, country) |
| POST | `/api/v1/people/employees` | Create employee record |
| GET | `/api/v1/people/employees/{id}` | Employee details and contract info |
| GET | `/api/v1/people/employees/{id}/absences` | Absence history |
| POST | `/api/v1/people/employees/{id}/absences` | Request a leave or absence |
| GET | `/api/v1/people/locations/{id}/schedule` | Weekly schedule for a location |
| GET | `/api/v1/people/dashboard/kpi` | HR KPIs (turnover, absenteeism, vacancy fill rate) |

#### Training (`/api/v1/training/`)

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/training/recipes` | Recipe catalogue (searchable, filterable) |
| GET | `/api/v1/training/recipes/{id}` | Full recipe detail with steps |
| POST | `/api/v1/training/recipes` | Create a new recipe |
| PUT | `/api/v1/training/recipes/{id}` | Update a recipe (triggers update notification) |
| GET | `/api/v1/training/materials` | Training materials list |
| POST | `/api/v1/training/materials/{id}/publish` | Push material update to all locations |
| GET | `/api/v1/training/onboarding` | Onboarding paths |

#### Executive (`/api/v1/executive/`)

| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/executive/dashboard/sales` | Consolidated sales (COP + USD with conversion) |
| GET | `/api/v1/executive/dashboard/locations` | Per-location performance comparison |
| GET | `/api/v1/executive/dashboard/trends` | Sales trends over configurable periods |
| POST | `/api/v1/executive/reports/generate` | Generate and send weekly report |
| GET | `/api/v1/executive/assistant/query` | Natural-language query against business data |

### 4.3 How routers are registered

In `main.py`, each module's router is included with its prefix and tags:

```python
# Conceptual example — not production code
app.include_router(operations.router, prefix="/api/v1/operations", tags=["Operations"])
app.include_router(procurement.router, prefix="/api/v1/procurement", tags=["Procurement"])
app.include_router(customers.router, prefix="/api/v1/customers", tags=["Customers"])
app.include_router(people.router, prefix="/api/v1/people", tags=["People"])
app.include_router(training.router, prefix="/api/v1/training", tags=["Training"])
app.include_router(executive.router, prefix="/api/v1/executive", tags=["Executive"])
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
```

This organisation keeps each domain's routes self-contained, testable in isolation, and clearly documented in the auto-generated OpenAPI/Swagger docs.

---

## 5. Influence of FastAPI Conventions

### 5.1 How FastAPI projects are typically structured

The FastAPI community and official documentation have established several conventions for organising projects. We studied repositories such as [tiangolo/full-stack-fastapi-template](https://github.com/tiangolo/full-stack-fastapi-template), [fastapi-realworld-example-app](https://github.com/nsidnev/fastapi-realworld-example-app), and the official FastAPI documentation to identify these common patterns:

| Convention | How we apply it in Brasaland |
|---|---|
| **`app/main.py`** as application entry point | ✅ Our `main.py` creates the `FastAPI()` instance, configures lifespan (startup/shutdown), registers middleware, and includes routers |
| **`app/core/config.py`** with `pydantic-settings` | ✅ Environment variables are validated and typed through a `Settings` class (database URI, JWT secret, API keys, CORS origins) |
| **Routers separated by domain** (not by HTTP method) | ✅ Each domain has its own `routes.py` with an `APIRouter`, registered under a versioned prefix |
| **Models and schemas separated** | ✅ Database models (Beanie documents) live in `models.py`; Pydantic request/response schemas live in `schemas.py` — within each module |
| **Service layer for business logic** | ✅ Fat models are avoided; business logic goes in `service.py`, keeping routes thin |
| **Dependencies in dedicated files** | ✅ FastAPI's `Depends()` is used for auth, pagination, and database sessions, defined in `dependencies.py` (per module) and `core/security.py` (global) |
| **Global exception handlers** | ✅ Custom `HTTPException` subclasses and handler registrations live in `core/exceptions.py` |

### 5.2 Where we adapt the conventions

The standard FastAPI template often uses flat `models/` and `schemas/` directories at the app level. For Brasaland, we push models and schemas **inside each module** for three reasons:

1. **Scale**: 6 domains × 4–8 models each = 24–48 models. A flat folder becomes unmanageable.
2. **Ownership**: A developer working on Operations should not need to navigate Training models.
3. **Extractability**: When a module becomes a microservice, everything it needs is already in one folder.

This is a deliberate adaptation of the standard convention to match Brasaland's multi-domain reality.

### 5.3 Key FastAPI features we will rely on

- **Async support**: All route handlers, service methods, and database operations use `async/await`. This allows the single process to handle concurrent requests from 14 locations efficiently.
- **Pydantic v2 schemas**: Request validation and response serialisation are handled by Pydantic models, which also serve as the contract between frontend and backend via auto-generated OpenAPI spec.
- **Dependency Injection**: FastAPI's `Depends()` is used for authentication, database sessions, pagination, and permission checks — making the code testable and modular.
- **OpenAPI/Swagger**: Every endpoint is automatically documented. The frontend team can generate a TypeScript client from the OpenAPI spec using tools like `openapi-typescript`.

---

## 6. Frontend and Backend as Separate Systems

### 6.1 Repository organisation

We are building on an existing **monorepo** with the following separation:

```
/
├── uis/                    # Frontend projects
│   ├── website/            # Public corporate site (Next.js)
│   └── backoffice/         # Internal dashboard (Next.js)
├── services/               # Backend projects
│   └── brasaland-api/      # FastAPI backend (this proposal)
├── packages/
│   └── shared/             # Shared TypeScript types (frontend contracts)
├── docs/                   # Documentation
└── ...
```

The frontend and backend are **separate systems within the same repository**. They:
- Have their own `package.json` / `pyproject.toml` dependencies.
- Run as separate processes during development.
- Are deployed independently.
- Communicate exclusively via HTTP/REST over the network.

### 6.2 API communication

- The frontend sends HTTP requests to the backend's public URL (`https://api.brasaland.com`).
- Requests include the JWT in the `Authorization: Bearer <token>` header.
- Responses follow a consistent JSON envelope with the Pydantic schemas as the contract.
- The OpenAPI spec generated by FastAPI serves as the **source of truth** for the API contract. The frontend team can generate typed API clients from it.

### 6.3 Environment variables

**Backend** (`.env` — never committed):

```
DATABASE_URL=mongodb://...
JWT_SECRET=...
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ORIGINS=https://brasaland.com,https://admin.brasaland.com
POS_COLOMBIA_API_KEY=...
POS_FLORIDA_API_KEY=...
CURRENCY_API_KEY=...
ENVIRONMENT=development
LOG_LEVEL=debug
```

**Frontend** (`.env.local` — never committed):

```
NEXT_PUBLIC_API_URL=https://api.brasaland.com
NEXT_PUBLIC_ENVIRONMENT=development
```

The rule: **the backend never exposes its secrets to the frontend.** The frontend only needs to know the API URL. Database credentials, API keys, and JWT secrets stay server-side.

### 6.4 CORS (Cross-Origin Resource Sharing)

Since the frontend and backend run on different origins:
- **Development**: frontend on `http://localhost:3000`, backend on `http://localhost:8000`.
- **Production**: frontend on `https://brasaland.com`, backend on `https://api.brasaland.com`.

FastAPI's `CORSMiddleware` is configured to allow only the specific origins needed:

```python
# Conceptual — not production code
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,  # From environment variable
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
```

**Never use `allow_origins=["*"]` in production.** This would allow any website to make authenticated requests to the API, creating a security vulnerability.

### 6.5 Important architectural boundary

**The frontend never talks directly to MongoDB.** Every data operation goes through the FastAPI backend. This is critical because:

- Business logic (pricing, validation, authorisation) lives in the backend.
- Direct database access from the frontend would bypass authentication and validation.
- The API is the single entry point, making it auditable and securable.

If a Next.js route handler or server action needs data, it calls the FastAPI backend — not the database directly.

---

## 7. Data Modeling Strategy — MongoDB

### 7.1 General principles

MongoDB is a document database, not a relational one. The way we model data in MongoDB directly determines query performance and code complexity. For Brasaland, we follow two guiding principles:

1. **Design documents around query patterns, not storage normalisation.** For each business query, model the document so it can be answered in one read operation.
2. **Embed when data is read together; reference when data changes independently.**

### 7.2 Embed vs. Reference decision guide

| Scenario | Strategy | Example |
|---|---|---|
| Data is always accessed together | **Embed** | Order lines inside a Sale |
| Data rarely changes | **Embed** | Menu item name and price inside a Sale line |
| Data changes independently | **Reference** | Employee → Location (locations change infrequently) |
| Data is large and frequently accessed separately | **Reference** | Training materials referenced by a recipe |
| One-to-many with bounded growth | **Embed** | Points transactions inside a Member (max ~thousands) |
| One-to-many with unbounded growth | **Reference** | Sales per Location (millions over time) |

### 7.3 Worked example: The `Sale` document

The most frequently queried document in Brasaland is a sale. It is used by Operations (per-location dashboards), Executive (consolidated reports), and Customers (visit history). Here is how we model it:

```json
{
  "_id": "sale_abc123",
  "location_id": "loc_mde01",
  "location_name": "Medellín Downtown",
  "sale_date": "2026-12-28T19:30:00Z",
  "currency": "COP",
  "total": 85000,
  "subtotal": 75000,
  "tax": 10000,
  "payment_method": "credit_card",
  "items": [
    {
      "menu_item_name": "Brasa Burger",
      "menu_item_id": "item_045",
      "category": "Main",
      "quantity": 2,
      "unit_price": 25000,
      "line_total": 50000
    },
    {
      "menu_item_name": "Limonada Natural",
      "menu_item_id": "item_102",
      "category": "Drink",
      "quantity": 1,
      "unit_price": 12000,
      "line_total": 12000
    }
  ],
  "conversion": {
    "rate": 4100,
    "rate_date": "2026-12-28",
    "total_usd": 20.73
  },
  "member_id": "mem_007",
  "created_at": "2026-12-28T19:30:05Z"
}
```

**Why this design works:**

- **`items` are embedded** because they are always read with the sale. A dashboard query for "top-selling items" uses a single aggregation pipeline on the `items` array — no joins needed.
- **`conversion` is embedded** because the exchange rate is captured at sale time and never changes. Converting at query time would give different results as rates fluctuate; capturing it at write time preserves audit accuracy.
- **`location_id` and `member_id` are references** (not embedded fully) because locations and members change independently and are large documents that would duplicate data if embedded in every sale.
- **`location_name` is denormalised** (stored alongside the ID) to avoid a lookup when displaying sale lists. If the location name changes, we update it in bulk on the Sales collection — a deliberate trade-off for read performance.

### 7.4 Currency handling

Brasaland operates in two currencies (COP and USD). The rule is:

- **Always store the original currency and amount.** Never overwrite the original value.
- Store the **conversion rate and timestamp** alongside the original amount.
- Convert at query time only for consolidated dashboards, using the rate closest to each sale's timestamp.
- The `currency.py` module in `core/` handles all conversion logic, using an external exchange rate API (or a manually updated rate table for Colombia where official rates are published daily by the Banco de la República).

### 7.5 Indexing strategy

Every route must have a covering index. Key indexes we anticipate:

| Collection | Index | Supports query |
|---|---|---|
| `sales` | `{ location_id: 1, sale_date: -1 }` | Per-location sales dashboard |
| `sales` | `{ sale_date: -1, currency: 1 }` | Executive consolidated sales |
| `sales` | `{ member_id: 1, sale_date: -1 }` | Customer visit history |
| `members` | `{ email: 1 }` (unique) | Login and duplicate check |
| `employees` | `{ location_id: 1 }` | HR per-location queries |

---

## 8. API Contracts — Frontend/Backend Alignment

### 8.1 The problem

The backend uses Python (Pydantic schemas) and the frontend uses TypeScript. If a backend schema changes (e.g., a field is renamed or added), the frontend doesn't know until a runtime error occurs or a developer manually updates the types. This creates a fragile, error-prone workflow.

### 8.2 The solution: OpenAPI-driven contract alignment

FastAPI automatically generates an `openapi.json` file describing every endpoint, schema, and response type. We use this as the **single source of truth** for the API contract:

```
                    ┌──────────────────┐
                    │  FastAPI Backend  │
                    │  (Pydantic truth) │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │  openapi.json     │  ← Auto-generated on every build
                    └────────┬─────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
              ▼                             ▼
    ┌──────────────────┐        ┌──────────────────┐
    │  Swagger UI       │        │  openapi-typescript │
    │  (manual review)  │        │  → types.ts       │
    └──────────────────┘        └──────────────────┘
                                          │
                                          ▼
                                ┌──────────────────┐
                                │  React Frontend   │
                                │  (TypeScript)     │
                                └──────────────────┘
```

**Workflow:**

1. Developer updates a Pydantic schema in the backend.
2. FastAPI regenerates `openapi.json` on the next server start or build.
3. The frontend runs a script (in CI or locally) that fetches `openapi.json` and generates TypeScript types using [`openapi-typescript`](https://github.com/drwpow/openapi-typescript).
4. If a type changes, the frontend compilation fails — catching the mismatch **at build time** instead of at runtime.

**This is not implemented yet.** It is the strategy we will adopt when we set up the development workflow. The tooling decisions (which OpenAPI-to-TypeScript generator, when to run the generation step) will be made during the project foundation phase.

### 8.3 Standard error response format

To keep frontend error handling consistent across all modules, the API will use a uniform error envelope. The exact format will be defined during implementation, but the principle is:

```json
// Success response (200/201)
{
  "data": { ... },
  "meta": {
    "page": 1,
    "per_page": 20,
    "total": 142
  }
}

// Error response (4xx/5xx)
{
  "error": {
    "code": "LOCATION_NOT_FOUND",
    "message": "Location with id 'xyz' not found",
    "details": {
      "location_id": "xyz"
    }
  }
}
```

This ensures the frontend always knows where to find the payload (`response.data`) and how to handle errors (`response.error.code`), regardless of which module generated the response.

---

## 9. Testing Strategy

A modular architecture is only as good as its test coverage. Without tests, module boundaries erode because nothing enforces them. This section outlines the testing approach we will follow.

### 9.1 Test pyramid for Brasaland

```
        ╱╲
       ╱ E2E ╲         ← Few: critical user journeys
      ╱────────╲
     ╱ Integration ╲   ← Some: cross-module scenarios
    ╱────────────────╲
   ╱   Unit / Module  ╲  ← Many: per-module, isolated tests
  ╱────────────────────╲
```

**Unit tests (per module):**
- Test each route's behaviour in isolation using `httpx.AsyncClient` with FastAPI's `TestClient`.
- Mock the database layer (or use an in-memory MongoDB) so tests don't depend on a real database.
- Test service-layer logic (e.g., alert evaluation, points calculation) separately from HTTP.
- Target: **80%+ coverage** on `service.py` and `routes.py` within each module.

**Integration tests (cross-module):**
- Test scenarios that span multiple domains (e.g., "a sale triggers a stock alert in Procurement").
- Use a real test MongoDB instance (via Docker or mongomock) to verify that aggregation pipelines work correctly.
- Test the POS adapter contract: verify that both `colombia_adapter` and `florida_adapter` satisfy the `POSAdapter` interface and return correctly shaped data.

**End-to-end tests (critical paths):**
- Test full user journeys: "POS sends sale → API ingests it → dashboard reflects updated totals."
- Run against a staging environment with real (or anonymised) data.
- These are few and slow — reserved for the most critical flows.

### 9.2 Testing tools (planned)

| Layer | Tool | Purpose |
|---|---|---|
| Test runner | `pytest` | Standard Python test framework |
| HTTP client | `httpx` + `AsyncClient` | Test FastAPI endpoints asynchronously |
| Test database | `mongomok` or testcontainers + MongoDB | Isolated database per test run |
| Fixtures | `pytest.fixture` | Shared test data (sample locations, members, sales) |
| Code coverage | `pytest-cov` | Measure coverage per module |
| Architecture tests | `import-linter` or custom `pytest` plugin | Enforce "no cross-module imports" rule |

### 9.3 Fixture strategy

Each module will have its own test fixtures in a `tests/fixtures/` directory:

```
modules/
  operations/
    tests/
      fixtures/
        locations.py     # create_sample_location(), create_sample_sale()
      test_routes.py
      test_service.py
      test_models.py
```

Fixtures use factory functions (not raw dictionaries) so they stay maintainable as schemas evolve.

### 9.4 What we are not doing yet

This testing strategy is the **target state**. During the initial project setup, we will start with:
- A basic `pytest` configuration.
- Unit tests for the first module (Operations).
- One integration test for the POS adapter contract.

The full pyramid will be built incrementally as each module is added.

---

## 10. Risks and Points of Attention

### Risk 1: Erosion of module boundaries

**What could go wrong:**  
Under delivery pressure, a developer needs customer data from the Operations module. The quick solution is to write `from app.modules.customers.models import Member` inside the Operations service. This creates a hidden dependency between modules. Over time, modules become tightly coupled: changing the Customers model breaks Operations, testing requires loading both modules, and the "modular" part of the monolith disappears. The codebase becomes a "big ball of mud" that is harder to maintain than a simple monolith would have been.

**Mitigations:**
- Establish a **hard rule: no module imports from another module directly.** Code reviews must catch violations.
- Use **static analysis tools** like `import-linter` (Python) or `pylint` with custom rules to detect and block cross-module imports in CI.
- Define **explicit public interfaces** in each module's `__init__.py`. Only what is exported there is accessible to the rest of the application.
- If cross-module communication is needed, do it through a **service layer or an interface in `shared/`** — never through direct model imports.

### Risk 2: Treating MongoDB as a relational database

**What could go wrong:**  
The team comes from SQL backgrounds and applies normalisation principles to MongoDB: every entity in its own collection, everything referenced by ID, no embedded documents. A dashboard query like "total sales this month per location with customer tier" requires 4+ collection lookups and an in-memory join. Performance degrades, aggregation pipelines become unmanageable, and the database struggles to serve the real-time dashboards Brasaland needs.

**Mitigations:**
- **Design documents around query patterns, not storage normalisation.** For each business query, model the document so it can be answered in one read operation.
- **Embed when data is read together:** A `Sale` document should embed `items` instead of referencing a separate `order_lines` collection (see Section 7.3 for the full example).
- **Reference when data changes independently:** An `Employee` should reference a `Location` by ID, because locations change infrequently and independently of employees.
- **Use Beanie ODM** — it provides Pydantic validation at the document level, preventing the "wild west" of unvalidated MongoDB documents.
- **Index for every query pattern.** Before writing a route, identify the query it will run and ensure there is a covering index.

### Risk 3: POS integration is a black box

**What could go wrong:**  
The architecture assumes each POS system has a REST API. In reality, one or both POS systems may lack an API, use a proprietary protocol, or only support batch CSV exports once a day. Worse, Brasaland could change POS providers mid-project, invalidating all integration code.

**Mitigations:**
- The **`POSAdapter` abstract class** (in `integrations/pos/base.py`) defines a stable interface that the Operations module depends on, not on any specific POS implementation.
- Each country has its own adapter (`colombia_adapter.py`, `florida_adapter.py`). If a POS changes, only its adapter changes — the rest of the system is unaffected.
- If a POS has no API, the adapter reads from **uploaded CSV/Excel files** (manually exported or emailed). The data is stale, but the system works. When an API becomes available, the adapter is swapped.
- The **`health_check()` method** on every adapter allows the system to report data freshness: "Last sync: 12 hours ago" rather than showing outdated data without warning.

### Risk 4: Currency conversion creates false precision

**What could go wrong:**  
A developer stores all sales in USD after applying a conversion rate, losing the original COP amount. When Mariana asks "how much did we sell in Colombia last month?", the answer is inaccurate because it depends on when the conversion was applied. Similarly, summing converted values across months creates meaningless totals because the exchange rate changes.

**Mitigations:**
- **Always store the original currency and amount.** Never overwrite the original value (see Section 7.4).
- Store the **conversion rate and timestamp** alongside the original amount.
- Convert at query time, not at write time. The `currency.py` module handles conversion using the rate closest to the sale timestamp.
- Consolidated dashboards show both currencies with the applied rate clearly indicated.

---

## 11. Next Steps

1. **Review and approve** this architecture proposal with the team.
2. **Set up the project foundation**: Python environment, FastAPI skeleton, MongoDB connection, configuration, and CI/CD pipeline.
3. **Define the MVP scope** — recommended start: **Operations module** (sales ingestion + basic dashboard) as it is the foundation for all other modules.
4. **Design the first MongoDB document schemas** for `Location`, `Sale`, and `MenuItem` following the embed-vs-reference guidelines.
5. **Implement the `POSAdapter` interface** and begin investigating each country's POS system capabilities.
6. **Build and validate the MVP with sample data** before connecting live POS feeds.

---

*This document reflects the architectural decisions for Brasaland Digital as of December 2026. It is a living document and should be updated as the system evolves and new domains are added.*

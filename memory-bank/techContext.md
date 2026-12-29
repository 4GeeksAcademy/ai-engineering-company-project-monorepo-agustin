# Technical Context

## Tech Stack

The project will use the following stack:

- **Backend:** Python with FastAPI (async by default, Pydantic validation, auto-generated OpenAPI docs)
- **Database:** MongoDB with Beanie ODM (Pydantic-level document validation + async support via Motor)
- **Frontend:** React with TypeScript (Next.js)
- **Architecture pattern:** Modular Monolith — a single FastAPI deployable with loosely coupled business-domain modules
- **Authentication:** JWT-based (to be added per-module as needed)

## Architectural Decisions

- **Centralized API:** Use a **Python FastAPI** backend as the central entry point for Brasaland applications and integrations. This follows the approved architecture proposal (`docs/ARCHITECTURE_PROPOSAL.md`). FastAPI's async support handles concurrent POS data ingestion and dashboard queries efficiently from a single process.
- **Modular Monolith:** Organise code into business-domain modules inside the same FastAPI app (one module per department). Modules communicate through explicit interfaces, not direct imports. Each module owns its models, schemas, routes, and business logic — as if it were a microservice, but running inside the same deployable.
- **OpenAPI-driven contracts:** FastAPI auto-generates `openapi.json`. Frontend TypeScript types are generated from it via `openapi-typescript`, keeping frontend and backend in sync at build time.
- **Component-based frontend:** Build the React UI from reusable components and use hooks for state and lifecycle-related behavior.
- **Typed frontend:** Use TypeScript in the frontend to make component and API data contracts clearer and reduce type-related errors.
- **JWT authentication:** Protect routes and API operations with token-based authentication. Authorization rules should restrict access according to user role and business function.
- **MongoDB + Beanie ODM:** MongoDB is the selected database. Beanie provides Pydantic-level schema validation and async document operations via Motor. Documents are designed around query patterns — embed when data is read together, reference when it changes independently.

## Technical Constraints

- **Existing POS systems are disconnected:** Colombia and Florida use different POS systems, with no existing central integration. Ingestion must accommodate each system's available interfaces; batch imports may be needed where APIs or webhooks are unavailable.
- **Two countries and currencies:** Sales must retain the original currency (COP or USD). Consolidated reporting must record conversion rates and effective timestamps rather than overwrite original amounts.
- **Bilingual operations:** The business operates in Spanish and English. User-facing content and training data should allow for both languages, even if support is introduced incrementally.
- **Sensitive customer and employee data:** Access to personal, HR, and customer information must be limited by role. Data collection, retention, and processing must be reviewed for applicable Colombian and US requirements before production use.
- **Real-time visibility depends on source data:** Dashboards and alerts can only be as current and reliable as the POS integrations and location connectivity allow. Data freshness and integration failures should be visible to users/operators.
- **Data consistency in a document database:** Sales, customers, suppliers, and locations have different relationships and reporting needs. The MongoDB data model must preserve referential integrity where required and support reliable cross-location reporting.
- **Project is starting from limited infrastructure:** There is no current central API or consolidated data platform. Integrations, data definitions, access controls, and operational monitoring need to be established as part of the implementation.

The stack and architecture above are the selected project direction. Detailed deployment, hosting, API contracts, POS integration mechanisms, and regulatory controls still need to be specified as implementation decisions.

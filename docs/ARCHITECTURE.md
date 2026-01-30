# System Architecture & Technical Reference

This document provides a complete technical overview of the **Identity Flow System**. It details the design decisions, technology stack, backend modules, database schema, and security implementation.

---

## 1. High-Level Architecture
The system is designed as a **Modular Monolith**.

*   **Single Deployable Unit**: The entire backend is compiled into one Go binary (`server`).
*   **Domain-Driven Design (DDD)**: Internally, the code is organized into distinct "Domains" or "Modules" (Auth, Forms, Orders).
*   **Containerized**: The entire system (Frontend, Backend, Database, Storage) runs in Docker containers via `docker-compose`.

---

## 2. Technology Stack

### A. Backend (The Core)
*   **Language**: Go (Golang) 1.22+
*   **Web Framework**: **Gin** (High-performance HTTP web framework).
*   **Database ORM**: **GORM** (Go Object Relational Mapper) for PostgreSQL interactions.
*   **Configuration**: **Godotenv** (Loads variables from `.env` files).
*   **Utilities**: `google/uuid` for IDs, `crypto` for hashing.

### B. Frontend (The Interface)
*   **Runtime**: **React 18**
*   **Router**: **React Router v7** (Uses the new `loader`/`action` data APIs).
*   **Build Tool**: **Vite** (Next-generation frontend tooling).
*   **Language**: **TypeScript** (Strict typing for safety).
*   **Styling**: **TailwindCSS** + **Shadcn UI** (Component library).
*   **Network**: **Axios** (HTTP client with interceptors for 401 redirects).

### C. Infrastructure (Data & Ops)
*   **Database**: **PostgreSQL 15** (Relational Data).
*   **File Storage**: **MinIO** (S3-Compatible Object Storage for images/PDFs).
*   **Container**: **Docker** & Docker Compose.

---

## 3. Backend Module Breakdown

The backend logic is separated into specific business domains located in `internal/services`:

### 1. Identity & Access Module (`AuthService`)
*   **Responsibilities**: Registration, Login, Session Management.
*   **Key Logic**:
    *   Uses **JWT (JSON Web Tokens)** stored in HTTP-Only Cookies.
    *   **RBAC (Role-Based Access Control)**: Middleware checks if user is `SUPER_ADMIN`, `VENDOR`, or `CLIENT`.
    *   **Invitations**: Handles secure token generation for inviting new users via email.

### 2. Form Engine (`FormService`)
*   **Responsibilities**: Creating templates, assigning forms, processing submissions.
*   **Key Logic**:
    *   **Dynamic Schema**: Form fields are stored as a JSONB structure, allowing infinite customization without changing the database schema.
    *   **Preloading**: Efficiently fetches `Submission` + `Signatures` when viewing Assignments.
    *   **Validation**: Validates submitted data against the schema rules (e.g., "Required", "Min Length") before saving.

### 3. Commerce & Production (`WorkOrderService`, `BatchService`)
*   **Responsibilities**: Pricing, Work Orders, Inventory, Batching.
*   **Key Logic**:
    *   **Pricing Slabs**: Calculates costs based on client-specific tiers (e.g., "$5.00 per unit for 0-100 units").
    *   **Batches**: Groups multiple `FormSubmissions` into a `Batch` for printing/production.
    *   **Inventory**: Deducts stock automatically when Work Orders are verified.

---

## 4. Database Schema (PostgreSQL)

The database `identity-flow-db` contains these core tables (managed via GORM AutoMigrate):

| Table Name | Description | Key Relationships |
| :--- | :--- | :--- |
| `users` | All system users (Admins, Vendors, Employees). | Has `role` enum. |
| `forms` | Form templates definitions. | Has `schema` (JSONB). |
| `form_assignments` | Links a Form to a User. | Belongs to `users` (Assignee). |
| `form_submissions` | The actual data filled by users. | Belongs to `form_assignments`. |
| `products` | Items available for order (e.g., "ID Card"). | Managed by Admin. |
| `work_orders` | Orders placed by Clients. | Links `client` and `product`. |
| `batches` | Groups of submissions for processing. | Contains many `submissions`. |
| `pricing_slabs` | Tiered pricing rules. | Links `vendor` and `product`. |

---

## 5. Security Implementation

1.  **Transport Security**: All API calls effectively run over HTTPs (or internal Docker network).
2.  **Authentication**:
    *   Stateless JWTs.
    *   Tokens expire (e.g., 24 hours).
    *   Stored in `httpOnly` secure cookies to prevent XSS attacks.
3.  **Authorization**:
    *   Strict Middleware: `r.Use(AuthMiddleware())`.
    *   Role Checks: `RequireRole("SUPER_ADMIN")`.
4.  **Data Protection**:
    *   Passwords securely hashed (using Bcrypt logic).
    *   File URLs are presigned or protected via application logic.

---

## 6. Directory Structure (Code Map)

```text
/backend
 ├── cmd/server/       # Entry point (Main.go)
 ├── internal/
 │   ├── domain/       # Database Structs (GORM Models)
 │   ├── services/     # Business Logic (The "Brain")
 │   ├── delivery/     # HTTP Handlers (The "Mouth")
 │   └── infrastructure/ # Database & MinIO connections
```

```text
/frontend
 ├── apps/main-app/    # The React Application
 ├── packages/
 │   ├── ui-components/ # Buttons, Inputs, Cards
 │   └── design-system/ # Tailwind Config, Colors
```

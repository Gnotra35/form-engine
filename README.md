# Identity Flow System

**A modern, enterprise-grade Identity & Form Management System.**

This project is a full-stack application designed to handle complex identity workflows, vendor/client management, and dynamic form submissions. It allows Vendors to manage Clients, Clients to manage Employees, and everyone to use dynamic forms for data collection and manufacturing work orders (ID Cards, etc.).

📂 **Detailed Documentation**:
*   [ARCHITECTURE.md](docs/ARCHITECTURE.md): Deep dive into the Modular Monolith structure, Tech Stack, and System Diagrams.
*   [BUSINESS_FLOWS.md](docs/BUSINESS_FLOWS.md): Detailed explanation of the Form Engine, Work Orders, Batches, and Registration flows.

---

## 🚀 Getting Started (Operations Manual)

### 1. Prerequisites
*   **Docker Desktop** (Required for containerization)
*   **Git** (For version control)

### 2. Installation & Running
The entire system is containerized. You do not need Go or Node.js installed locally to run it.

**Step 1: Clone and Enter Directory**
```bash
git clone <repository-url>
cd identity-flow-system
```

**Step 2: Start the System**
This command builds the Frontend and Backend images, starts the Database and MinIO, and links them all together.
```bash
docker-compose up -d --build
```
*   Wait about 30-60 seconds for the backend to compile and the database to initialize.
*   **Migrations**: The system is configured to **automatically run database migrations** on startup. You do not need to run manual SQL scripts.

**Step 3: Verification**
Check if all containers are healthy:
```bash
docker-compose ps
```
You should see 4 services: `backend`, `frontend`, `db`, `minio`.

---

## 🌐 Access Points

| Service | URL | Use Case |
| :--- | :--- | :--- |
| **Frontend App** | [http://localhost:5173](http://localhost:5173) | Main interface for all users (Admin, Vendor, Client). |
| **Backend API** | [http://localhost:8080](http://localhost:8080/ping) | API Server (returns `{"message": "pong"}`). |
| **MinIO Console** | [http://localhost:9001](http://localhost:9001) | S3 Management (User/Pass: `minioadmin`). |

---

## ⚡ Initial Setup (First Login)

Since the database starts empty, you need to create the first user (**Super Admin**).

**Option A: Using the Frontend**
1.  Navigate to [http://localhost:5173/register](http://localhost:5173/register) (if enabled in UI).
2.  Or use the "Initial Admin Setup" payload below if the UI registration is restricted.

**Option B: Using cURL / Postman (Recommended)**

**1. Create Super Admin**
Run this command in your terminal:
```bash
curl -X POST http://localhost:8080/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@identityflow.com",
    "password": "SecurePassword123!",
    "role": "SUPER_ADMIN",
    "firstName": "System",
    "lastName": "Admin"
  }'
```

**2. Login**
Go to [http://localhost:5173/login](http://localhost:5173/login) and log in with those credentials.

---

## 🛠️ Development & Commands

### Rebuilding Only One Service
If you change backend code, you just need to rebuild the backend container:
```bash
docker-compose up -d --build backend
```

If you change frontend code:
```bash
docker-compose up -d --build frontend
```

### Viewing Logs
To debug issues, look at the logs:
```bash
# Backend Logs
docker-compose logs -f backend

# Frontend Logs
docker-compose logs -f frontend
```

### Resetting Database
To wipe all data and start fresh (Delete Volumes):
```bash
docker-compose down -v
docker-compose up -d --build
```
**Warning**: This deletes all users, forms, and submissions.

---

## 🏗️ Architecture Summary

The system follows a **Modular Monolith** architecture.
*   **Frontend**: React Router v7 Monorepo (Apps + shared UI packages).
*   **Backend**: Go (Gin) app organized by domains (`auth`, `forms`, `orders`).
*   **Data**: PostgreSQL (Relational) + MinIO (Files).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for full diagrams.

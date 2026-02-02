# Identity Flow System

**A modern, enterprise-grade Identity & Form Management System.**

This project is a full-stack application designed to handle complex identity workflows, vendor/client management, and dynamic form submissions. It allows Vendors to manage Clients, Clients to manage Employees, and everyone to use dynamic forms for data collection and manufacturing work orders (ID Cards, etc.).

📂 **Detailed Documentation**:
*   [ARCHITECTURE.md](docs/ARCHITECTURE.md): Deep dive into the Modular Monolith structure, Tech Stack, and System Diagrams.
*   [BUSINESS_FLOWS.md](docs/BUSINESS_FLOWS.md): Detailed explanation of the Form Engine, Work Orders, Batches, and Registration flows.

---

##  Getting Started (Operations Manual)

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

The system is designed to **automatically seed** the first Super Admin user on the first startup using values from your `.env` file.

### Default Credentials (from `.env`)
*   **Email**: `superadmin@identityflow.com`
*   **Password**: `123456789!`

### Manual Registration (cURL)
If you need to register a new user or the seeding was skipped, you can use this `curl` command:

```bash
curl -X POST http://localhost:8080/api/v1/auth/register \
     -H "Content-Type: application/json" \
     -d '{
           "email": "admin@example.com",
           "password": "password123",
           "first_name": "Initial",
           "last_name": "Admin",
           "role": "SUPER_ADMIN"
         }'
```

---

## 🚀 GitHub Upload Instructions

If you have cloned this repository and want to push your own changes to a new GitHub repository:

1.  **Initialize Git (if not already)**
    ```bash
    git init
    ```
2.  **Add your Remote**
    ```bash
    git remote add origin <your-new-repo-url>
    ```
3.  **Add and Commit**
    ```bash
    git add .
    git commit -m "Initial commit: Form Engine System with Docker support"
    ```
4.  **Push to GitHub**
    ```bash
    git branch -M main
    git push -u origin main
    ```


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

# Business Flows & Logic

This document details "How it works" across the different modules of the Identity Flow System.

---

## 1. The Form Engine 📝

The core of the system is the dynamic Form Engine, which allows for the creation, assignment, and submission of data.

### Workflow
1.  **Form Creation (Admin/Vendor)**:
    *   A user creates a "Form Template" defining the schema (fields, types, validation).
    *   Stored in `forms` table with a JSONB `schema` column.
2.  **Assignment**:
    *   The creator assigns the form to a User (e.g., a Client Employee).
    *   An entry is created in `form_assignments` (Status: `PENDING`).
    *   **Notification**: The system sends an email with a secure link to the assignee.
3.  **Submission**:
    *   The assignee opens the link, fills the data (React Dynamic Form).
    *   Data is POSTed to the backend.
    *   Backend saves to `form_submissions` (Status: `SUBMITTED`) and updates the assignment status.
4.  **Verification**:
    *   The assigner reviews the submission.
    *   They can `APPROVE` or `REJECT` the submission.

```mermaid
sequenceDiagram
    participant Creator as Admin/Vendor
    participant System as Backend
    participant Assignee as Client User

    Creator->>System: Create Form Template
    Creator->>System: Assign to User (Assignee)
    System->>Assignee: Send Email Notification
    Assignee->>System: Fetch Form Details
    Assignee->>System: Submit Data
    System->>Creator: Notify Submission Ready
    Creator->>System: Verify & Approve
```

---

## 2. Work Orders & Batches 📦

This flow handles the B2B manufacturing/identity aspect.

### Vocabulary
*   **Pricing Slab**: Defines the cost of a product for a specific client (tier-based).
*   **Work Order**: A request for X units of a Product.
*   **Batch**: A grouping of data/submissions to be processed together.

### Workflow
1.  **Pricing Setup**: Vendor sets up specific pricing (Markup/Slabs) for a Client.
2.  **Order Creation**:
    *   Client places a "Direct Work Order" or "Inventory Request".
    *   System calculates cost based on Pricing Slabs.
3.  **Batch Processing**:
    *   Submissions (from forms) are grouped into a **Batch**.
    *   Batch is submitted to the Vendor for processing (e.g., printing ID cards).
4.  **Production**:
    *   Vendor receives the Batch.
    *   Vendor marks batch as `IN_PRODUCTION` -> `COMPLETED`.
    *   Inventory is deducted.

---

## 3. Registration & RBAC 🔐

Identity management is role-based.

### Roles Hierarchy
1.  **SUPER_ADMIN**: God mode. Can manage system settings.
2.  **VENDOR**: A partner organization. Manages their own Clients.
3.  **CLIENT**: A customer organization. Manages their Employees.
4.  **EMPLOYEE / USER**: End-user who fills forms and receives ID cards.

### Registration Flow
*   **Self-Registration**: Only for VENDORS (approval required by Admin).
*   **Invitation**:
    *   Vendors invite Clients.
    *   Clients invite Employees.
    *   User receives a token -> Sets password -> Account Activated.

```mermaid
graph LR
    SuperAdmin[Super Admin] -->|Approves| Vendor
    Vendor -->|Invites| Client
    Client -->|Invites| Employee
```

# Finance Dashboard Backend

A robust backend REST API built for a Finance Dashboard system. This application provides role-based access control (RBAC), secure handling of financial records, and data aggregation for dashboard analytics dashboards.

This project was built as a company assignment, focusing on clean architecture, security, and maintainability.

---

## 🏗️ Architecture & Technical Stack

- **Runtime**: Node.js (v18+)
- **Framework**: Express.js
- **Data Persistence**: Local JSON file store (designed to demonstrate CRUD logic without external dependencies. *Note: Data persistence will be ephemeral when deployed to serverless environments like Vercel.*)
- **Authentication**: JWT (`jsonwebtoken`)
- **Security**: Password hashing via `bcryptjs`, CORS enablement.
- **Validation**: Strict payload validation using `express-validator`.

### Design Principles Used
1. **Separation of Concerns**: The project is split into distinct layers: Routes (HTTP handling), Services (Business Logic), and Config/Data layer.
2. **Role-Based Access Control matrix**: Explicit middleware validation ensuring Users, Analysts, and Admins can only perform permitted actions.
3. **Soft-Delete Data Integrity**: Financial records are never physically removed; an `is_deleted` flag is used to preserve immutable audit trails.
4. **Structured Error Handling**: A centralized global error handler standardizes all responses across the application.

---

## 🚀 Quick Start

### 1. Prerequisites
Ensure you have Node.js v18 or later installed.

### 2. Installation Setup
Clone the repository and install the project dependencies:
```bash
git clone https://github.com/honey-svg/finance-dashboard
cd finance-dashboard-backend
npm install
```

### 3. Seed the Database
To populate the JSON data store with sample users and financial records, run the seed script:
```bash
npm run seed
```

### 4. Running Locally
Start the development server (automatically uses `--watch` mode):
```bash
npm run dev
```
The server will be running at: **http://localhost:3000**

---

## 🔑 Default Seeded Users

Upon running the seed script, the following profiles are available:

| Email               | Password    | Role    | Access Level                   |
|---------------------|-------------|---------|--------------------------------|
| admin@example.com   | admin123    | admin   | Full CRUD + User Management    |
| analyst@example.com | analyst123  | analyst | Read records + Dashboard views |
| viewer@example.com  | viewer123   | viewer  | Read-only Dashboard views      |

*(All protected endpoints require passing a `Bearer <token>` in the `Authorization` headers!)*

---

## 📡 Core API Capabilities

The application exports several robust endpoints:

- **Authentication (`/api/auth`)**: Registration, Login, and Identity resolution.
- **Records Management (`/api/records`)**: Full CRUD functionality for incomes/expenses, including complex filtering, pagination, and sorting capabilities.
- **Dashboard Analytics (`/api/dashboard`)**: Aggregation endpoints for dynamic metrics (Top categories, Net balance, Monthly/Weekly trends, recent activity).
- **User Management (`/api/users`)**: Admin-only endpoints to manage employee access and roles.

*A full **Postman Collection** is included in the root directory (`Finance_Dashboard_Postman.json`) for seamless testing!*

---

## ☁️ Deployment (Vercel)

This application includes a `vercel.json` configuration file, making it ready for 1-click serverless deployment on Vercel.

**Steps to deploy via GitHub:**
1. Push this repository to your GitHub account.
2. Log in to [Vercel](https://vercel.com) and click **"Add New Project"**.
3. Import the repository from GitHub.
4. Vercel will automatically detect the Node.js environment. No build overrides are needed.
5. Click **Deploy**.

> **Note on Vercel Deployment:** Vercel functions are stateless. Because this assignment utilizes a local JSON file for data storage, any dynamic records added or modified via the API during production usage will **not** persist permanently across differing lambda invocations. For a production-ready persistent database, the `src/config/database.js` service should be connected to a remote managed database like PostgreSQL or MongoDB.

---

## 🧑‍💻 Development Tradeoffs & Notes

- **File-based Storage vs Traditional DB**: A JSON store was used strictly to maintain a zero-config setup environment for reviewing the assignment locally. The data store methods isolate reads/writes, allowing an easy hot-swap to an async Database ORM (like Prisma or Mongoose) in the future.
- **Simulated Auth Boundaries**: Rate-limiting and complex security layers (like CSRF tokens) are omitted to favor an API architecture easily testable from Postman.

---
*Developed with focus and precision.*

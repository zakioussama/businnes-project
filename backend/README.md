# Comprehensive Backend Management System

This document provides a complete overview of the backend system, its architecture, features, and setup instructions. The system is a robust, role-based REST API built with Node.js and Express.js, designed to manage clients, sales, inventory, finances, and internal operations for a business.

## 1. Project Overview

The backend serves as the central nervous system for a comprehensive business management platform. It provides a secure and scalable API for handling all data and business logic, with a clear separation of concerns and a multi-tiered role system to ensure data integrity and access control.

### Main Modules

- **Authentication & Users**: Manages user registration, login, and role assignment.
- **Clients, Suppliers, & Products**: Core CRUD modules for managing business entities.
- **Inventory Management**: Handles product accounts and their individual profiles (slots), including automatic profile generation based on product capacity.
- **Sales (Ventas)**: A transactional module for assigning inventory profiles to clients, with complex business logic for sales, renewals, and cancellations.
- **Tickets & Notifications**: An internal support system for creating and managing tickets, which automatically triggers user notifications, logs, and webhooks.
- **Finance & Office**: A suite of tools for administrators and supervisors to track financial movements, log expenses, monitor team performance, and manage a daily cashbox.
- **Role-Based Dashboards**: Provides aggregated analytics and key performance indicators (KPIs) tailored to the user's role (Admin, Supervisor, or Agent).

---

## 2. Technologies & Dependencies

The project is built on a modern Node.js stack, leveraging proven libraries for performance and security.

- **Runtime**: Node.js (v18.x or later recommended)
- **Framework**: Express.js
- **Database**: MySQL (using the `mysql2/promise` library for async/await support)
- **Authentication**: JSON Web Tokens (`jsonwebtoken`) for stateless authentication.
- **Security**: `bcrypt` for password hashing, `cors` for handling Cross-Origin Resource Sharing.
- **Development**: `morgan` for HTTP request logging, `dotenv` for environment variable management.
- **Core Syntax**: ES Modules (`import`/`export` syntax).

---

## 3. Project Architecture

The codebase follows a standard and scalable layered architecture pattern, separating concerns into distinct directories.

- **`/src/config`**: Contains database connection configuration (`database.js`).
- **`/src/models`**: The data layer. Responsible for all direct interaction with the MySQL database. All SQL queries are defined here.
- **`/src/controllers`**: The business logic layer. It orchestrates the flow of data, calls model functions, validates input, and enforces business rules.
- **`/src/routes`**: The presentation layer. Defines all API endpoints, maps them to controller functions, and applies authentication and authorization middleware.
- **`/src/middlewares`**: Contains custom middleware, primarily `authMiddleware.js`, which handles JWT validation (`protect`) and role-based access control (`authorize`).
- **`/src/utils`**: Contains utility functions, such as the `webhook.js` sender.
- **`server.js`**: The main entry point of the application. It initializes the Express app, sets up middleware, registers all routes, and starts the server.
- **`database.sql`**: The master SQL script containing the `CREATE TABLE` statements for the entire database schema.

### Request Flow

1.  An HTTP request hits an endpoint defined in a `routes` file.
2.  The `protect` middleware intercepts the request to validate the JWT.
3.  The `authorize` middleware checks if the user's role is permitted to access the endpoint.
4.  The corresponding `controller` function is executed.
5.  The controller calls one or more `model` functions to interact with the database.
6.  The controller formats the data from the model and sends a JSON response back to the client.

---

## 4. Database Structure

The database consists of multiple related tables designed to store all application data efficiently. Foreign key constraints are used to maintain data integrity.

| Table Name            | Description                                                               |
| --------------------- | ------------------------------------------------------------------------- |
| `users`               | Stores user accounts, credentials, and roles.                             |
| `clients`             | Stores client information.                                                |
| `suppliers`           | Stores supplier information.                                              |
| `products`            | Stores product details, including price, cost, and capacity.              |
| `inventory`           | Represents purchased product accounts (e.g., a shared subscription).      |
| `inventory_profiles`  | Represents individual user slots within an `inventory` account.           |
| `sales`               | Transactional table linking profiles to clients for a specific duration.  |
| `tickets`             | Stores support tickets created by users.                                  |
| `notifications`       | Stores user-specific notifications generated by system events.            |
| `logs`                | Provides a complete audit trail of significant actions taken in the system. |
| `finance_movements`   | A ledger of all income and expense transactions.                          |
| `expenses`            | Stores records of operational expenses.                                   |
| `agent_performance`   | Tracks daily performance metrics for agents.                              |
| `cashbox`             | Tracks the flow of physical cash for daily operations.                    |

### Table Schemas

<details>
<summary>Click to view all table schemas</summary>

**`users`**
- `id`: INT, PK, AI
- `username`: VARCHAR, NOT NULL, UNIQUE
- `password`: VARCHAR, NOT NULL
- `role`: ENUM('admin', 'supervisor', 'agent', 'client'), NOT NULL
- `created_at`: TIMESTAMP

**`clients`**
- `id`: INT, PK, AI
- `full_name`: VARCHAR, NOT NULL
- `phone`: VARCHAR
- `email`: VARCHAR, UNIQUE
- `notes`: TEXT
- `created_by`: INT, FK -> `users(id)`

**`products`**
- `id`: INT, PK, AI
- `supplier_id`: INT, FK -> `suppliers(id)`
- `product_name`: VARCHAR, NOT NULL
- `price`: DECIMAL(10, 2), NOT NULL
- `cost`: DECIMAL(10, 2), NOT NULL
- `capacity`: INT
- `roi_target`: DECIMAL(10, 2)

**`sales`**
- `id`: INT, PK, AI
- `client_id`: INT, FK -> `clients(id)`
- `agent_id`: INT, FK -> `users(id)`
- `profile_id`: INT, FK -> `inventory_profiles(id)`
- `start_date`: DATE
- `end_date`: DATE
- `status`: ENUM('active', 'expired', 'pending', 'cancelled')
- `price`: DECIMAL(10, 2)
- `cost`: DECIMAL(10, 2)

**`tickets`**
- `id`: INT, PK, AI
- `user_id`: INT, FK -> `users(id)` (Creator)
- `client_id`: INT, FK -> `clients(id)`
- `type`: ENUM('request_account', 'issue', 'other')
- `priority`: ENUM('low', 'medium', 'high')
- `status`: ENUM('open', 'pending', 'assigned', 'closed')
- `assigned_to`: INT, FK -> `users(id)`

... and so on for all other tables as defined in `database.sql`.

</details>

---

## 5. Authentication & Authorization

### Login Flow
1.  A user sends a `POST` request to `/api/auth/login` with their `username` and `password`.
2.  The system verifies the credentials against the hashed password in the `users` table.
3.  Upon success, a JSON Web Token (JWT) is generated, containing the user's `id`, `username`, and `role`.
4.  The JWT is returned to the client, who must include it in the `Authorization` header for all subsequent requests (e.g., `Authorization: Bearer <token>`).

### Roles
The system has four defined roles with a clear hierarchy:
- **Admin**: Full access to the entire system, including destructive actions and financial data.
- **Supervisor**: Manages teams, tickets, sales, and operational finances. Can perform most actions except for system-level configuration and user deletion.
- **Agent**: A sales and support role. Can create clients, sales, and tickets, but can only view their own data in most cases.
- **Client**: (Future use) Intended for a client-facing portal. Currently has no access to the backend API.

### Route Protection
- **Authentication (`protect` middleware)**: Checks for a valid JWT in the request header. If the token is missing or invalid, it returns a `401 Unauthorized` error.
- **Authorization (`authorize` middleware)**: Checks the role from the decoded JWT against a list of allowed roles for that specific endpoint. If the user's role is not permitted, it returns a `403 Forbidden` error.

---

## 6. API Endpoints Documentation

This section details every API endpoint available in the system.

<details>
<summary><strong>Authentication (`/api/auth`)</strong></summary>

- **`POST /api/auth/register`**
  - **Description**: Registers a new user.
  - **Permissions**: Admin only.
  - **Request Body**: `{ "username": "new_user", "password": "password123", "role": "agent" }`
  - **Response**: `{ "id": 5, "username": "new_user", "role": "agent" }`

- **`POST /api/auth/login`**
  - **Description**: Logs in a user and returns a JWT.
  - **Permissions**: Public.
  - **Request Body**: `{ "username": "test_user", "password": "password123" }`
  - **Response**: `{ "token": "ey..." }`
</details>

<details>
<summary><strong>Clients (`/api/clients`)</strong></summary>

- **`GET /api/clients`**: List all clients. (Admin, Supervisor, Agent)
- **`POST /api/clients`**: Create a new client. (Admin, Supervisor, Agent)
- **`GET /api/clients/:id`**: Get a single client. (Admin, Supervisor, Agent)
- **`PUT /api/clients/:id`**: Update a client. (Admin, Supervisor)
- **`DELETE /api/clients/:id`**: Delete a client. (Admin only)
</details>

<details>
<summary><strong>Products (`/api/products`)</strong></summary>

- **`GET /api/products`**: List all products. (Admin, Supervisor, Agent)
- **`POST /api/products`**: Create a new product. (Admin, Supervisor)
- **`PUT /api/products/:id`**: Update a product. (Admin, Supervisor)
- **`DELETE /api/products/:id`**: Delete a product. (Admin only)
</details>

<details>
<summary><strong>Inventory (`/api/inventory`)</strong></summary>

- **`POST /api/inventory/accounts`**: Create an inventory account and automatically generate its profiles based on product capacity. (Admin, Supervisor)
- **`GET /api/inventory/accounts`**: List all inventory accounts. (Admin, Supervisor, Agent)
- **`GET /api/inventory/profiles`**: List all individual profiles. (Admin, Supervisor, Agent)
</details>

<details>
<summary><strong>Sales (`/api/sales`)</strong></summary>

- **`POST /api/sales`**: Create a new sale. This is a transactional operation that assigns an available profile to a client. (Admin, Supervisor, Agent)
- **`GET /api/sales`**: List all sales. (Admin, Supervisor, Agent)
- **`PUT /api/sales/:id/renew`**: Renews a sale, extending its end date. (Admin, Supervisor)
- **`PUT /api/sales/:id/expel`**: Cancels a sale and makes the inventory profile available again. (Admin, Supervisor)
</details>

<details>
<summary><strong>Tickets (`/api/tickets`)</strong></summary>

- **`POST /api/tickets`**: Create a new support ticket. Automatically triggers notifications, logs, and webhooks. (Admin, Supervisor, Agent)
- **`GET /api/tickets`**: List tickets. Admins/Supervisors see all; Agents see only their own.
- **`PUT /api/tickets/:id/assign`**: Assign a ticket to a user. (Admin, Supervisor)
- **`PUT /api/tickets/:id/status`**: Change a ticket's status. (Admin, Supervisor)
</details>

<details>
<summary><strong>Dashboards (`/api/dashboard`)</strong></summary>

- **`GET /api/dashboard/admin`**: Get aggregated KPIs for the admin dashboard. (Admin only)
- **`GET /api/dashboard/supervisor`**: Get aggregated KPIs for the supervisor dashboard. (Admin, Supervisor)
- **`GET /api/dashboard/agent`**: Get aggregated KPIs for the agent dashboard. (Admin, Supervisor, Agent)
</details>

... and so on for all other modules.

---

## 7. Business Logic & Features

- **Transactional Operations**: Critical operations like creating a sale or logging an expense are wrapped in database transactions to ensure data consistency. If any part of the operation fails, the entire transaction is rolled back.
- **Automated Inventory Management**: When a new inventory account is created, the system automatically generates the correct number of sub-profiles based on the `product.capacity` field.
- **Automated Event System**: Creating or updating tickets automatically triggers:
  - **Internal Notifications**: Relevant users (e.g., supervisors, assignees) are notified in-app.
  - **Audit Logging**: An immutable log of the action is created.
  - **Webhooks**: An outbound POST request is sent to a pre-configured URL for third-party integrations (e.g., Make.com, Zapier).
- **Role-Based Dashboards**: The API provides pre-aggregated and calculated analytics tailored to the requesting user's role, ensuring users only see the data relevant and permitted to them.
- **Financial Tracking**: The system automatically logs income from sales and allows manual logging of expenses, feeding into a comprehensive financial dashboard that calculates total income, expenses, and net profit.

---

## 8. Setup & Installation Guide

1.  **Clone the Repository**
    ```bash
    git clone <repository-url>
    cd backend
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Configure Environment**
    -   Create a `.env` file in the root directory by copying the `.env.example` file.
    -   Fill in the required environment variables:
        ```
        DB_HOST=localhost
        DB_USER=your_db_user
        DB_PASSWORD=your_db_password
        DB_NAME=hafeez_db
        JWT_SECRET=a_very_strong_and_secret_key
        WEBHOOK_URL=https://your-webhook-url.com/
        ```

4.  **Database Setup**
    -   Ensure you have a running MySQL server.
    -   Connect to your MySQL client and run the `database.sql` script to create the database and all required tables.
        ```sql
        CREATE DATABASE IF NOT EXISTS hafeez_db;
        USE hafeez_db;
        -- Paste the entire content of database.sql here or run from file
        SOURCE database.sql;
        ```

5.  **Start the Server**
    ```bash
    npm start
    ```
    The server will be running on `http://localhost:3000` (or the port specified in your `.env` file).

---

## 9. Security Measures

- **Password Hashing**: All user passwords are hashed using `bcrypt` before being stored in the database.
- **Stateless Authentication**: The system uses JWTs, ensuring that the server does not need to store session state.
- **SQL Injection Prevention**: The `mysql2` library is used with parameterized queries (`?`) to automatically sanitize all database inputs.
- **Route Protection**: Every sensitive endpoint is protected by authentication and role-based authorization middleware.
- **Input Validation**: Controllers perform validation on incoming request bodies and parameters to ensure data integrity before it reaches the models.
- **CORS**: The `cors` middleware is configured to control which origins can access the API.

---

## 10. Error Handling

- **Global Error Handler**: A global error-handling middleware is defined in `server.js`. It catches any errors that occur during the request-response cycle, logs them to the console, and prevents the server from crashing.
- **Standard Error Format**: All errors are returned to the client in a consistent JSON format:
  ```json
  {
    "message": "A descriptive error message."
  }
  ```
- **HTTP Status Codes**: The API uses standard HTTP status codes to indicate the outcome of a request:
  - `200 OK`, `201 Created`: Success
  - `400 Bad Request`: Invalid input from the client.
  - `401 Unauthorized`: Missing or invalid authentication token.
  - `403 Forbidden`: The user is authenticated but does not have permission to perform the action.
  - `404 Not Found`: The requested resource does not exist.
  - `409 Conflict`: The request could not be completed due to a conflict with the current state of the resource (e.g., item already exists).
  - `500 Internal Server Error`: A generic error indicating a problem with the server.

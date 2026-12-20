# TigreTech_IMS — Contributions Summary

**Contributor:** Nigel Haim N. Sebastian (`nigelhaim`)  
**Repository:** [angelodelapaz/TigreTech_IMS](https://github.com/angelodelapaz/TigreTech_IMS)  
**Tech Stack:** Django 5.0, Django REST Framework, PostgreSQL / SQLite, APScheduler, React, TypeScript, Vite, Ant Design  
**Active Contribution Period (`main`):** January 16, 2024 – April 14, 2024

---

## Overview

`TigreTech_IMS` is an Inventory Management System built for Datu Shop with a Django REST backend and a React + TypeScript frontend. Across the `main` branch, I authored **211 commits** (149 non-merge commits and 62 merge commits, out of 754 total commits on `main`; 245 commits across all branches), focusing primarily on **backend architecture, API development, authentication and role-based access, analytics, scheduled background jobs, and frontend-backend integration**.

---

## Key Contributions

### 1. Project Initialization & Backend Architecture
- Initialized the Django 5.0 project structure (`TigreTech_IMS/settings.py`, `TigreTech_IMS/urls.py`, `IMS_App/`) and connected the React + Vite frontend (`TigreTech_IMS/frontend/`).
- Configured CORS, CSRF, session cookie policies (`Strict` SameSite, HTTP-only session cookies), WhiteNoise static file serving, media file routing (`/media/`), Gmail SMTP email delivery, and PostgreSQL (`psycopg2` + `python-dotenv`) / SQLite database configuration in `TigreTech_IMS/settings.py`.
- Designed and updated core data models (`User` extending `AbstractUser`, `Profile`, `Supplier`, `Product`, and `Transaction` with prefixed `CharIDField` UUIDs) in `IMS_App/models.py` and REST serializers in `IMS_App/serializers.py`.

### 2. Authentication, Email Verification & Role-Based Access
- Implemented authentication and user management endpoints in `IMS_App/views.py` and `IMS_App/urls.py`, including `login_view`, `logout_view`, `session_view`, `get_Current_user`, and `CreateUser`.
- Built the email account activation workflow (`AccountActivationTokenGenerator` in `IMS_App/tokens.py`, the `activate` endpoint, and `new_user_email.html` / `userActivated.html` templates).
- Implemented Admin and Employee role-based routing and navigation across `frontend/src/App.tsx`, `frontend/src/components/SideMenu.tsx`, `frontend/src/components/MobileNavbar.tsx`, and `frontend/src/hooks/loginHook.ts`.

### 3. Forgot Password & OTP Flow
- Built the password recovery backend endpoints (`findAccount`, `verifyotp`, `changePassword` in `IMS_App/views.py`) generating 6-digit OTPs, sending them via SMTP, verifying codes, and updating hashed passwords.
- Created and integrated corresponding frontend hooks (`findAccountHook.ts`, `emailCodeHook.ts`, `changePasswordHook.ts`) with the login and password-reset UI components.

### 4. Inventory, Products & Frontend API Integration
- Implemented product and inventory backend endpoints including `getRoutes`, `createProduct` (with base64 image decoding, supplier creation/lookup, turnaround calculation, and `ADDEDPRODUCT` transaction logging), `getSuppliers`, `getLowStock`, and `getFastSelling`.
- Built and maintained frontend data-fetching infrastructure and hooks (`api.ts`, `useGetAPI.ts`, `useFetch.ts`, `useFormHooks.ts`, `addProductHooks.ts`, `addAccountHook.ts`) and integrated account/product creation flows with frontend modals (`AddAccountModal.tsx`, `AddProductModal.tsx`).

### 5. Dashboard & Sales Analytics
- Co-developed the `dashBoard` endpoint (`IMS_App/views.py`) and date-range logic (`DateTests.py`) to compute gross sales, sales margin, net units sold (accounting for both `SOLDSTOCK` and `RETURNEDSTOCK`), daily weekday totals (Monday–Sunday), category-level sales breakdowns, and custom date-range filtering.
- Connected dashboard analytics endpoints to the React dashboard views and charts (`Dashboard.tsx`, `SalesAnalyticsDashboard.tsx`, `DashboardOverview.tsx`, `DateRangeModal.tsx`, `LineGraph.tsx`).

### 6. Scheduled Background Jobs & Automated Alerts
- Created the APScheduler job runner (`jobs/updater.py` and `jobs/jobs.py`) to run two automated tasks:
  - **`Compute_Stock_FS_Rank`:** Periodically computes each product's `product_fast_selling_rank` from transaction history and cleans up unverified user accounts older than 3 days.
  - **`low_stock_inventory`:** Generates and emails daily low-stock HTML table reports (via `tabulate`) in the `Asia/Manila` timezone to subscribed users.

### 7. Documentation
- Contributed 15 commits to `README.md` documenting local frontend/backend setup, PostgreSQL installation and migration steps, environment variables, and email configuration.

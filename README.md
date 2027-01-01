# TripSync

## 1. Project Overview

TripSync is a full-stack group trip planning and expense-settlement application. Travelers can organize trips, collaborate with members, send real email invitations, plan daily itineraries, split shared expenses, pay via UPI deep links, confirm cash/manual settlements with a full audit trail, manage trip documents, and stay updated via a persistent in-app notification center. The project contains a React + TypeScript frontend and a Spring Boot REST API backed by MySQL.

## 2. Key Features

- **Authentication:** Email/password registration & JWT login, **Google OAuth (Google Identity Services)** with safe server-side token verification and email-based account linking, profile & password management.
- **Trip Planning:** Trip dashboard, creation, editing, deletion, member role management (`OWNER`, `EDITOR`, `VIEWER`), daily itineraries, and activities.
- **Trip Invitations:** Secure hashed single-use token links with expiry, branded HTML + plain-text emails via **Resend**, delivery status tracking (`SENT`, `FAILED`, `NOT_CONFIGURED`), owner resend (with cooldown) & revoke actions, and a public preview screen so logged-out invitees can sign in or register and seamlessly continue accepting.
- **Group Expense Splitting & Settlements:** Shared expenses (INR `₹`) with full split breakdown, accurate net balances calculated strictly from recorded expenses and **`SETTLED` (receiver-confirmed)** settlements, greedy **debt simplification** (`You owe` / `Owes you` / group transfers), **UPI payment deep links** with copyable fallback, explicit settlement state machine (`PENDING`, `AWAITING_CONFIRMATION`, `SETTLED`, `DISPUTED`, `CANCELLED`), receiver confirmation/dispute flow, and expandable audit trail history.
- **In-App Notification Center:** Persistent database-backed notifications for invitations, shared expenses, and settlement lifecycle events with unread badge, dropdown panel, full `/notifications` page, mark read / mark all read, and click-to-navigate to the exact trip & tab.
- **Documents & Admin:** Trip document upload/download/deletion and admin user management.

## 3. Technologies Used

**Frontend**
- React 18, TypeScript, Vite
- Tailwind CSS
- React Router 7
- Axios and TanStack Query
- React Hook Form and Zod
- Zustand, Lucide React, date-fns, Sonner

**Backend**
- Java 23 and Spring Boot 4.1.2
- Spring MVC, Spring Security, Spring Data JPA, Bean Validation
- JWT (JJWT) + Google ID token verification
- MySQL and Flyway
- SpringDoc OpenAPI
- Resend API for HTML + plain-text invitation emails

## 4. Project Architecture

```text
Browser
  └── React/Vite frontend (localhost:5173)
        └── Vite proxy for /api, /auth, /actuator
              └── Spring Boot REST API (localhost:8080)
                    ├── JWT bearer authentication & Google OAuth verification
                    ├── domain-based services and repositories
                    ├── MySQL persistence (with optimistic locking on settlements)
                    ├── local document storage
                    └── Resend invitation email integration
```

## 5. Folder Structure

```text
TripSync/
├── README.md
├── frontend/
│   ├── .env.example
│   ├── src/
│   │   ├── app/             # Router, guards, providers
│   │   ├── components/      # Layout (Navbar, Sidebar, NotificationDropdown) & UI kit
│   │   ├── features/        # Auth, dashboard, trips, expenses/UPI/settlements,
│   │   │                    # invitations, notifications, profile, admin
│   │   ├── lib/             # API client, formatters (INR & UPI link builder), utilities
│   │   ├── services/        # Typed backend API calls
│   │   ├── store/           # Client auth state
│   │   └── types/           # API contracts
│   └── package.json
└── tripsync-backend/
    ├── .env.example
    ├── pom.xml
    └── src/main/java/com/tripsync/tripsync_backend/
        ├── auth/            # JWT + Google OAuth verification & /auth/config
        ├── common/          # BaseEntity, error handling
        ├── config/          # OpenAPI, cache, admin bootstrap
        ├── document/        # Trip documents
        ├── expense/         # Expenses, splits, BalanceService & debt simplification
        ├── invitation/      # Secure token invites, preview, resend/revoke, Resend email
        ├── itinerary/       # Daily itineraries & activities
        ├── notification/    # Persistent notifications & unread counts
        ├── settlement/      # Settlement state machine & SettlementEvent audit trail
        ├── trip/            # Trips & members (with avatarUrl & upiId)
        └── user/            # Users & /api/users/me profile/UPI endpoints
```

## 6. Prerequisites

- Node.js 18 or newer and npm
- Java 23
- MySQL server
- Optional (for real integrations):
  - Google Cloud OAuth 2.0 Web Client ID (for Google Sign-In)
  - Resend API key & verified sender address (for real invitation email delivery)

## 7. Installation and Setup

### Configure MySQL

```sql
CREATE DATABASE tripsync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Hibernate uses `spring.jpa.hibernate.ddl-auto=update` by default to add new columns and tables (`settlement_events`, notification columns, invitation delivery fields, user OAuth/UPI fields) without deleting existing data.

### Install frontend dependencies

```powershell
cd frontend
npm install
```

## 8. Environment Variables

See `tripsync-backend/.env.example` and `frontend/.env.example`. Never commit real credentials or secrets.

| Variable | Side | Purpose | Default / required |
|---|---|---|---|
| `SERVER_PORT` | Backend | HTTP port | `8080` |
| `MYSQL_HOST` / `MYSQL_PORT` / `MYSQL_DATABASE` | Backend | MySQL connection | `localhost` / `3306` / `tripsync` |
| `MYSQL_USERNAME` / `MYSQL_PASSWORD` | Backend | MySQL credentials | `root` / set locally |
| `APP_JWT_SECRET` | Backend | Base64 JWT secret (min 32 decoded bytes) | Replace dev default |
| `APP_JWT_EXPIRATION_MS` | Backend | JWT expiry in ms | `86400000` (24h) |
| `GOOGLE_CLIENT_ID` | Backend | Google OAuth 2.0 Web Client ID for ID token audience verification | Optional (disables Google Sign-In if blank) |
| `APP_INVITATION_BASE_URL` | Backend | Frontend base URL used in email invite links | `http://localhost:5173` |
| `APP_INVITATION_EXPIRATION_HOURS` | Backend | Invitation expiry window | `48` |
| `RESEND_API_KEY` | Backend | Resend API key for sending real invite emails | Optional (marks invites `NOT_CONFIGURED` if blank) |
| `RESEND_FROM_EMAIL` | Backend | Verified sender email address in Resend | `onboarding@resend.dev` |
| `APP_DOCUMENT_STORAGE_DIR` | Backend | Local document upload directory | `uploads/documents` |
| `APP_DOCUMENT_MAX_SIZE_BYTES` | Backend | Max upload size | `10485760` (10 MiB) |
| `VITE_API_BASE_URL` | Frontend | Empty uses Vite proxy to `:8080` | Empty |
| `VITE_GOOGLE_CLIENT_ID` | Frontend | Optional override (also fetched from `/auth/config`) | Empty |

### Setting up Google OAuth (Google Sign-In)

1. Open Google Cloud Console → **APIs & Services** → **Credentials**.
2. Create an **OAuth 2.0 Client ID** of type **Web application**.
3. Under **Authorized JavaScript origins**, add:
   - `http://localhost:5173` (and your production frontend origin).
4. Set the generated Client ID as `GOOGLE_CLIENT_ID` on the backend (and optionally `VITE_GOOGLE_CLIENT_ID` on the frontend).
5. Restart the backend and frontend. The **Continue with Google** button activates automatically and verifies ID tokens server-side against Google before issuing a TripSync JWT.

### Setting up Resend Invitation Emails

1. Create an account at [resend.com](https://resend.com) and generate an API key.
2. Verify your sender domain (or use `onboarding@resend.dev` for testing to your own Resend account email).
3. Set `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `APP_INVITATION_BASE_URL` in your backend environment.
4. If `RESEND_API_KEY` is blank, TripSync honestly marks invitation emails as `NOT_CONFIGURED` instead of pretending an email was sent.

### UPI Payments & Settlement Safety

- Users can save their UPI ID (e.g. `name@okicici`) in **Profile & UPI**.
- Clicking **Pay via UPI** opens a standard `upi://pay?pa=...&pn=...&am=...&cu=INR&tn=...` deep link with a desktop copy fallback.
- Opening a UPI link **never** automatically marks a payment as settled. The payer must click **I have paid** (`AWAITING_CONFIRMATION`), and the receiver must click **Confirm received** to move it to `SETTLED` and update trip balances.

## 9. How to Run the Project

**Terminal 1 — backend**

```powershell
cd tripsync-backend
$env:MYSQL_PASSWORD = "your-local-mysql-password"
$env:APP_JWT_SECRET = "your-generated-base64-secret"
# Optional:
# $env:GOOGLE_CLIENT_ID = "your-google-client-id.apps.googleusercontent.com"
# $env:RESEND_API_KEY = "re_xxxxxxxxx"
.\mvnw.cmd spring-boot:run
```

**Terminal 2 — frontend**

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`. Swagger UI is at `http://localhost:8080/swagger-ui.html`.

### Build & Lint Commands

```powershell
# Frontend type-check & production build
cd frontend
npm run lint
npm run build

# Backend compile & tests
cd tripsync-backend
.\mvnw.cmd test-compile
.\mvnw.cmd test
```

## 10. Troubleshooting

- **Google Sign-In button disabled:** Set `GOOGLE_CLIENT_ID` on the backend and restart. Check that `http://localhost:5173` is listed in Authorized JavaScript origins.
- **Invitation email shows `NOT_CONFIGURED` or `FAILED`:** Configure a valid `RESEND_API_KEY` and verified `RESEND_FROM_EMAIL`, then use **Resend** in the trip's Members modal.
- **MySQL connection errors:** Verify MySQL is running, database `tripsync` exists, and credentials match.
- **Balances don't change after marking paid:** By design, only `SETTLED` (receiver-confirmed) payments affect balances. Ask the receiver to click **Confirm received** in the trip's Expenses tab or notification link.

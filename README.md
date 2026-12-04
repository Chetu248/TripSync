# TripSync

## 1. Project Overview

TripSync is a full-stack trip planning and management application. Travelers can organize trips, collaborate with members, plan daily itineraries, view shared expense balances, and manage trip documents. The project contains a React frontend and a Spring Boot REST API backed by MySQL.

## 2. Key Features

- Account registration, JWT login, and password changes
- Trip dashboard, trip creation, editing, and deletion
- Trip member management and email invitations
- Daily itineraries and activity display
- Shared expense balances
- Trip document upload, download, and deletion
- In-app notifications
- Admin user management

## 3. Technologies Used

**Frontend**
- React 18, TypeScript, Vite
- Tailwind CSS
- React Router
- Axios and TanStack Query
- React Hook Form and Zod
- Zustand, Lucide React, date-fns, Sonner

**Backend**
- Java 23 and Spring Boot 4.1.2
- Spring MVC, Spring Security, Spring Data JPA, Bean Validation
- JWT (JJWT)
- MySQL and Flyway
- SpringDoc OpenAPI
- Resend API for invitation emails

## 4. Project Architecture

```text
Browser
  └── React/Vite frontend (localhost:5173)
        └── Vite proxy for /api, /auth, /actuator
              └── Spring Boot REST API (localhost:8080)
                    ├── JWT bearer authentication
                    ├── feature-based services and repositories
                    ├── MySQL persistence
                    ├── local document storage
                    └── Resend invitation email integration
```

The frontend keeps API requests in service modules and uses TanStack Query for server state. The backend is organized by domain (trips, users, itinerary, expenses, documents, invitations, notifications, and settlements). JWTs are sent using `Authorization: Bearer <token>`. There is no backend refresh-token or logout endpoint.

## 5. Folder Structure

```text
TripSync/
├── README.md
├── frontend/
│   ├── src/
│   │   ├── app/             # Router, guards, providers
│   │   ├── components/      # Shared layout and UI components
│   │   ├── features/        # Auth, dashboard, trips, profile, admin
│   │   ├── lib/             # API client, query client, utilities
│   │   ├── services/        # Typed backend API calls
│   │   ├── store/           # Client auth state
│   │   └── types/           # API contracts
│   ├── docs/                 # API inventory and test matrix
│   ├── package.json
│   └── vite.config.ts
└── tripsync-backend/
    ├── pom.xml
    └── src/
        ├── main/java/com/tripsync/tripsync_backend/
        │   ├── auth/
        │   ├── common/
        │   ├── config/
        │   ├── document/
        │   ├── expense/
        │   ├── invitation/
        │   ├── itinerary/
        │   ├── notification/
        │   ├── settlement/
        │   ├── trip/
        │   └── user/
        └── main/resources/application.properties
```

## 6. Prerequisites

- Node.js 18 or newer and npm
- Java 23 (as configured in the Maven project)
- MySQL server
- Network access to download Maven/npm dependencies on first build
- Optional: a Resend API key and verified sender address for invitation emails

Docker and Docker Compose are not required.

## 7. Installation and Setup

### Configure MySQL

Create a database, for example:

```sql
CREATE DATABASE tripsync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Configure the backend environment variables listed in the next section. The backend configuration uses `spring.jpa.hibernate.ddl-auto=update` by default. Flyway is enabled, with migrations expected under `tripsync-backend/src/main/resources/db/migration`.

### Install frontend dependencies

```powershell
cd "C:\path\to\TripSync\frontend"
npm install
```

Replace `C:\path\to\TripSync` with the actual location of this project.

## 8. Environment Variables

The backend reads these variables from its environment; defaults are defined in `tripsync-backend/src/main/resources/application.properties`.

| Variable | Purpose | Default / required |
|---|---|---|
| `SERVER_PORT` | Backend HTTP port | `8080` |
| `MYSQL_URL` | Full JDBC URL; overrides the host/database composition | Optional |
| `MYSQL_HOST` | MySQL hostname | `localhost` |
| `MYSQL_PORT` | MySQL port | `3306` |
| `MYSQL_DATABASE` | Database name | `tripsync` |
| `MYSQL_USERNAME` | Database user | `root` |
| `MYSQL_PASSWORD` | Database password | Set to your local MySQL password |
| `APP_JWT_SECRET` | Base64-encoded JWT signing secret | Replace the development default; at least 32 decoded bytes |
| `APP_JWT_EXPIRATION_MS` | Access-token expiry in milliseconds | `86400000` (24 hours) |
| `FLYWAY_ENABLED` | Enable Flyway | `true` |
| `JPA_DDL_AUTO` | Hibernate schema mode | `update` |
| `APP_INVITATION_BASE_URL` | Frontend URL placed in invitation emails | `http://localhost:5173` |
| `APP_INVITATION_EXPIRATION_HOURS` | Invitation lifetime | `48` |
| `RESEND_API_KEY` | Resend API key for email delivery | Optional for boot; required to send invitations |
| `RESEND_FROM_EMAIL` | Sender email address | `onboarding@resend.dev` |
| `APP_DOCUMENT_STORAGE_DIR` | Local document storage directory | `uploads/documents` |
| `APP_DOCUMENT_MAX_SIZE_BYTES` | Maximum uploaded file size | `10485760` (10 MiB) |
| `APP_DOCUMENT_REQUEST_MAX_SIZE_BYTES` | Maximum multipart request size | `10485760` |
| `APP_ADMIN_BOOTSTRAP_ENABLED` | Enable initial admin creation | `false` |
| `APP_ADMIN_EMAIL` | Initial admin email | Required when bootstrap is enabled |
| `APP_ADMIN_PASSWORD` | Initial admin password | Required when bootstrap is enabled |
| `APP_ADMIN_FULL_NAME` | Initial admin display name | `TripSync Admin` |

Generate a random Base64 JWT secret in PowerShell:

```powershell
$secretBytes = [byte[]](1..32 | ForEach-Object { Get-Random -Maximum 256 })
[Convert]::ToBase64String($secretBytes)
```

Do not use the example default signing secret outside local development, and do not commit real passwords, API keys, or signing secrets.

PowerShell environment variables are set for the current terminal session. Example:

```powershell
$env:MYSQL_PASSWORD = "your-local-mysql-password"
$env:APP_JWT_SECRET = "paste-your-generated-base64-secret"
```

For frontend development, `VITE_API_BASE_URL` is empty by default so Vite proxies requests to `http://localhost:8080`. Set it only if you need to call the backend directly, for example `VITE_API_BASE_URL=http://localhost:8080`. Direct browser requests are allowed by the backend CORS configuration for `http://localhost:5173` and `http://127.0.0.1:5173`.

## 9. How to Run the Project

Open two PowerShell terminals.

**Terminal 1 — backend**

```powershell
cd "C:\path\to\TripSync\tripsync-backend"
$env:MYSQL_PASSWORD = "your-local-mysql-password"
$env:APP_JWT_SECRET = "your-generated-base64-secret"
.\mvnw.cmd spring-boot:run
```

**Terminal 2 — frontend**

```powershell
cd "C:\path\to\TripSync\frontend"
npm run dev
```

Open `http://localhost:5173`. The backend runs at `http://localhost:8080`.

Useful frontend commands:

```powershell
npm run build
npm run lint
npm run preview
```

Backend tests can be run with:

```powershell
cd "C:\path\to\TripSync\tripsync-backend"
.\mvnw.cmd test
```

Swagger UI is available at `http://localhost:8080/swagger-ui.html`; health is at `http://localhost:8080/actuator/health`.

## 10. Troubleshooting

- **Backend cannot connect to MySQL:** Confirm MySQL is running, the `tripsync` database exists, and `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USERNAME`, and `MYSQL_PASSWORD` are correct.
- **JWT startup error:** Set `APP_JWT_SECRET` to Base64-encoded data containing at least 32 bytes before starting the backend.
- **Backend starts but login fails:** Register an account through the frontend or enable admin bootstrap with valid `APP_ADMIN_EMAIL` and `APP_ADMIN_PASSWORD`.
- **Invitation requests fail to send email:** Configure a valid `RESEND_API_KEY` and sender email accepted by Resend. The API key is optional for startup but invitations invoke email delivery.
- **Frontend reports network errors:** Start the backend on port `8080`. If you change its port, update the proxy target in `frontend/vite.config.ts` or configure `VITE_API_BASE_URL`.
- **CORS errors:** Use the Vite proxy by leaving `VITE_API_BASE_URL` empty, or access the frontend through one of the configured local origins.
- **Document upload fails:** Check the configured size limits and ensure the backend process can write to `APP_DOCUMENT_STORAGE_DIR`.
- **Port already in use:** Change `SERVER_PORT` for the backend or the Vite `server.port` in `frontend/vite.config.ts`.
- **Maven/npm dependency download fails:** Check network access and retry the relevant Maven or npm command. Some private Maven repository metadata may log authorization warnings; investigate further if required artifacts cannot be downloaded.

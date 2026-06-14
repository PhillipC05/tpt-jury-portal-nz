# Secure Jury Duty Portal (app-jury-portal)

A digital jury summons management system for New Zealand courts, integrating RealMe for identity verification and eligibility assessment.

## Features

- **Digital Summons Dispatch** — Court staff issue summonses with secure tokens for juror claim via RealMe.
- **RealMe Login + Verified Identity** — Citizens claim their summons using RealMe authentication (Verified level required).
- **Eligibility Questionnaire** — Self-assessment based on NZ Jury Act 1981 criteria (citizenship, residency, convictions).
- **Summons Response** — Jurors can respond with "attend", "excuse", or "defer".
- **Excusal Management** — Jurors submit excusal requests; court staff review and approve/deny.
- **Panel Management** — Court staff create jury panels, assign jurors, and track panel status.
- **Court Staff Dashboard** — View all summons, manage panels, review excusals.

## Tech Stack

- **Backend**: Go 1.23, chi router, pgx (PostgreSQL)
- **Frontend**: Next.js 14, React 18, TypeScript
- **Auth**: RealMe SAML 2.0 (Verified identity)
- **Infrastructure**: Docker, docker-compose

## Architecture

```
tpt-jury-portal-nz/
├── cmd/server/main.go          # HTTP entrypoint
├── internal/
│   ├── models/jury.go           # Domain types (Summons, Questionnaire, Panel, Excusal)
│   ├── repository/jury_repo.go  # PostgreSQL data access
│   ├── services/
│   │   ├── summons.go           # Summons dispatch and response logic
│   │   ├── eligibility.go       # Eligibility checks (NZ Jury Act stubs)
│   │   └── panel.go             # Panel management and excusal review
│   └── handlers/
│       ├── juror.go             # Juror-facing endpoints
│       ├── court.go             # Court staff endpoints
│       └── auth.go              # RealMe authentication
├── migrations/001_init.sql      # Database schema
├── packages/
│   ├── realme-go/               # SAML 2.0 RealMe Go library
│   └── ui-shared/               # Shared React component library
├── web/                         # Next.js frontend
├── Dockerfile                   # Backend container
├── docker-compose.yml           # Full stack orchestration
└── README.md
```

## Getting Started

### Prerequisites

- Go 1.23+
- PostgreSQL 16+
- Node.js 20+ (for frontend)
- RealMe certificates (for production; mock IdP available for dev)

### Configuration

Environment variables (or `.env` file):

| Variable | Default | Description |
|----------|---------|-------------|
| `LISTEN_ADDR` | `:8080` | Server listen address |
| `DATABASE_URL` | `postgres://tptnz:tptnz_dev@localhost:5432/tptnz?sslmode=disable` | PostgreSQL connection string |
| `REALME_ENVIRONMENT` | `mts` | RealMe environment (`mts`, `prod`) |
| `REALME_CERT_FILE` | `certs/sp.crt` | SAML SP certificate path |
| `REALME_KEY_FILE` | `certs/sp.key` | SAML SP private key path |
| `REALME_ENTITY_ID` | `http://localhost:8080/auth/metadata` | SP Entity ID |
| `REALME_ACS_URL` | `http://localhost:8080/auth/callback` | Assertion Consumer Service URL |

### Running Locally

**1. Database**

```bash
createdb tptnz
psql -d tptnz -f migrations/001_init.sql
```

**2. Backend**

```bash
go mod download
go run ./cmd/server
```

**3. Frontend**

```bash
cd web
pnpm install
pnpm dev
```

**4. Docker**

```bash
docker-compose up --build
```

The API will be available at `http://localhost:8082` and the web UI at `http://localhost:3008`.

## API Endpoints

### Public
- `GET /summons/lookup/{token}` — Look up a summons by secure token

### Authentication (RealMe)
- `GET /auth/login` — Initiate RealMe login
- `GET /auth/callback` — RealMe SAML callback
- `GET /auth/logout` — Logout
- `GET /auth/metadata` — SAML metadata XML
- `GET /auth/status` — Check auth status

### Juror (requires RealMe Verified)
- `POST /summons/claim` — Claim a summons using token
- `GET /summons/my` — List summons for authenticated user
- `POST /summons/{id}/respond` — Respond to summons (attend/excuse/defer)
- `POST /summons/{id}/questionnaire` — Submit eligibility questionnaire
- `GET /summons/{id}/questionnaire` — Get questionnaire status

### Court Staff (requires RealMe Verified)
- `GET /court/summons` — List all summons
- `POST /court/summons` — Dispatch a new summons
- `GET /court/panels` — List all panels
- `POST /court/panels` — Create a new panel
- `GET /court/panels/{id}` — Get panel with members
- `POST /court/panels/members` — Add juror to panel
- `GET /court/excusals` — List pending excusals
- `POST /court/excusals/{id}/review` — Review excusal request

## Eligibility Criteria (NZ Jury Act 1981)

The portal implements stub checks for:
- Must be a New Zealand citizen or resident (s6)
- No disqualifying criminal conviction (imprisonment for 3+ years) (s7)
- Additional manual review for minor convictions

## RealMe Registration

To use this app with real RealMe identities (ITE or Production environments),
you must register a Service Provider with the Department of Internal Affairs.

### MTS (Messaging Test Site) — Development

1. Generate a self-signed certificate and key:
   ```bash
   mkdir -p certs
   openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
     -keyout certs/sp.key -out certs/sp.crt \
     -subj "/CN=localhost" -addext "subjectAltName=DNS:localhost"
   ```

2. In MTS, no formal registration is needed — use the mock IdP in
   `packages/realme-go/testenv/` for local development.

3. Start the mock IdP:
   ```bash
   cd packages/realme-go
   go run ./testenv/ -addr :8081
   ```

4. Configure the app to use the mock IdP:
   ```bash
   REALME_IDP_METADATA_URL=http://localhost:8081/metadata
   ```

### ITE (Integration Test Environment) — Pre-Production

1. Log in to the [RealMe Developer Portal](https://developers.realme.govt.nz/)
   and register a new service.
2. Submit your SP metadata XML (available at `GET /auth/metadata`) to DIA.
3. DIA will provide the ITE IdP metadata URL.
4. Generate a proper certificate (not self-signed) using the naming convention:
   `ite.{service-name}.{org-domain}.nz`
5. Configure environment variables:
   ```bash
   REALME_ENVIRONMENT=ite
   REALME_CERT_FILE=certs/ite.sp.crt
   REALME_KEY_FILE=certs/ite.sp.key
   REALME_IDP_METADATA_URL=<DIA-provided-ITE-url>
   ```

### Production

Follow the ITE steps above, substituting:
```bash
REALME_ENVIRONMENT=production
REALME_CERT_FILE=certs/prod.sp.crt
REALME_KEY_FILE=certs/prod.sp.key
REALME_IDP_METADATA_URL=<DIA-provided-prod-url>
```

Production use requires Ministry of Justice approval in addition to DIA registration.

## Testing

```bash
go test ./...
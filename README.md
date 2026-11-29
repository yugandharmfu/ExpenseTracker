# ExpenseTracker

A Java 21 / Spring Boot REST API for tracking expenses. H2 is a free embedded database; Hibernate creates and updates the `expenses` table on application startup. The database is stored in `./data/expense-tracker` and survives restarts.

The React frontend is in [frontend/](frontend/README.md). Start the backend first, then run `npm install` and `npm run dev` from `frontend/`.

## Run

Install Java 21 and Maven, then run from the project directory:

```bash
mvn spring-boot:run
```

The API listens on `http://localhost:8080`. The initial development login is `admin` / `change-me`. Set `APP_USERNAME`, `APP_PASSWORD`, and a strong Base64-encoded `JWT_SECRET` before deploying. The JWT secret must decode to at least 32 bytes. You can also set `JWT_EXPIRATION` (ISO-8601 duration, default `PT1H`), `DB_USERNAME`, `DB_PASSWORD`, and `SERVER_PORT`.

## Authentication

Get a token (the token endpoint is public so clients can authenticate):

```bash
curl -X POST http://localhost:8080/api/auth/token \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"change-me"}'
```

Pass the returned access token as `Authorization: Bearer <accessToken>` on all expense endpoints. Invalid or missing tokens receive `401 Unauthorized`.

## Expense API

| Method | Path | Description |
| --- | --- | --- |
| `POST` | `/api/expenses` | Add an expense |
| `GET` | `/api/expenses/{id}` | Fetch one expense |
| `PUT` | `/api/expenses/{id}` | Replace an expense |
| `DELETE` | `/api/expenses/{id}` | Delete an expense |
| `GET` | `/api/expenses` | Search expenses |

Expense JSON fields: `expenseName`, `date` (`YYYY-MM-DD`), `amount`, `expenseDoneBy`, `updatedBy`, and `place`. The response also includes generated `id`, `createdAt`, and `updatedAt` values.

```json
{
  "expenseName": "Lunch",
  "date": "2026-11-29",
  "amount": 250.00,
  "expenseDoneBy": "Asha",
  "updatedBy": "Asha",
  "place": "Bengaluru"
}
```

Search accepts any combination of `name`, `doneBy`, `place`, `from`, `to`, `minAmount`, and `maxAmount`, for example `GET /api/expenses?name=lunch&from=2026-11-01&to=2026-11-30&maxAmount=500`. Sorting supports `sortBy=date|amount|paidBy` and `direction=asc|desc`; for example `GET /api/expenses?sortBy=amount&direction=asc`. The default is `date` descending. Search results are paginated at five records per page with a zero-based `page` parameter, for example `GET /api/expenses?page=1&sortBy=date&direction=desc`. The response includes `content`, `page`, `size`, `totalElements`, `totalPages`, `first`, and `last`.

## Observability

Spring Boot Actuator and Micrometer expose health at `/actuator/health`, metric names at `/actuator/metrics`, and Prometheus scrape output at `/actuator/prometheus`. Health and Prometheus endpoints are public; other actuator endpoints require a JWT. Application methods log request and operation details without logging credentials or tokens.

Authenticated full-dataset exports are available at `GET /api/expenses/export/excel` and `GET /api/expenses/export/pdf`. The React UI includes matching buttons. Excel is generated with Apache POI and PDF with Apache PDFBox.

## Inspect the H2 database (development only)

The H2 browser console is disabled by default. Enable it only while developing by setting `H2_CONSOLE_ENABLED=true` and starting the application. For example, in PowerShell:

```powershell
$env:H2_CONSOLE_ENABLED = "true"
mvn spring-boot:run
```

Open `http://localhost:8080/h2-console` and connect with JDBC URL `jdbc:h2:file:./data/expense-tracker`, username `sa`, and a blank password (unless you configured database credentials). Click **Connect**, then run `SELECT * FROM EXPENSES;`. The table appears after the application has started and Hibernate has initialized the database. Do not enable the H2 console in production.


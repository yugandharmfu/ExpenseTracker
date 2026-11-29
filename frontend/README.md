# ExpenseTracker React frontend

## Start the applications

1. Start the Spring Boot backend from IntelliJ IDEA on port `8080`.
2. In this folder, install dependencies and start Vite:

   ```powershell
   npm install
   npm run dev
   ```

3. Open `http://localhost:5173` and sign in. The default development credentials are `admin` / `change-me` unless `APP_USERNAME` or `APP_PASSWORD` was set for the backend.

Vite proxies `/api` requests to `http://localhost:8080`. The login page calls `POST /api/auth/token`, keeps the access token in `sessionStorage`, and sends it as a Bearer token to the expense APIs. The expense list uses server-side pagination with five records per page and supports server-side sorting. The frontend also includes an overview, expense search and filters, create and edit forms, delete actions, and **Export PDF** / **Export Excel** buttons. Exports include all saved expenses, not only the current search results.

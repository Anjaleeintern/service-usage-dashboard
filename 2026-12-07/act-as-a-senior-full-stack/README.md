# Service Usage Dashboard

A small operations dashboard for daily request volume, service coverage, latency, and cost. It reads the supplied usage file through an Express API and displays the results in a responsive React table.

## Features

- Summary cards for total requests, active services, and the highest volume service.
- Service filter that updates the table and all summary metrics.
- Loading, error, and empty states; invalid values display as an em dash.
- Exact duplicate rows are excluded from the dashboard to avoid double counting. The API continues to return the source file as provided.

## Stack and structure

- React and Vite frontend (`src/`)
- Express API (`server/`)
- Source dataset (`data/service-usage.json`)
- Data handling tests (`test/`)

## Run

Install dependencies with `npm install`, then start the frontend and API together from the project root:

```sh
npm run dev
```

Open the Vite URL printed in the terminal. The API endpoint is `GET /api/usage` (available at `http://localhost:3001/api/usage` during development). The Vite development server proxies `/api` to Express.

## Data quality

The source contains 241 rows from 2026-10-01 through 2026-10-30, covering eight services and four regions. It includes one exact duplicate, two null `p95_ms` values, one negative `cost_usd`, and one `Payments-API` spelling that differs only by capitalization. Dates are valid ISO calendar dates; required fields are present. The dashboard drops exact duplicates from display and calculations, groups service names without regard to case, displays null or negative numeric values as `—`, and excludes invalid numeric values from summaries. It does not alter the source records. The API serves the original array.

## Checks performed

- `npm test` — data normalization, duplicate removal, metric calculation, date validation, and numeric validation.
- `npm run build` — Vite production build.
- API and service-filter checks were performed against the provided dataset.

With more time, I would add a date range filter and pagination for larger datasets.

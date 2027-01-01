# TableTurn – Menu Management Backend

A backend application for managing restaurant menu data, base preparations, outlet pricing, menu availability, customer choices, and portion sizes.

## Tech Stack

- Node.js 22
- TypeScript
- Express.js
- PostgreSQL
- Prisma ORM
- ExcelJS
- Git and GitHub

## Features

- Menu item management
- Brand-based menu organization
- Kitchen station and base preparation management
- Menu item and base preparation relationships
- Outlet-specific pricing
- Menu availability by day and time
- Customer choice groups and options
- Portion size management
- Excel-based bulk menu import
- Database import verification

## Project Structure

```text
TableTurn/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── types/
│   └── server.ts
├── data/
├── generated/
├── .env
├── .gitignore
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd TableTurn
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://USERNAME:PASSWORD@localhost:5432/tableturn_db"
PORT=5000
```

Replace the database credentials with your local PostgreSQL credentials.

### 4. Generate Prisma Client

```bash
npx prisma generate
```

### 5. Apply database migrations

```bash
npx prisma migrate deploy
```

### 6. Start the development server

```bash
npx tsx src/server.ts
```

## Excel Menu Import

The project supports importing menu data from the Excel workbook.

Expected workbook:

```text
data/BOWLFUL_BRANDS_MENU_09DEC.xlsx
```

Run the import script:

```bash
npx tsx src/scripts/import-menu.ts
```

The import processes:

- Menu items from the `ALL_BRANDS` sheet
- Base preparations from the `BASE_PREPS` sheet
- Menu item and base preparation relationships
- Source-row tracking and import information

The importer supports repeat execution without creating duplicate imported records.

## Database Verification

Run:

```bash
npx tsx src/scripts/verify-menu-import.ts
```

Expected imported records:

| Record Type             | Count |
| ----------------------- | ----: |
| Menu Items              |    40 |
| Base Preparations       |    24 |
| Menu-Base Relationships |    40 |

The verification script also checks duplicate SKU groups and shared base preparation relationships.

## API Endpoints

Base URL:

```text
http://localhost:5000
```

| Method | Endpoint                                            | Purpose                            |
| ------ | --------------------------------------------------- | ---------------------------------- |
| GET    | `/health`                                           | Server health check                |
| GET    | `/api/menu?companyId=bowlful-kitchens`              | Retrieve menu items                |
| POST   | `/api/menu`                                         | Create menu item                   |
| GET    | `/api/base-preparations?companyId=bowlful-kitchens` | Retrieve base preparations         |
| POST   | `/api/base-preparations`                            | Create base preparation            |
| GET    | `/api/outlet-prices/:menuItemId`                    | Retrieve outlet prices             |
| POST   | `/api/outlet-prices`                                | Create outlet price                |
| GET    | `/api/time-slots/:menuItemId`                       | Retrieve menu availability         |
| POST   | `/api/time-slots`                                   | Create availability slot           |
| GET    | `/api/menu-choices/:menuItemId`                     | Retrieve customer choices          |
| POST   | `/api/menu-choices/groups`                          | Create choice group                |
| POST   | `/api/menu-choices/options`                         | Create choice option               |
| GET    | `/api/portions/:menuItemId`                         | Retrieve portion sizes             |
| POST   | `/api/portions`                                     | Create portion                     |
| GET    | `/api/menu-item-bases/:menuItemId`                  | Retrieve linked base preparations  |
| POST   | `/api/menu-item-bases`                              | Link menu item to base preparation |

## Notes

- The Excel workbook is the source for the imported menu and base preparation records.
- Duplicate SKUs in the source workbook are preserved using source-sheet and source-row tracking.
- Outlet pricing, time slots, choice options, and portion information should be populated from confirmed business requirements.
- Database credentials must remain in `.env` and must never be committed to Git.

## Project Status

Menu management backend APIs, Excel import, and database verification implemented.

## Background Menu Import (BullMQ)

The application supports asynchronous Excel menu imports using Redis and BullMQ. Import processing runs in a separate worker instead of blocking the API server.

### Architecture

The background import flow is:

1. Submit an import job using the producer script.
2. BullMQ adds the job to the `menu-import` queue.
3. The worker retrieves and processes the job.
4. The Excel workbook is validated and imported into PostgreSQL.
5. Import progress and results are stored against the job.
6. Import reports are generated for review.

### Prerequisites

- Node.js
- PostgreSQL
- Redis
- Project dependencies installed
- Database and Redis environment variables configured

Configure Redis in `.env`:

```env
REDIS_URL="redis://127.0.0.1:6379"
```

If `REDIS_URL` is not provided, the application uses the local Redis address by default.

### Start the API Server

```bash
npm run dev
```

### Start the Background Worker

Open a separate terminal in the project directory:

```bash
npx tsx src/workers/menu-import.worker.ts
```

The worker listens for jobs in the `menu-import` queue.

### Submit a Menu Import Job

With Redis and the worker running, open another terminal:

```bash
npx tsx src/scripts/start-menu-import.ts
```

The producer submits the Excel import job to BullMQ.

Expected workbook:

```text
data/BOWLFUL_BRANDS_MENU_09DEC.xlsx
```

### Job Processing Configuration

The queue is configured with:

- Queue name: `menu-import`
- Maximum attempts: 3
- Retry strategy: Exponential backoff
- Completed jobs: Retained
- Failed jobs: Retained

### Job Status and Report APIs

Base URL:

```text
http://localhost:5000
```

| Method | Endpoint | Purpose |
| ------ | -------- | ------- |
| GET | `/api/menu-import/:jobId/status` | Retrieve job state, progress, and result |
| GET | `/api/menu-import/:jobId/report` | Retrieve job and database import reports |

Example requests:

```bash
curl http://localhost:5000/api/menu-import/12/status
```

```bash
curl http://localhost:5000/api/menu-import/12/report
```

The status endpoint returns job information such as:

- Job ID and processing state
- Progress information
- Import result
- Failed reason, if applicable
- Attempt count
- Processing and completion timestamps

The report endpoint returns the generated job report and database import report.

### Import Reports

Reports are generated in the local `data/` directory:

```text
data/
  menu-import-report-job-<jobId>.json
  menu-database-import-job-<jobId>.json
```

These files contain row-level import results, warnings, and database processing information.

### Import Tracking

The import process tracks:

- Total rows
- Successfully loaded rows
- Corrected rows
- Left-out rows
- Row-level warnings
- Database records created or processed

### Duplicate Prevention and Idempotency

The importer supports repeat execution without creating duplicate records.

Existing records are checked before updates are applied. Unchanged records are not unnecessarily updated, avoiding needless `updatedAt` changes.

Idempotency was verified by comparing database snapshots before and after repeating the same import. The following datasets remained identical:

- Brands
- Base preparations
- Menu items
- Menu-item/base-preparation relationships

### Verification Results

The background import was tested successfully with the project workbook.

| Metric | Result |
| ------ | -----: |
| Total menu rows | 40 |
| Loaded | 40 |
| Corrected | 0 |
| Left out | 0 |
| Base preparations | 24 |
| Menu-base relationships | 40 |
| Source-data warnings | 8 |

The eight warnings were related to unresolved thali assembly mappings and missing app prices in the source workbook. They did not prevent the 40 menu rows from being imported.

### Important Notes

- Start Redis before running the worker.
- Run the API server and worker in separate terminals.
- Keep database credentials and other secrets in `.env`.
- Do not commit `.env`, generated reports, database snapshots, or backups.
- The report API reads report files from the local `data/` directory.
- Protect job status and report endpoints with authentication before exposing them publicly.
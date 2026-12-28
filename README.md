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

# TableTurn – Menu Management & Order Recovery Backend

A backend application for managing restaurant menu data, base preparations, outlet pricing, menu availability, customer choices, portion sizes, and order processing.

The backend also includes a durable kitchen-update recovery mechanism that allows clients to retrieve missed order events after reconnecting.

## Tech Stack

- Node.js
- TypeScript
- Express.js
- PostgreSQL
- Prisma ORM
- ExcelJS
- Git and GitHub

## Features

### Menu Management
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

### Order Management
- Order creation with multiple menu items
- Outlet-specific order pricing
- Support for COUNTER, CAPTAIN, TABLE_QR and ORDER_DESK order sources
- OWN_SITE and APP pricing types
- Order status management
- Order item and pricing snapshots

### Kitchen Update Recovery
- Persistent order event storage
- Sequential event numbering
- Recovery of missed kitchen updates
- Cursor-based event retrieval
- Pagination support
- Duplicate prevention through cursor tracking
- Atomic order and event creation using database transactions
- Concurrent order creation support

## Project Structure

```text
TableTurn/
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── config/
│   ├── controllers/
│   │   └── order.controller.ts
│   ├── middleware/
│   ├── routes/
│   │   └── order.routes.ts
│   ├── scripts/
│   │   └── create-order-test-data.ts
│   ├── services/
│   │   └── order.service.ts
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

The API runs at:

```text
http://localhost:5000
```

## Excel Menu Import

The project supports importing menu data from an Excel workbook.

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

| Record Type | Count |
|---|---:|
| Menu Items | 40 |
| Base Preparations | 24 |
| Menu-Base Relationships | 40 |

The verification script also checks duplicate SKU groups and shared base preparation relationships.

## API Endpoints

Base URL:

```text
http://localhost:5000
```

### Health Check

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Server health check |

### Menu Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/menu?companyId=bowlful-kitchens` | Retrieve menu items |
| POST | `/api/menu` | Create menu item |
| GET | `/api/base-preparations?companyId=bowlful-kitchens` | Retrieve base preparations |
| POST | `/api/base-preparations` | Create base preparation |
| GET | `/api/outlet-prices/:menuItemId` | Retrieve outlet prices |
| POST | `/api/outlet-prices` | Create outlet price |
| GET | `/api/time-slots/:menuItemId` | Retrieve menu availability |
| POST | `/api/time-slots` | Create availability slot |
| GET | `/api/menu-choices/:menuItemId` | Retrieve customer choices |
| POST | `/api/menu-choices/groups` | Create choice group |
| POST | `/api/menu-choices/options` | Create choice option |
| GET | `/api/portions/:menuItemId` | Retrieve portion sizes |
| POST | `/api/portions` | Create portion |
| GET | `/api/menu-item-bases/:menuItemId` | Retrieve linked base preparations |
| POST | `/api/menu-item-bases` | Link menu item to base preparation |

### Order Management and Recovery

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/orders` | Create a new order |
| PATCH | `/api/orders/:orderId/status` | Update order status |
| GET | `/api/orders/recover-updates?after=0&limit=50` | Retrieve missed kitchen updates |

## Order Recovery Mechanism

The kitchen recovery mechanism uses a persistent event log stored in PostgreSQL.

Three main database models support the implementation:

**1. Order**

Stores the order information, including outlet, source, pricing type, total amount and current status.

**2. OrderUpdate**

Stores each order event with:
- Unique sequential event number
- Associated order ID
- Event type
- Order status
- Order snapshot
- Event creation timestamp

**3. Counter**

Maintains the sequential event counter used to allocate unique event numbers.

### Event Processing Flow

1. A new order is received through the order API.
2. The order and its `ORDER_CREATED` event are stored in a database transaction.
3. The counter allocates the next event sequence.
4. Order status changes generate additional events.
5. The kitchen client requests updates using its last processed sequence.
6. The API returns events with sequence numbers greater than the supplied cursor.
7. The client processes the returned events and stores its latest successfully processed cursor.

### Cursor-Based Recovery

Endpoint:

```http
GET /api/orders/recover-updates?after=0&limit=50
```

Parameters:

| Parameter | Description |
|---|---|
| after | Last successfully processed event sequence |
| limit | Maximum number of events requested |

Example response:

```json
{
  "success": true,
  "hasMore": true,
  "nextCursor": 2,
  "updates": [
    {
      "sequence": 1,
      "event": "ORDER_CREATED",
      "status": "PENDING"
    },
    {
      "sequence": 2,
      "event": "ORDER_STATUS_UPDATED",
      "status": "ACCEPTED"
    }
  ]
}
```

The example is abbreviated; actual responses also include event IDs, order IDs, snapshots and timestamps.

**Cursor rules:**

- Events are returned in ascending sequence order.
- Only events with sequence numbers greater than `after` are returned.
- `nextCursor` identifies the last returned event.
- `hasMore` indicates whether additional events are available.
- The client should persist its cursor only after successfully processing the corresponding events.
- After reconnecting, the client requests updates from its last committed cursor.

This allows clients to recover missed updates without replaying events they have already successfully processed.

## Testing and Verification

The order recovery implementation was tested using Postman and a Node.js concurrency test script.

### Test Results

| Test Case | Result |
|---|---|
| Create order | PASS |
| Update order status | PASS |
| Retrieve order creation event | PASS |
| Retrieve status update event | PASS |
| Recover an event created during simulated disconnection | PASS |
| Prevent replay using the processed cursor | PASS |
| Retrieve events using pagination | PASS |
| Verify sequential event numbering | PASS |
| Create five concurrent orders | PASS |
| TypeScript typecheck | PASS |

### Concurrent Order Test

The concurrency test sent five order requests simultaneously.

Recovered event sequences:

```text
[4, 5, 6, 7, 8]
```

Result:

```text
PASS: Unique, sequential event numbers.
```

Run the test script:

```bash
node test-concurrent-orders.js
```

Run TypeScript verification:

```bash
npm run typecheck
```

**Testing limitation:** The API-level recovery mechanism has been verified. Actual kitchen-screen integration and a live client disconnect/reconnect test remain to be completed.

## Notes

- The Excel workbook is the source for imported menu and base preparation records.
- Duplicate SKUs in the source workbook are preserved using source-sheet and source-row tracking.
- Outlet pricing, time slots, choice options and portion information should be populated from confirmed business requirements.
- Order events are stored persistently in PostgreSQL.
- Order creation and event creation are handled within the same database transaction.
- Database credentials must remain in `.env` and must never be committed to Git.

## Project Status

Menu management backend APIs, Excel import, database verification, order management APIs and cursor-based kitchen event recovery have been implemented.

API-level recovery, pagination, duplicate prevention and concurrent event sequencing have been tested successfully.

Live kitchen-client integration remains pending.
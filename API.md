# TableTurn – Order Management API

## Base URL

```text
http://localhost:5000
```

## 1. Create Order

**Endpoint**

```http
POST /api/orders
```

Creates a new restaurant order and records an `ORDER_CREATED` event in the recovery event log.

### Request Body

```json
{
  "outletId": "tableturn-test-outlet",
  "source": "COUNTER",
  "pricingType": "OWN_SITE",
  "items": [
    {
      "menuItemId": "MENU_ITEM_ID",
      "quantity": 2
    }
  ]
}
```

### Supported Values

**source**
- `COUNTER`
- `CAPTAIN`
- `TABLE_QR`
- `ORDER_DESK`

**pricingType**
- `OWN_SITE`
- `APP`

### Success Response

HTTP `201 Created`

The response contains the created order, its items, pricing information, total and current status.

Example:

```json
{
  "success": true,
  "order": {
    "id": "ORDER_ID",
    "outletId": "tableturn-test-outlet",
    "source": "COUNTER",
    "pricingType": "OWN_SITE",
    "total": "300",
    "status": "PENDING",
    "items": [
      {
        "menuItemId": "MENU_ITEM_ID",
        "name": "Test Veg Thali",
        "quantity": 2,
        "unitPrice": "150",
        "lineTotal": "300"
      }
    ]
  }
}
```

The example is illustrative; actual responses may contain additional fields.

## 2. Update Order Status

**Endpoint**

```http
PATCH /api/orders/:orderId/status
```

Updates the status of an existing order and records an `ORDER_STATUS_UPDATED` event.

### Request Body

```json
{
  "status": "ACCEPTED"
}
```

### Supported Status Transitions

```text
PENDING
  ├── ACCEPTED
  └── CANCELLED

ACCEPTED
  ├── PREPARING
  └── CANCELLED

PREPARING
  └── READY

READY
  └── COMPLETED
```

Invalid status transitions are rejected.

### Success Response

HTTP `200 OK`

The response contains the updated order with its new status.

## 3. Recover Missed Kitchen Updates

**Endpoint**

```http
GET /api/orders/recover-updates?after=0&limit=50
```

Retrieves previously stored order events that the kitchen client has not yet processed.

### Query Parameters

| Parameter | Required | Description |
|---|---|---|
| after | Yes | Last successfully processed event sequence |
| limit | No | Maximum number of events to retrieve; default 50, maximum 100 |

### Example Request

```http
GET /api/orders/recover-updates?after=2&limit=50
```

### Success Response

HTTP `200 OK`

```json
{
  "success": true,
  "hasMore": false,
  "nextCursor": 3,
  "updates": [
    {
      "id": "EVENT_ID",
      "sequence": 3,
      "orderId": "ORDER_ID",
      "event": "ORDER_CREATED",
      "status": "PENDING",
      "orderSnapshot": {
        "id": "ORDER_ID",
        "total": "150",
        "status": "PENDING"
      },
      "createdAt": "2026-12-31T18:10:51.927Z"
    }
  ]
}
```

The snapshot above is abbreviated for documentation.

### Response Fields

| Field | Description |
|---|---|
| success | Indicates whether the request succeeded |
| hasMore | Indicates whether additional events are available |
| nextCursor | Sequence number of the last returned event |
| updates | List of recovered order events |
| sequence | Unique sequential event number |
| event | Event type |
| orderSnapshot | Order data at the time of the event |

## 4. Event Types

| Event | Description |
|---|---|
| ORDER_CREATED | A new order was created |
| ORDER_STATUS_UPDATED | An existing order's status changed |

## 5. Recovery and Cursor Handling

The recovery API uses an incremental cursor.

For example:

1. Kitchen client processes event sequence 1.
2. Kitchen client stores cursor 1.
3. Connection is interrupted.
4. New orders or status updates are recorded.
5. Kitchen client reconnects.
6. Client requests:

```http
GET /api/orders/recover-updates?after=1&limit=50
```

7. API returns all available events with sequence numbers greater than 1.
8. Client processes the events in ascending order.
9. Client advances its cursor after successful processing.

This mechanism prevents already processed events from being returned again when the client resumes from its saved cursor.

### Pagination Example

First request:

```http
GET /api/orders/recover-updates?after=0&limit=2
```

Example response:

```json
{
  "success": true,
  "hasMore": true,
  "nextCursor": 2,
  "updates": [
    {
      "sequence": 1
    },
    {
      "sequence": 2
    }
  ]
}
```

Second request:

```http
GET /api/orders/recover-updates?after=2&limit=2
```

The client continues retrieving events from sequence 3 onward.

## 6. Database Implementation

The recovery mechanism uses three Prisma models.

### Order
Stores order details, outlet information, pricing and current status.

### OrderItem
Stores individual items associated with an order, including quantity and calculated pricing.

### OrderUpdate
Stores persistent order events, sequential numbers, event types, status and order snapshots.

### Counter
Maintains the global sequential event counter.

Order creation and corresponding event creation happen inside a Prisma database transaction.

The counter is incremented atomically to ensure unique sequential event numbers during concurrent order creation.

## 7. Validation

The API validates:
- Required order fields.
- Supported order sources.
- Supported pricing types.
- Non-empty order item lists.
- Positive integer quantities.
- Menu item existence and availability.
- Outlet-specific pricing.
- Valid order status transitions.
- Valid recovery cursor and pagination parameters.

## 8. Verification

The implementation has passed:
- Order creation tests.
- Order status update tests.
- Event recovery tests.
- Duplicate prevention tests.
- Pagination tests.
- Five concurrent order creation tests.
- TypeScript typechecking.

Actual kitchen-screen integration remains pending.
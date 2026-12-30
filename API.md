# TableTurn – Backend API Reference

**Project:** TableTurn – Kitchen Order and Dispatch System  
**Module:** Order Management & Event Recovery  
**API Version:** v1  
**Protocol:** HTTP/REST  
**Data Format:** JSON  
**Backend:** Node.js / Express.js  
**Database:** MongoDB

---

## 1. Overview

This document describes the backend API interfaces implemented for order management and order event recovery.

The APIs provide functionality for creating orders, updating order status, retrieving missed orders and recovering order-related events using cursor-based pagination.

## 2. Base Configuration

| Configuration | Value |
|---|---|
| Base URL | `http://localhost:5000` |
| API Prefix | `/api` |
| Content-Type | `application/json` |
| Response Format | JSON |

All endpoint paths in this document are relative to the configured base URL.

## 3. API Endpoint Summary

| # | Endpoint | Method | Description |
|---|---|---|---|
| 1 | `/api/orders` | POST | Create a new order |
| 2 | `/api/orders/:id/status` | PATCH | Update order status |
| 3 | `/api/orders/recover` | GET | Retrieve missed orders |
| 4 | `/api/orders/recover-updates` | GET | Retrieve missed order events |

---

## 4. Order Management APIs

### 4.1 Create Order

Creates a new order and records the associated order creation event.

| Property | Details |
|---|---|
| HTTP Method | POST |
| Endpoint | `/api/orders` |
| Content-Type | `application/json` |
| Success Code | 201 Created |

**Request Body**

```json
{
  "source": "COUNTER",
  "items": [
    {
      "menuItem": "6b28384e007dc013323258d0",
      "quantity": 1
    }
  ]
}
```

**Response**

```json
{
  "success": true,
  "message": "Order created successfully",
  "order": {
    "source": "COUNTER",
    "items": [
      {
        "name": "TEST - Veg Thali",
        "quantity": 1,
        "unitPrice": 150,
        "lineTotal": 150
      }
    ]
  }
}
```

**Processing:**
1. Validate the incoming order data.
2. Process the order creation request.
3. Persist the order.
4. Generate the corresponding order event.
5. Return the created order.

### 4.2 Update Order Status

Updates the status of an existing order and records the corresponding event.

| Property | Details |
|---|---|
| HTTP Method | PATCH |
| Endpoint | `/api/orders/:id/status` |
| Content-Type | `application/json` |
| Success Code | 200 OK |

**Path Parameters**

| Parameter | Type | Description |
|---|---|---|
| id | String | MongoDB order identifier |

**Request Body**

```json
{
  "status": "ACCEPTED"
}
```

**Processing:**
1. Identify the requested order.
2. Validate the requested status transition.
3. Update the order status.
4. Record the corresponding status-update event.
5. Return the updated order information.

---

## 5. Order Recovery APIs

### 5.1 Recover Missed Orders

Retrieves orders created after a specified order identifier.

| Property | Details |
|---|---|
| HTTP Method | GET |
| Endpoint | `/api/orders/recover` |
| Success Code | 200 OK |

**Query Parameters**

| Parameter | Type | Required | Description |
|---|---|---|---|
| after | String | No | Last processed order identifier |
| limit | Number | No | Maximum number of records |

**Request Example**

```http
GET /api/orders/recover?after=ORDER_ID&limit=50
```

**Response Structure**

```json
{
  "success": true,
  "message": "Missed orders recovered successfully",
  "count": 2,
  "hasMore": false,
  "nextCursor": "NEXT_ORDER_ID",
  "orders": []
}
```

**Behaviour:**

- Retrieves orders after the supplied cursor.
- Returns results in the configured order.
- Supports pagination.
- Provides the next cursor for subsequent requests.

### 5.2 Recover Missed Order Updates

Retrieves order events generated after a specified sequence number.

| Property | Details |
|---|---|
| HTTP Method | GET |
| Endpoint | `/api/orders/recover-updates` |
| Success Code | 200 OK |

**Query Parameters**

| Parameter | Type | Required | Description |
|---|---|---|---|
| after | Number | No | Last processed event sequence |
| limit | Number | No | Maximum number of events |

**Request Example**

```http
GET /api/orders/recover-updates?after=7&limit=50
```

**Response Example**

```json
{
  "success": true,
  "message": "Missed order updates recovered successfully",
  "count": 2,
  "hasMore": false,
  "nextCursor": 9,
  "updates": [
    {
      "sequence": 8,
      "event": "ORDER_CREATED",
      "status": "PENDING"
    },
    {
      "sequence": 9,
      "event": "ORDER_STATUS_UPDATED",
      "status": "ACCEPTED"
    }
  ]
}
```

**Response Fields**

| Field | Type | Description |
|---|---|---|
| success | Boolean | Indicates request success |
| message | String | Operation result |
| count | Number | Number of returned events |
| hasMore | Boolean | Indicates additional records |
| nextCursor | Number | Latest returned sequence |
| updates | Array | Recovered event records |

---

## 6. Event Tracking

Order-related operations generate persistent event records.

### Supported Event Types

| Event | Description |
|---|---|
| `ORDER_CREATED` | Generated when an order is created |
| `ORDER_STATUS_UPDATED` | Generated when an order status changes |

Each event maintains a sequential identifier to support ordered retrieval.

## 7. Cursor and Pagination

The backend supports two cursor mechanisms.

| Recovery Type | Cursor | Purpose |
|---|---|---|
| Order Recovery | Order ID | Retrieve subsequent orders |
| Event Recovery | Sequence Number | Retrieve subsequent order events |

### Example

Assume the event history contains:

| Sequence | Event |
|---:|---|
| 1 | ORDER_CREATED |
| 2 | ORDER_STATUS_UPDATED |
| 3 | ORDER_CREATED |
| 4 | ORDER_STATUS_UPDATED |
| 5 | ORDER_CREATED |

If the last processed sequence is `2`, the recovery request retrieves events starting from sequence `3`.

When pagination is enabled, the client continues retrieving records using the returned cursor until `hasMore` becomes `false`.

The consuming client should update its cursor only after successfully processing the returned events.

Duplicate event delivery must be handled through sequence-based deduplication.

---

## 8. Database Dependencies

The API implementation uses the following MongoDB collections.

| Collection / Model | Responsibility |
|---|---|
| Order | Stores order information |
| OrderUpdate | Stores order event history |
| Counter | Maintains sequential event numbering |

### Transaction Handling

Order persistence and associated event creation use transactional database operations to maintain consistency.

The transaction workflow requires MongoDB transaction support through an appropriately configured replica set or sharded cluster.

---

## 9. Error Handling

The API follows HTTP status codes to communicate request outcomes.

| HTTP Status | Meaning |
|---|---|
| 200 | Request processed successfully |
| 201 | Resource created successfully |
| 400 | Invalid request or parameters |
| 401 | Authentication required |
| 403 | Insufficient permissions |
| 404 | Requested resource not found |
| 409 | Resource or state conflict |
| 500 | Internal server error |

Actual error response structures depend on the corresponding route and error-handling middleware.

---

## 10. Integration Notes

The recovery endpoints are intended to support client-side recovery workflows.

The consuming application is responsible for:

- Maintaining the last successfully processed cursor.
- Requesting missed records when required.
- Processing events in sequence order.
- Preventing duplicate event processing.
- Handling pagination.
- Updating the cursor after successful processing.

The current implementation provides backend recovery interfaces. Automatic frontend reconnection and kitchen dashboard synchronization are separate integration responsibilities.

---

## 11. Implementation Scope

| Component | Status |
|---|---|
| Order creation API | Implemented |
| Order status update API | Implemented |
| Order recovery API | Implemented |
| Event recovery API | Implemented |
| Sequential event tracking | Implemented |
| Cursor-based pagination | Implemented |
| Transactional persistence | Implemented |
| Frontend reconnect workflow | Not included |
| Dashboard synchronization | Pending integration |

---

**Document:** API.md  
**Project:** TableTurn – Kitchen Order and Dispatch System  
**Module:** Backend Order Management and Recovery  
**Document Type:** Technical API Reference
# Order Recovery and Event Tracking

## 1. Overview

This module implements backend support for order recovery and event tracking in the TableTurn Kitchen Order and Dispatch System.

The implementation addresses scenarios where order updates may not be received by a client due to temporary network interruptions. Instead of depending entirely on real-time delivery, the backend maintains a persistent event history that allows clients to retrieve updates they may have missed.

The module covers:

- Order creation and status updates.
- Persistent order event tracking.
- Sequential event identification.
- Cursor-based event retrieval.
- Paginated recovery of missed updates.
- Transactional persistence of order and event records.
- Concurrent order creation handling.

**Scope:** Backend implementation and API-level verification. Frontend reconnect handling and dashboard synchronization are outside the scope of this implementation.

## 2. Implementation Overview

The recovery mechanism is based on persistent event records stored alongside the primary order data.

Whenever an order-related operation generates an event, the backend records the event with a unique sequence number. Clients can subsequently retrieve events created after their last successfully processed sequence.

### Processing Flow

1. An order request is received by the backend.
2. The order is validated and persisted.
3. A corresponding event record is created.
4. A sequential identifier is assigned to the event.
5. The event and associated order changes are committed to the database.
6. Clients can retrieve subsequent events using the recovery API.

This approach separates event persistence from event consumption and allows recovery without requiring the client to maintain a continuous connection.

## 3. API Reference

### 3.1 Order Creation

**Method:** `POST`

**Endpoint:** `/api/orders`

Creates a new order and records the corresponding creation event.

**Successful Response:** `201 Created`

Example:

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

### 3.2 Order Status Update

**Method:** `PATCH`

**Endpoint:** `/api/orders/:id/status`

Updates the status of an existing order.

A corresponding event is recorded to maintain the order's event history.

Example event:

```json
{
  "event": "ORDER_STATUS_UPDATED",
  "status": "ACCEPTED"
}
```

### 3.3 Order Recovery

**Method:** `GET`

**Endpoint:** `/api/orders/recover`

Retrieves orders created after a specified order cursor.

**Query Parameters:**

| Parameter | Description |
|---|---|
| after | Last processed order identifier |
| limit | Maximum number of records to retrieve |

Example:

`GET /api/orders/recover?after=<orderId>&limit=50`

The response includes the recovered records, pagination status and next cursor.

### 3.4 Order Event Recovery

**Method:** `GET`

**Endpoint:** `/api/orders/recover-updates`

Retrieves order events generated after a specified sequence number.

**Query Parameters:**

| Parameter | Description |
|---|---|
| after | Last successfully processed event sequence |
| limit | Maximum number of events to retrieve |

Example:

`GET /api/orders/recover-updates?after=7&limit=50`

**Sample Response:**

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

The `nextCursor` represents the latest sequence returned by the recovery operation.

## 4. Data Model

The implementation uses MongoDB for order persistence and event tracking.

### 4.1 Order

Maintains the primary order information.

Relevant fields include:

- Order source.
- Menu item references.
- Item quantities.
- Unit prices and line totals.
- Order status.
- Creation and modification timestamps.

### 4.2 OrderUpdate

Stores individual events associated with order operations.

| Field | Description |
|---|---|
| `_id` | Event document identifier |
| `sequence` | Sequential event number |
| `order` | Reference to the associated order |
| `event` | Event type |
| `status` | Order status |
| `orderSnapshot` | Order data captured with the event |
| `createdAt` | Event creation timestamp |

### 4.3 Counter

Maintains the sequence counter used for event numbering.

The counter provides a centralized mechanism for allocating sequence numbers during concurrent operations.

## 5. Cursor Management

Two cursor mechanisms are used for recovery.

**Order Recovery**

Uses the order identifier to retrieve orders created after the supplied cursor.

**Event Recovery**

Uses the sequential event number to retrieve subsequent order events.

For example:

| Event | Sequence |
|---|---:|
| Order created | 1 |
| Order accepted | 2 |
| Order created | 3 |
| Order status updated | 4 |
| Order created | 5 |

If the last processed sequence is `2`, the next recovery request retrieves events starting from sequence `3`.

### Pagination

Recovery APIs support pagination through the `limit` parameter.

The response provides:

- `count`: Number of records returned.
- `hasMore`: Indicates whether additional records are available.
- `nextCursor`: Cursor for the next recovery request.

The consuming client should advance its cursor only after successfully processing the returned events.

Event processing should also be idempotent, as previously delivered events may be returned again during recovery.

## 6. Verification and Testing

The backend functionality was verified through API-level testing.

### 6.1 Order Recovery

**Test objective:** Verify that orders created after a previously stored cursor can be retrieved.

**Procedure:**
1. Create an order.
2. Retain the current recovery cursor.
3. Create additional orders.
4. Request recovery using the previously retained cursor.

**Result:** Newly created orders were returned through the recovery endpoint.

### 6.2 Event Recovery

**Test objective:** Verify that order events are persisted and available through the recovery API.

**Procedure:**
1. Create an order.
2. Update its status.
3. Request event recovery using the previous sequence number.

**Result:** The corresponding creation and status-update events were available in the recovery response.

### 6.3 Pagination

**Test objective:** Verify cursor progression and pagination behaviour.

**Procedure:**
1. Generate multiple order events.
2. Request recovery with a limited result size.
3. Inspect `hasMore` and `nextCursor`.
4. Continue retrieval using the returned cursor.

**Result:** Recovery responses provided the information required to retrieve subsequent events.

### 6.4 Concurrent Order Creation

**Test objective:** Verify event persistence during simultaneous order creation requests.

**Test execution:** Five concurrent order creation requests were submitted.

**Observed results:**

| Parameter | Result |
|---|---|
| Requests submitted | 5 |
| Successful requests | 5 |
| HTTP response | 201 Created |
| Recovered creation events | 5 |
| Unique sequence numbers | Confirmed |
| Missing events in tested batch | 0 |

The recovery API returned five events with sequence numbers:

`8, 9, 10, 11, 12`

All five creation events were subsequently available through the recovery endpoint.

This verifies the tested concurrency scenario. It does not represent a full-scale performance or stress test.

## 7. Transaction Handling

Order persistence and associated event creation are treated as a single transactional operation.

This prevents an order from being committed without its corresponding event record when the operation fails.

The sequence counter is also updated within the transactional workflow.

MongoDB transaction support requires an appropriately configured replica set or sharded cluster.

## 8. Integration Considerations

The backend recovery APIs are intended to be consumed by the kitchen dashboard or other connected clients.

The client integration should:

- Maintain the last successfully processed event sequence.
- Request missed updates after connectivity is restored.
- Process events in sequence order.
- Handle duplicate events.
- Advance the cursor after successful processing.
- Continue pagination when `hasMore` is true.

The current implementation provides the backend recovery interfaces. Automatic client reconnection, event consumption and dashboard synchronization require separate frontend integration.

## 9. Current Scope and Limitations

| Area | Status |
|---|---|
| Order creation | Implemented |
| Order status tracking | Implemented |
| Persistent event history | Implemented |
| Sequential event numbering | Implemented |
| Cursor-based recovery | Implemented |
| Paginated event retrieval | Implemented |
| Transactional persistence | Implemented |
| Concurrent request verification | Tested (5 requests) |
| Frontend reconnect handling | Pending |
| Dashboard synchronization | Pending |
| Large-scale load testing | Not performed |

## 10. Summary

The implementation establishes a persistent event recovery mechanism for the TableTurn backend.

Order-related events are stored with sequential identifiers and can be retrieved through cursor-based APIs. Transactional persistence maintains consistency between order operations and event records, while pagination supports incremental recovery.

The backend functionality has been verified through order creation, status update, event recovery and concurrent request testing.

Frontend reconnect orchestration and dashboard integration remain separate implementation activities.
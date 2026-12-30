# TableTurn – Postman API Documentation

**Project:** TableTurn – Kitchen Order and Dispatch System  
**Module:** Order Management & Recovery  
**Environment:** Local Development  
**Base URL:** `http://localhost:5000`

---

## 1. API Overview

The following APIs cover order creation, status management and recovery of missed orders and order events.

### API Endpoint Reference

| # | API Name | HTTP Method | Endpoint | Purpose |
|---|---|---|---|---|
| 1 | Create Order | POST | `/api/orders` | Create a new customer order |
| 2 | Update Order Status | PATCH | `/api/orders/:id/status` | Update the status of an existing order |
| 3 | Recover Missed Orders | GET | `/api/orders/recover` | Retrieve orders created after a specified cursor |
| 4 | Recover Missed Order Updates | GET | `/api/orders/recover-updates` | Retrieve missed order events using sequence numbers |

---

## 2. API Details

### 2.1 Create Order

| Property | Value |
|---|---|
| Method | POST |
| Endpoint | `/api/orders` |
| Content-Type | `application/json` |
| Success Status | 201 Created |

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

**Supported Order Sources**

- COUNTER
- CAPTAIN
- TABLE_QR
- ORDER_DESK

**Expected Response**

```json
{
  "success": true,
  "message": "Order created successfully",
  "order": {
    "source": "COUNTER",
    "items": []
  }
}
```

---

### 2.2 Update Order Status

| Property | Value |
|---|---|
| Method | PATCH |
| Endpoint | `/api/orders/:id/status` |
| Content-Type | `application/json` |
| Success Status | 200 OK |

**Request Body**

```json
{
  "status": "ACCEPTED"
}
```

Replace `:id` with the actual order ID.

**Purpose**

Updates an existing order's status and records the corresponding event in the order update history.

---

### 2.3 Recover Missed Orders

| Property | Value |
|---|---|
| Method | GET |
| Endpoint | `/api/orders/recover` |
| Success Status | 200 OK |

**Query Parameters**

| Parameter | Type | Description |
|---|---|---|
| after | String | Last processed order ID |
| limit | Number | Maximum records to retrieve |

**Example Request**

```http
GET /api/orders/recover?after=ORDER_ID&limit=50
```

The `after` parameter is optional. The limit is capped at 100.

**Purpose**

Retrieves orders created after the supplied order cursor.

The response includes recovered orders and pagination information.

---

### 2.4 Recover Missed Order Updates

| Property | Value |
|---|---|
| Method | GET |
| Endpoint | `/api/orders/recover-updates` |
| Success Status | 200 OK |

**Query Parameters**

| Parameter | Type | Description |
|---|---|---|
| after | Number | Last processed event sequence |
| limit | Number | Maximum events to retrieve |

**Example Request**

```http
GET /api/orders/recover-updates?after=7&limit=50
```

**Purpose**

Retrieves order-related events recorded after the supplied sequence number.

**Example Response**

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

---

## 3. Postman Collection Structure

Recommended collection organization:

| Folder | Request | Method |
|---|---|---|
| Order Management | Create Order | POST |
| Order Management | Update Order Status | PATCH |
| Order Recovery | Recover Missed Orders | GET |
| Order Recovery | Recover Missed Order Updates | GET |

---

## 4. Testing Scenarios

| Test ID | Test Scenario | Method | Expected Outcome |
|---|---|---|---|
| TC-01 | Create a new order | POST | Order created successfully |
| TC-02 | Update order status | PATCH | Status updated successfully |
| TC-03 | Retrieve missed orders | GET | Subsequent orders returned |
| TC-04 | Retrieve missed events | GET | Events returned in sequence order |
| TC-05 | Verify pagination | GET | Correct cursor and pagination metadata |
| TC-06 | Repeat recovery request | GET | Existing events can be retrieved again |
| TC-07 | Concurrent order creation | POST | Concurrent requests processed and events recovered |

---

## 5. Postman Environment Variables

| Variable | Example Value |
|---|---|
| baseUrl | `http://localhost:5000` |
| orderId | Generated order ObjectId |
| lastSequence | `7` |
| limit | `50` |

Use the following URL format:

```text
{{baseUrl}}/api/orders
{{baseUrl}}/api/orders/{{orderId}}/status
{{baseUrl}}/api/orders/recover?limit={{limit}}
{{baseUrl}}/api/orders/recover-updates?after={{lastSequence}}&limit={{limit}}
```

---

## 6. Verification Results

| Test | Description | Result |
|---|---|---|
| TC-01 | Order Creation | Passed |
| TC-02 | Order Status Update | Passed |
| TC-03 | Missed Order Recovery | Passed |
| TC-04 | Missed Event Recovery | Passed |
| TC-05 | Pagination | Requires verification |
| TC-06 | Repeated Recovery | Requires verification |
| TC-07 | Concurrent Order Creation (5 requests) | Passed |

### Concurrent Request Verification

Five concurrent order creation requests were submitted.

Observed results:

- Successful responses: 5
- HTTP status: 201
- Recovered creation events: 5
- Unique sequence numbers: Confirmed
- Missing events in the tested batch: 0

---

## 7. Implementation Scope

This API documentation covers backend endpoints and their Postman verification.

Frontend automatic reconnection, client-side event consumption and kitchen dashboard synchronization are outside the current implementation scope.

---

**Document:** POSTMAN.md  
**Project:** TableTurn  
**Module:** Order Management & Recovery  
**Status:** Backend API Documentation
# TableTurn – API Testing Documentation

## 1. Environment Setup

Start the PostgreSQL database and TableTurn API server.

```bash
npx tsx src/server.ts
```

Base URL:

```text
http://localhost:5000
```

## 2. Prepare Test Data

Run:

```bash
npx tsx src/scripts/create-order-test-data.ts
```

The script prepares an isolated test brand, menu item and outlet pricing.

Use the generated menu item ID in subsequent requests.

## 3. Test Order Creation

**Method:** POST

**URL:**
```text
http://localhost:5000/api/orders
```

**Headers:**
```text
Content-Type: application/json
```

**Body:**
```json
{
  "outletId": "tableturn-test-outlet",
  "source": "COUNTER",
  "pricingType": "OWN_SITE",
  "items": [
    {
      "menuItemId": "cmybvn3oj00017koq9f0533zj",
      "quantity": 2
    }
  ]
}
```

Expected result: HTTP 201 Created.

Verify that the order contains the correct item, quantity, pricing and total.

## 4. Test Initial Event Recovery

**Method:** GET

```text
http://localhost:5000/api/orders/recover-updates?after=0&limit=50
```

Expected:
- `success: true`
- An `ORDER_CREATED` event.
- Sequential event number.
- Correct order snapshot.

## 5. Test Order Status Update

**Method:** PATCH

```text
http://localhost:5000/api/orders/ORDER_ID/status
```

Replace `ORDER_ID` with the ID returned during order creation.

**Body:**
```json
{
  "status": "ACCEPTED"
}
```

Expected result: HTTP 200 OK.

## 6. Verify Status Update Recovery

**Method:** GET

```text
http://localhost:5000/api/orders/recover-updates?after=1&limit=50
```

Expected:
- An `ORDER_STATUS_UPDATED` event.
- Status: `ACCEPTED`.
- Next cursor: `2`.

## 7. Simulate a Disconnected Kitchen Client

Use the following procedure:

1. Record the kitchen client's last processed cursor as `2`.
2. Do not request updates temporarily.
3. Create another order using the order creation endpoint.
4. Reconnect by requesting:

```text
http://localhost:5000/api/orders/recover-updates?after=2&limit=50
```

Expected:
- The new order appears in the response.
- Event sequence: `3`.
- Event type: `ORDER_CREATED`.
- Status: `PENDING`.

This verifies API-level recovery of an event created while the client was not requesting updates.

## 8. Test Duplicate Prevention

Send:

```text
GET http://localhost:5000/api/orders/recover-updates?after=3&limit=50
```

Expected:

```json
{
  "success": true,
  "hasMore": false,
  "nextCursor": 3,
  "updates": []
}
```

This confirms that no events after cursor 3 are currently available.

## 9. Test Pagination

First request:

```text
GET http://localhost:5000/api/orders/recover-updates?after=0&limit=2
```

Expected:
- Sequences 1 and 2.
- `hasMore: true`.
- `nextCursor: 2`.

Second request:

```text
GET http://localhost:5000/api/orders/recover-updates?after=2&limit=2
```

Expected:
- Sequence 3.
- `hasMore: false`.
- `nextCursor: 3`.

## 10. Test Concurrent Order Creation

Run the automated test script in CMD:

```bash
node test-concurrent-orders.js
```

The script sends five order creation requests concurrently and checks the recovered event sequences.

Verified output:

```text
Sending 5 concurrent order requests...
All 5 orders created successfully.
Recovered event sequences:
[ 4, 5, 6, 7, 8 ]
PASS: Unique, sequential event numbers.
```

## 11. TypeScript Verification

Run:

```bash
npm run typecheck
```

Expected: No TypeScript errors.

## 12. Test Summary

| Test | Result |
|---|---|
| Order creation | PASS |
| Status update | PASS |
| Event persistence | PASS |
| Missed event recovery | PASS |
| Duplicate prevention | PASS |
| Pagination | PASS |
| Concurrent order creation | PASS |
| Sequential event allocation | PASS |
| TypeScript verification | PASS |

## 13. Testing Limitation

The recovery API has been tested through Postman and automated HTTP requests.

A live kitchen-screen integration test involving an actual client disconnect and reconnect remains pending.
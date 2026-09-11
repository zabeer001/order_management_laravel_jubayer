# Order Show Service

`OrderShowService` powers the authenticated order detail API.

It is called by `OrderController@show` and returns one order with the related data needed by the dashboard order detail page.

## Route Flow

```text
GET /api/orders/{order}
  -> Laravel route model binding resolves Order
  -> OrderController@show
  -> OrderShowService::handle()
  -> OrderShowResource::make()
  -> ApiResponse::successResponse()
```

The route is protected by:

- `auth:api`
- `active_account`
- `throttle:60,1`

## Responsibility

This service is responsible for:

- receiving the route-bound `Order` model
- validating that the resolved order id is a valid positive integer
- loading the relationships required by the detail view
- delegating payload shaping to `OrderShowResource`
- returning the standard API response shape

The service should focus on preparing the order for display. Formatting and summary calculations belong in `OrderShowResource`.

## Loaded Relationships

The service loads:

- `customer`
- `creator:id,name,email`
- `items`
- `proformaInvoice`
- `deliveryChallans`
- `invoice.orders:id,invoice_id,order_number,status,delivery_status`
- `invoice.payments.creator:id,name`
- `invoice.creator:id,name`

The show endpoint intentionally loads more data than the order index endpoint because it supports a detail page with order sections, invoice details, payments, and fulfillment progress.

## Resource Payload

`OrderShowResource` shapes the response into four main areas:

- `order`: the full order model
- `sections`: grouped data for detail page sections
- `delivery_progress`: ordered, delivered, and remaining quantity totals
- `payment_summary`: invoice, paid, and due totals

Example response shape:

```json
{
  "success": true,
  "status": 200,
  "message": "Order fetched successfully.",
  "data": {
    "order": {},
    "sections": {
      "order_details": {},
      "order_items": [],
      "proforma_invoice": {},
      "delivery_challans": [],
      "invoice": {},
      "payments": []
    },
    "delivery_progress": {
      "ordered_qty": 0,
      "delivered_qty": 0,
      "remaining_qty": 0
    },
    "payment_summary": {
      "invoice_total": 0,
      "paid_total": 0,
      "due_total": 0
    }
  }
}
```

## Summary Calculations

Delivery progress is calculated from:

- ordered quantity: sum of `items.quantity`
- delivered quantity: sum of `deliveryChallans.delivery_qty`
- remaining quantity: ordered quantity minus delivered quantity, never below zero

Payment summary is calculated from:

- invoice total: `invoice.total_amount`
- paid total: sum of `invoice.payments.paid_amount`
- due total: invoice total minus paid total, never below zero

## Frontend Consumer

The main frontend API function is:

```text
resources/js/backend/pages/order/api/orderApi.js
```

The main page consumer is:

```text
resources/js/backend/pages/order/orderShow/OrderShowPage.jsx
```

That page uses TanStack Query with the key `['order-show', orderId]`, then stores the resolved payload in `useOrderShowStore` for the section components.

## Extension Guidelines

When adding more detail data:

1. Add the relationship to the service `load()` call.
2. Keep the selected columns narrow when loading nested relationships.
3. Add the shaped data to `OrderShowResource`.
4. Keep summary calculations in the resource unless they become complex enough for a dedicated domain service.
5. Update the frontend store and section components only for the data they actually render.
6. Add or update feature tests for the response shape and calculated totals.

When adding heavy nested data:

1. Prefer a separate endpoint if the data is not always needed on the order detail page.
2. Avoid loading large collections by default.
3. Use counts, summaries, or pagination when the nested data can grow.


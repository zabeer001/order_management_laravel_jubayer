# Order Index Service

`OrderIndexService` powers the authenticated order listing API.

It is called by `OrderController@index` and returns a paginated list of orders with customer, creator, and item-count data.

## Route Flow

```text
GET /api/orders
  -> OrderController@index
  -> OrderIndexService::handle()
  -> ApiResponse::successResponse()
```

The route is protected by:

- `auth:api`
- `active_account`
- `throttle:60,1`

## Responsibility

This service is responsible for:

- validating order-list query parameters
- building the order query
- applying search and filters
- eager loading lightweight relationship data
- paginating the result
- returning the standard API response shape

The controller should stay thin and only delegate to this service.

## Supported Query Parameters

| Parameter | Type | Rule | Purpose |
| --- | --- | --- | --- |
| `search` | string | nullable, max 100 | Searches order number, production order number, PO number, reference number, and customer name. |
| `customer_id` | integer | nullable, exists in `customers.id` | Filters orders for one customer. |
| `invoice_id` | integer | nullable, exists in `invoices.id` | Filters orders attached to one invoice. |
| `status` | string | nullable, max 50 | Filters by order status. |
| `delivery_status` | string | nullable, max 50 | Filters by delivery status. |
| `date_from` | date | nullable | Filters orders from this `order_date`. |
| `date_to` | date | nullable, after or equal to `date_from` | Filters orders up to this `order_date`. |
| `per_page` | integer | nullable, min 1, max 100 | Controls pagination size. Defaults to 15. |

## Query Shape

The service starts from `Order::query()` and eager loads:

- `customer:id,name,email,mobile`
- `creator:id,name`

It also adds:

- `items_count`

This keeps the list endpoint useful while avoiding heavy nested order details.

## Search Behavior

The `search` parameter checks:

- `order_number`
- `po_number`
- `reference_number`
- related `customer.name`

Search is wrapped in a grouped `where` closure so it combines correctly with the other filters.

## Response

Successful responses use the shared `ApiResponse` trait.

```json
{
  "success": true,
  "status": 200,
  "message": "Orders fetched successfully.",
  "data": {
    "data": [],
    "current_page": 1,
    "per_page": 15,
    "total": 0
  }
}
```

The `data` value is Laravel's paginator payload.

## Frontend Consumer

The main frontend consumer is:

```text
resources/js/backend/pages/order/api/orderApi.js
```

The dashboard order index page uses TanStack Query to fetch this endpoint and Zustand to manage local filter and pagination state.

## Extension Guidelines

When adding a new filter:

1. Add validation for the query parameter.
2. Apply the filter only when the validated value is present.
3. Keep the filter compatible with pagination and `appends($validated)`.
4. Update the frontend API URL builder if the dashboard should use the filter.
5. Add or update feature tests for the new filtering behavior.

When adding more relationships:

1. Select only the columns needed by the list view.
2. Prefer counts or summaries over loading large nested collections.
3. Keep detailed nested data in the order show endpoint instead of this index endpoint.

# API

Full contract: [`backend/openapi.yaml`](../backend/openapi.yaml), served at
`http://localhost:4000/api/docs`.

| Method and path                  | Who           | Notes                                                             |
| -------------------------------- | ------------- | ----------------------------------------------------------------- |
| `POST /api/auth/register`        | Anyone        | `{ name, email, password }`                                       |
| `POST /api/auth/login`           | Anyone        | `{ email, password }`                                             |
| `GET /api/auth/me`               | User          |                                                                   |
| `GET /api/events`                | User          | Upcoming, `page`, `limit`                                         |
| `GET /api/events/search`         | User          | `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` |
| `GET /api/events/:id`            | User          |                                                                   |
| `POST /api/events`               | Admin         |                                                                   |
| `PUT /api/events/:id`            | Admin         | Any subset of details                                             |
| `DELETE /api/events/:id`         | Admin         | 409 if bookings exist                                             |
| `POST /api/events/:id/add-seats` | Admin         | `{ "seats": 50 }`                                                 |
| `POST /api/events/:id/book`      | User          | `{ "tickets": 2 }`, optional `Idempotency-Key`                    |
| `GET /api/bookings/me`           | User          |                                                                   |
| `POST /api/bookings/:id/cancel`  | Booking owner |                                                                   |
| `GET /api/admin/events`          | Admin         | Includes past events                                              |
| `GET /api/admin/bookings`        | Admin         |                                                                   |

Authenticated calls send `Authorization: Bearer <accessToken>`. Success replies are
`{ "data": ... }`, with `meta` on paged lists. Errors are
`{ "error": { "code", "message", "details" } }` with status 400, 401, 403, 404, 409, 413, 429,
500, 502 or 503.

# Database design

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "has (trigger)"
  PROFILES ||--o{ BOOKINGS : makes
  EVENTS ||--o{ BOOKINGS : receives

  AUTH_USERS {
    uuid id PK
    text email UK
  }
  PROFILES {
    uuid id PK, FK
    text name
    text email UK
    user_role role
    timestamptz created_at
    timestamptz updated_at
  }
  EVENTS {
    uuid id PK
    text event_code UK
    text name
    text venue
    event_category category
    text description
    timestamptz event_date
    numeric ticket_price
    int total_seats
    int available_seats
    timestamptz created_at
    timestamptz updated_at
  }
  BOOKINGS {
    uuid id PK
    uuid user_id FK
    uuid event_id FK
    int tickets
    numeric unit_price_snapshot
    numeric total_price
    booking_status status
    text idempotency_key
    timestamptz booked_at
    timestamptz cancelled_at
  }
```

## Rules enforced by the database

- Unique event code, stored upper case.
- `0 <= available_seats <= total_seats`, price not negative, tickets positive.
- `total_price = unit_price_snapshot * tickets`.
- `cancelled_at` is set exactly when status is `cancelled`.
- `(user_id, idempotency_key)` is unique.
- Foreign keys from bookings restrict deletion.

## Access

| Role               | Used by                      | Access                                                      |
| ------------------ | ---------------------------- | ----------------------------------------------------------- |
| Owner (`postgres`) | Migrations and admin scripts | Everything                                                  |
| `app_api`          | Express                      | Read profiles; manage events; read, insert, update bookings |
| `authenticated`    | Supabase data API            | Read events, own profile, own bookings                      |
| `anon`             | Supabase data API            | Nothing                                                     |

Row Level Security is enabled on all three tables. The `app_api` policies allow all rows because
Express performs per-user authorization; RLS is the second layer for direct Supabase access.

Migrations are in `backend/drizzle`. Change `src/db/schema.ts`, then run
`npm run db:generate -w backend`. `0001_security.sql` is hand written.

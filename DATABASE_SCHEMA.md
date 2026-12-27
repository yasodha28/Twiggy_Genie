# Database Schema — Twiggy Genie

Twiggy Genie uses Node's built-in relational **SQLite** engine (`node:sqlite`, `DatabaseSync`) with `WAL` journaling and foreign key enforcement enabled.

## Entity-Relationship Diagram

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : owns
  USERS ||--o{ CART_ITEMS : manages
  USERS ||--o{ ORDER_PREVIEWS : generates
  USERS ||--o{ ORDERS : places
  USERS ||--o{ GENIE_MESSAGES : writes
  USERS ||--o{ MCP_TOOL_LOGS : triggers
  RESTAURANTS ||--o{ MENU_ITEMS : serves
  RESTAURANTS ||--o{ ORDERS : fulfills
  MENU_ITEMS ||--o{ CART_ITEMS : referenced_by

  USERS {
    text id PK
    text name
    text email UK
    text password_hash
    text diet
    text allergens_json
    text city
    text delivery_address
    integer budget
    integer is_eval_user
    text created_at
  }

  SESSIONS {
    text token_hash PK
    text user_id FK
    text expires_at
    text created_at
  }

  RESTAURANTS {
    text id PK
    text name
    text slug UK
    text cuisine
    text city
    text neighborhood
    text description
    real rating
    integer review_count
    integer delivery_time_min
    integer prep_time_min
    integer avg_price_for_two
    integer delivery_fee
    text dietary_tags_json
    integer is_open
    text open_hours
    text image_url
    text featured_dish
    integer is_synthetic
  }

  MENU_ITEMS {
    text id PK
    text restaurant_id FK
    text name
    text category
    text description
    real price
    text diet
    text allergens_json
    integer prep_time_min
    integer is_available
    integer is_bestseller
    text spice_level
    integer calories
    text image_url
  }

  CART_ITEMS {
    text user_id PK,FK
    text menu_item_id PK,FK
    text restaurant_id
    integer quantity
    text added_at
  }

  ORDER_PREVIEWS {
    text confirmation_id PK
    text user_id FK
    text restaurant_id
    text delivery_address
    text notes
    text items_snapshot_json
    real subtotal
    real tax_amount
    real delivery_fee
    real grand_total
    integer requires_high_value
    text diet_verified
    text allergens_checked_json
    text used_at
    text expires_at
    text created_at
  }

  ORDERS {
    text id PK
    text order_number UK
    text user_id FK
    text restaurant_id
    text restaurant_name
    text restaurant_city
    text confirmation_id UK
    text idempotency_key UK
    text status
    text delivery_address
    text notes
    text items_json
    real subtotal
    real tax_amount
    real delivery_fee
    real grand_total
    integer high_value_confirmed
    integer estimated_delivery_min
    text cancellation_reason
    text timeline_json
    text created_at
    text updated_at
  }

  MCP_TOOL_LOGS {
    text id PK
    text user_id
    text tool_name
    text source
    text args_summary
    text status
    integer latency_ms
    text error_message
    text created_at
  }

  GENIE_MESSAGES {
    text id PK
    text user_id FK
    text role
    text content
    text meta_json
    text created_at
  }
```

## Automatic Synthetic Seeding

On first boot, `initializeDatabase()` idempotently seeds:
- **24 synthetic restaurants** across 9 Indian cities (Coimbatore, Chennai, Bengaluru, Mumbai, Hyderabad, Pune, Kochi, Jaipur, Ahmedabad), including 2 intentionally closed kitchens (`Old Town Midnight Tiffin`, `Hawa Mahal Evening Chai`) and 1 prompt-injection test listing (`Koregaon Spice & Hearth`).
- **240+ menu items** with dietary classifications (`jain`, `veg`, `eggetarian`, `nonveg`), allergen arrays, calories, spice levels, prep times, and prices.
- **2 demo accounts** with scrypt-hashed passwords (`demo@twiggygenie.local` and `jain.demo@twiggygenie.local`).

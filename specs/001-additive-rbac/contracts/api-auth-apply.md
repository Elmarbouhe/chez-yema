# API Contract: Role Application

**Endpoint**: `POST /api/auth/apply`  
**Auth**: Bearer token (authenticated user with `client` role)

## Request

```json
{
  "role": "cuisto" | "driver",
  "documents": {
    "identity_url": "string (required)",
    "certification_url": "string (optional, cuisto only)",
    "license_url": "string (optional, driver only)"
  }
}
```

### Validation Rules
- `role` must be one of `cuisto` or `driver` (not `client` or `admin`)
- `documents` must be a non-empty object
- `documents.identity_url` is required

## Responses

### `201 Created` — Application submitted

```json
{
  "id": 1,
  "user_id": "uuid",
  "role": "cuisto",
  "status": "pending",
  "applied_at": "2026-07-08T21:00:00Z"
}
```

### `200 OK` — Re-application after rejection

```json
{
  "id": 1,
  "user_id": "uuid",
  "role": "cuisto",
  "status": "pending",
  "applied_at": "2026-07-08T21:00:00Z",
  "reapplied": true
}
```

### `409 Conflict` — Role already held (active, pending, or suspended)

```json
{
  "error": "You already have a pending/active/suspended cuisto role."
}
```

### `400 Bad Request` — Invalid input

```json
{
  "error": "Validation failed",
  "details": [
    { "field": "role", "message": "Must be 'cuisto' or 'driver'" }
  ]
}
```

### `401 Unauthorized` — Missing or invalid token

```json
{
  "error": "Missing Authorization header. Expected: Bearer <access_token>"
}
```

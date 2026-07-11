# API Contract: User Profile & Roles

**Endpoint**: `GET /api/auth/me`  
**Auth**: Bearer token (any authenticated user)

## Request

No request body. The user is identified from the Bearer token.

## Responses

### `200 OK` — Profile with roles

```json
{
  "id": "uuid",
  "full_name": "Yahia El Marbouh",
  "phone": "+33612345678",
  "avatar_url": "https://...",
  "city": "Paris",
  "roles": [
    {
      "role": "client",
      "status": "active",
      "applied_at": "2026-07-01T10:00:00Z",
      "reviewed_at": "2026-07-01T10:00:00Z"
    },
    {
      "role": "cuisto",
      "status": "pending",
      "applied_at": "2026-07-05T14:30:00Z",
      "reviewed_at": null,
      "rejection_reason": null
    }
  ]
}
```

### Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | `uuid` | User's Supabase Auth ID |
| `full_name` | `string \| null` | Display name |
| `phone` | `string \| null` | Phone number |
| `avatar_url` | `string \| null` | Profile picture URL |
| `city` | `string \| null` | User's city |
| `roles` | `array` | All role rows for this user |
| `roles[].role` | `app_role` | The role type |
| `roles[].status` | `app_role_status` | Current status |
| `roles[].applied_at` | `timestamptz` | When applied |
| `roles[].reviewed_at` | `timestamptz \| null` | When last reviewed |
| `roles[].rejection_reason` | `string \| null` | Reason if rejected |

### `401 Unauthorized`

```json
{
  "error": "Missing Authorization header. Expected: Bearer <access_token>"
}
```

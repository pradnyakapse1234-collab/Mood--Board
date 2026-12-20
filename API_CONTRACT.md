# Mood Board – API Contract

**Version:** 1.0  
**Backend:** FastAPI + SQLAlchemy  
**Database:** Supabase PostgreSQL  
**Frontend:** React + TypeScript + Vite  
**Authentication:** JWT Bearer Token

## 1. Base configuration

- Local backend URL: `http://127.0.0.1:8000`
- API documentation: `/docs`
- Frontend development URL: `http://localhost:5173`
- API prefix: No global prefix. Use the exact routes below.
- JSON format: `application/json`
- Authentication header: `Authorization: Bearer <access_token>`

## 2. Authentication

### POST `/auth/register`

Request:

```
{
  "email": "user@example.com",
  "password": "Password123"
}
```

Response – 201:

```
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "user": {
    "id": 1,
    "email": "user@example.com"
  }
}
```

### POST `/auth/login`

Request:

```
{
  "email": "user@example.com",
  "password": "Password123"
}
```

Response – 200: Same structure as registration.

### GET `/auth/me`

Requires authentication.

Response – 200:

```
{
  "id": 1,
  "email": "user@example.com"
}
```

Logout is handled by clearing the stored frontend token. No server-side logout endpoint is required for this JWT implementation.

## 3. Boards

Every board belongs to its authenticated owner.

### GET `/boards`

Response – 200:

```
[
  {
    "id": 1,
    "title": "Summer Inspiration",
    "description": "Summer art collection",
    "created_at": "2026-12-20T10:00:00Z",
    "pin_count": 3
  }
]
```

### POST `/boards`

Request:

```
{
  "title": "Summer Inspiration",
  "description": "Summer art collection"
}
```

Response – 201: Created board object.

### GET `/boards/{board_id}`

Response – 200:

```
{
  "id": 1,
  "title": "Summer Inspiration",
  "description": "Summer art collection",
  "created_at": "2026-12-20T10:00:00Z",
  "pins": [
    {
      "id": 1,
      "artwork_id": 123,
      "title": "Artwork Title",
      "artist": "Artist Name",
      "image_url": "https://www.artic.edu/iiif/2/IMAGE_ID/full/843,/0/default.jpg",
      "note": "My inspiration",
      "created_at": "2026-12-20T10:00:00Z"
    }
  ]
}
```

### PUT `/boards/{board_id}`

Request:

```
{
  "title": "Updated title",
  "description": "Updated description"
}
```

Response – 200: Updated board object.

### DELETE `/boards/{board_id}`

Response – 204: No content.

Deleting a board also deletes its pins through database cascading.

## 4. Pins

A pin stores a snapshot of the external artwork details so saved boards remain usable even if the external API changes.

### POST `/boards/{board_id}/pins`

Request:

```
{
  "artwork_id": 123,
  "title": "Artwork Title",
  "artist": "Artist Name",
  "image_url": "https://www.artic.edu/iiif/2/IMAGE_ID/full/843,/0/default.jpg"
}
```

Response – 201: Created pin object.

Prevent duplicate artwork pins within the same board.

### PATCH `/pins/{pin_id}`

Request:

```
{
  "note": "My personal note"
}
```

Response – 200: Updated pin object.

### DELETE `/pins/{pin_id}`

Response – 204: No content.

## 5. Artwork search

### GET `/search?q=cats&page=1&limit=12`

Requires authentication.

Query parameters:

- `q`: Search text, required.
- `page`: Page number, default 1.
- `limit`: Number of results, default 12, maximum 30.

Backend calls the Art Institute of Chicago API:

`https://api.artic.edu/api/v1/artworks/search`

Use:

- `q` for search text.
- `page` and `limit` for pagination.
- `fields=id,title,artist_display,image_id,thumbnail`.

Construct image URLs using:

`https://www.artic.edu/iiif/2/{image_id}/full/843,/0/default.jpg`

Exclude artworks without an `image_id`.

Normalized response – 200:

```
{
  "results": [
    {
      "artwork_id": 123,
      "title": "Artwork Title",
      "artist": "Artist Name",
      "image_url": "https://www.artic.edu/iiif/2/IMAGE_ID/full/843,/0/default.jpg",
      "image_placeholder": "data:image/gif;base64,R0lGODlh..."
    }
  ],
  "page": 1,
  "limit": 12,
  "total": 100,
  "total_pages": 9
}
```

Use the upstream API's actual pagination metadata where available. Do not invent totals. `image_placeholder` is optional (`string | null`) and populated from `thumbnail.lqip` when available.

## 6. Database structure

### users

- id: Primary key
- email: Unique, required
- password_hash: Required
- created_at: Timestamp

### boards

- id: Primary key
- user_id: Foreign key → users.id
- title: Required
- description: Optional
- created_at: Timestamp

### pins

- id: Primary key
- board_id: Foreign key → boards.id
- artwork_id: External Art Institute artwork ID
- title: Required
- artist: Optional
- image_url: Required
- note: Optional
- created_at: Timestamp
- Unique constraint: `(board_id, artwork_id)`

Use cascading deletion for boards and their pins.

## 7. Error response format

Use consistent JSON errors:

```
{
  "detail": "Descriptive error message"
}
```

Expected status codes:

- 200: Successful request
- 201: Resource created
- 204: Resource deleted
- 400: Invalid request or duplicate pin
- 401: Missing or invalid authentication
- 403: Authenticated but not authorized
- 404: Resource not found
- 422: Validation error
- 500: Unexpected server error
- 502: External artwork API failure

Do not reveal whether an email exists during login failures.

## 8. Security and ownership

- Hash passwords using bcrypt.
- Never store plaintext passwords.
- Sign JWT tokens using a secret environment variable.
- Validate JWT on all protected endpoints.
- Verify board ownership for every board operation.
- Verify pin ownership through its parent board for every pin operation.
- Never trust a user ID supplied by the frontend.
- Never expose database credentials or JWT secrets to the frontend.
- Validate all incoming data.

## 9. Environment variables

Backend `.env`:

- `DATABASE_URL`
- `JWT_SECRET_KEY`
- `JWT_ALGORITHM`
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `FRONTEND_URL`

Frontend `.env`:

- `VITE_API_BASE_URL`

Frontend environment variables must not contain secrets.

## 10. Development rules

- Follow this contract exactly.
- Keep frontend and backend responsibilities separate.
- Do not rename routes or JSON fields without updating this contract and coordinating both sides.
- Use asynchronous UI updates without full page reloads.
- Include loading, empty and error states.
- Use responsive layouts.
- Keep implementation simple and maintainable.
- Do not add optional features until all mandatory assessment requirements work.
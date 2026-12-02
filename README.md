# EventHive API

A REST API for event creation, event search, ticket booking, and booking cancellation. It uses Express, TypeScript, PostgreSQL, and JWT authentication.

## Project Structure

```text
complete/
├── README.md
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   └── error.middleware.ts
    ├── modules/
    │   ├── auth/
    │   ├── event/
    │   └── booking/
    └── utils/
        └── appError.ts
```

## Links

- **Live API:** https://ph-eventhive-api.vercel.app.
- **Interview video:** 
video 1 : https://drive.google.com/file/d/1Wa6Dpa4gGHZW-U0Tt6exl_-mkkmeQxkG/view?usp=sharing
video 2 : https://drive.google.com/file/d/1xLpGtVtlIk4q_vqwzhwp3Hc_J8Kr1Dst/view?usp=sharing

## Getting Started

Use Node.js 22 or 24.

1. Open a terminal in the `eventhive-api/` folder.
2. Install the packages:

   ```bash
   npm install
   ```

3. Create `.env` and add your Neon PostgreSQL connection string and a secret JWT key. In PowerShell.
4. Start the development server:

   ```bash
   npm run dev
   ```

The server creates the database tables when it starts. The local API base URL is `http://localhost:8000/api/v1` when `PORT=8000`.

To compile TypeScript, run `npm run build`.

## Environment Variables

Example `.env.example`:

```env
PORT=8000
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE?sslmode=require
JWT_SECRET=replace_with_a_secret_key
JWT_EXPIRES_IN=7d
```

Keep your real `.env` private. Replace the database placeholders with your Neon connection details.

## API

### Base URL

```text
Local: http://localhost:8000/api/v1
Live:  https://ph-eventhive-api.vercel.app/api/v1
```

### Authentication

For protected routes, send the login token in the `Authorization` header:

```text
Authorization: Bearer <token>
```

The API also accepts the token without the `Bearer` prefix. Signup and login are public. Event creation requires an organizer. Booking routes require a logged-in user.

### Endpoints

| Method | Endpoint | Access | Request / behavior | Success response (`data`) |
| --- | --- | --- | --- | --- |
| `POST` | `/auth/signup` | Public | `name`, `email`, `password`; optional `role` (`attendee` or `organizer`) | `201`: user `id`, `name`, `email`, `role`, timestamps; password is never returned. Errors: `400`, `409`. |
| `POST` | `/auth/login` | Public | `email`, `password` | `200`: `token` and public user (`id`, `name`, `email`, `role`). Errors: `400`, `401`. |
| `POST` | `/events` | Organizer | `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` | `201`: event details, `available_seats`, `organizer_id`, timestamps. Errors: `400`, `401`, `403`. |
| `GET` | `/events` | Public | Optional `?search=text`; searches title/description; newest first | `200`: array of event details. No matches returns `[]`. |
| `GET` | `/events/:id` | Public | Event ID in the URL | `200`: event details and nested organizer (`id`, `name`, `email`). Errors: `400`, `404`. |
| `PATCH` | `/events/:id` | Event owner (organizer) | Send one or more of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` | `200`: updated event details. Sent fields change; seat changes recalculate available seats. Errors: `400`, `401`, `403`, `404`. |
| `DELETE` | `/events/:id` | Event owner (organizer) | Event ID in the URL | `200`: `null`. Confirmed bookings prevent deletion; cancelled bookings are removed with the event. Errors: `400`, `401`, `403`, `404`. |
| `POST` | `/bookings` | Logged-in user | `event_id`, `tickets_booked` | `201`: booking ID, event/user IDs, ticket count, total price, status, timestamps. Errors: `400`, `401`, `403`, `404`. |
| `GET` | `/bookings` | Logged-in user | No body; returns only the user's bookings, newest first | `200`: booking list with nested event (`id`, `title`, `date`, `location`). No bookings returns `[]`. |
| `PATCH` | `/bookings/:id/cancel` | Booking owner | Booking ID in the URL | `200`: booking details with status `cancelled`. Errors: `400`, `401`, `403`, `404`, `409`. |

### Request Examples

Sign up:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@example.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Create an event:

```json
{
  "title": "TypeScript Workshop",
  "description": "A practical workshop",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka",
  "total_seats": 50,
  "price": 1500
}
```

Book tickets:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

### Response and Error Codes

Successful responses use this format:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Errors use `success: false` and a message. Validation errors may also include an `errors` array.

- `200` — successful GET, PATCH, or DELETE
- `201` — resource created
- `400` — invalid input, insufficient seats, past event, or confirmed bookings prevent deletion
- `401` — missing or invalid token
- `403` — wrong role, not the owner, or organizer booking their own event
- `404` — event or booking not found
- `409` — email already registered or booking already cancelled
- `500` — unexpected server or database error

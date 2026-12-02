# Jakhro Foods — Online Food Ordering

React + Vite storefront with an Express API and PostgreSQL (stored under `backend/.pgdata` via PGlite — no Docker or separate Postgres install).

## Prerequisites

- Node.js 20+

## Quick start

1. **Install dependencies**

```bash
npm install
npm install --prefix backend
```

2. **Run the API** (terminal 1) — starts PostgreSQL in `backend/.pgdata`, applies schema, and seeds the menu on first run

```bash
npm run dev:api
```

3. **Run the frontend** (terminal 2)

```bash
npm run dev
```

Open the Vite URL (usually http://localhost:5173). API requests are proxied to http://localhost:3001.

Optional: copy `backend/.env.example` to `backend/.env` and set a strong `JWT_SECRET` before production.

## Backend API

| Area | Endpoints |
|------|-----------|
| Health | `GET /api/health` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Products | `GET /api/products`, `GET /api/products/:id`, `PATCH /api/products/:id/inventory` |
| Cart (signed in) | `GET/PUT/DELETE /api/cart`, `DELETE /api/cart/lines/:lineKey` |
| Orders | `POST /api/orders`, `GET /api/orders` (signed in), `GET /api/orders/:id`, `PATCH /api/orders/:id/status` |

## Features

- Browse menu loaded from PostgreSQL (local fallback if API is down)
- Sign up / sign in with JWT; cart syncs to the database when signed in
- Checkout creates orders in PostgreSQL and decrements product stock
- Order history for signed-in users; track any order by ID
- Shopping bag and guest checkout (orders stored without `user_id`)

## Build

```bash
npm run build
npm run preview
```
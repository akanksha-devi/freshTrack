# FreshTrack: Food Inventory and Expiry Tracker

Track groceries, catch expiry dates early and record what you use. Full-stack MERN application, built in phases.

Repository: https://github.com/akanksha-devi/freshtrack

**Status: work in progress.** The backend (authentication, personal pantry, pantry CRUD, consumption tracking) and the React client (auth, dashboard, pantry pages) are complete. Shared households (screens, invitations, roles), recipes, the Food Rescue Engine, waste tracking, shopping list and analytics are planned (see Roadmap).

## Screenshots

### Landing page
![Landing page](docs/screenshots/landing.jpeg)

### Login
![Login page](docs/screenshots/login.jpeg)

### Dashboard
![Dashboard with live summary and items needing attention](docs/screenshots/dashboard.jpeg)

### Add an item
![Add item form](docs/screenshots/add-item.jpeg)

### Item details and usage
![Item details with Record use panel](docs/screenshots/item-detail.jpeg)

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), React Router 6, Bootstrap 5, Axios |
| Backend | Node.js, Express 4, REST API under `/api/v1` |
| Database | MongoDB Atlas, Mongoose 8 |
| Security and validation | bcrypt, JWT in an httpOnly cookie, helmet, CORS, express-rate-limit, zod |
| Testing | Node's built-in test runner, Postman |

## What works today

- Register, log in and log out. Passwords are hashed with bcrypt and the session is a JWT in an httpOnly cookie.
- Pantry items: add, view, edit and delete, with search, filters (category, location, expiry status), sorting and pagination.
- Expiry status (fresh, expiring soon, expired, no date) calculated from dates on every request, using an alert window (default 3 days; the setting to change it comes with the Settings page in Phase 3).
- Record use of an item. Quantity can never go negative.
- Dashboard with live counts (in pantry, expiring soon, expired, low stock) and a "Needs attention" list.
- Validation on both client and server, confirmation dialogs, and loading, empty, error and not-found states.
- Responsive layout in a green, white and neutral theme.

## Architecture

```
React (Vite)  --Axios, cookies-->  Express API /api/v1  --Mongoose-->  MongoDB Atlas

request -> rate limit -> protect (who are you?) -> resolveScope (which data may you touch?)
        -> validate (zod) -> controller (HTTP only) -> service (business logic) -> model
                                   |
                       central error handler -> { success: false, error: { message } }
```

The backend is layered: routes wire middleware, controllers translate HTTP, services hold business logic and models define data. On the client, all HTTP calls live in `services/`, never in components.

## Key design decisions

| Decision | Why |
|---|---|
| Expiry status is computed on read, never stored | A stored status goes stale at midnight. One utility is the single source of truth, and status filters become date-range queries so the database and the display always agree. |
| Consume uses one atomic conditional update (`quantity >= requested`, then `$inc`) | Two simultaneous requests can never push stock below zero, even without transactions. |
| Inventory events are append-only and store the item name | History survives item deletion, ready for analytics. |
| Every query is scoped by the server | The client never supplies an `ownerId`; such fields are stripped by validation. |
| Sort fields whitelisted, search text escaped, query values typed by zod | Prevents NoSQL operator injection and arbitrary-field sorting. |
| Session cookie is httpOnly and SameSite | Not readable from JavaScript, which limits what an XSS bug can steal. |
| Transactions with a safe fallback | Atlas and replica sets get real transactions; a standalone local MongoDB falls back to individually safe operations. |

## Getting started

Requirements: Node.js 18 or newer, and a MongoDB database (a free MongoDB Atlas cluster works).

```bash
# 1. API (terminal 1)
cd server
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: set MONGODB_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000/api/v1/health

# 2. Client (terminal 2)
cd client
npm install
npm run dev                 # http://localhost:5173
```

In development, Vite proxies `/api` to the Express server, so the browser sees a single origin and the session cookie works without extra setup. If you use Atlas, add your current IP address under Network Access.

### Environment variables (server/.env)

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Connection string (required) |
| `JWT_SECRET` | Long random string, at least 16 characters (required) |
| `PORT` | API port (default 5000) |
| `CLIENT_URL` | Allowed CORS origin (default http://localhost:5173) |
| `SESSION_DAYS` | Session lifetime in days (default 7) |
| `COOKIE_SAMESITE` | `lax` (default), or `none` for cross-site hosting (forces Secure cookies) |
| `BCRYPT_ROUNDS` | Password hash cost (default 12) |

Generate a secret with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Never commit `.env`; it is listed in `.gitignore`.

The client has one optional variable, `VITE_API_URL`, for an API hosted at a different address.

## API

Base path `/api/v1`. Responses are `{ success, data, meta? }`, or `{ success: false, error: { message, details? } }`.

| Endpoint | Description |
|---|---|
| `POST /auth/register`, `/auth/login`, `/auth/logout` | Authentication; sets or clears the session cookie |
| `GET /auth/me` | Current user |
| `GET /pantry/items` | List with `search`, `category`, `location`, `status`, `sort`, `order`, `page`, `limit` |
| `POST /pantry/items` | Create item (quantity must be above 0) |
| `GET`, `PUT`, `PATCH`, `DELETE /pantry/items/:itemId` | Read, replace, partially update, delete |
| `POST /pantry/items/:itemId/consume` | Record use; 409 if more than available |
| `GET /pantry/expiring`, `/pantry/summary` | Items needing attention; dashboard counts |
| `POST`, `GET /households`, `GET`, `PATCH /households/:id` | Basic household endpoints (API only; no screens yet) |

## Pages

| Route | Page |
|---|---|
| `/` | Landing |
| `/login`, `/register` | Authentication |
| `/app/dashboard` | Summary and items needing attention |
| `/app/pantry` | Searchable, filterable list (filters live in the URL) |
| `/app/pantry/new`, `/app/pantry/:itemId`, `/app/pantry/:itemId/edit` | Add, details with "Record use", edit |
| `*` | Not found |

The other sidebar entries (Recipes, Shopping list, Waste, Analytics, Households, Settings) are marked "Soon" and open placeholder pages.

## Testing

```bash
cd server
npm test        # 26 automated tests, no database needed
```

The tests cover expiry boundary logic, validation rules (quantity, dates, whitelisted sort, weak passwords) and HTTP behaviour (protected routes reject anonymous requests and forged cookies, malformed JSON returns 400 without a stack trace, unknown routes return a JSON 404). Database-backed behaviour (CRUD, filtering, consumption limits, isolation between users) was tested manually with Postman. The client has no automated tests yet.

## Known limitations

- Expiry dates are compared by UTC day, so a status can change about 5.5 hours away from local midnight in India.
- Repeated fractional consumption (for example 0.1 at a time) can leave tiny rounding residues.
- Date labels are treated as labels only. The app never claims that food is safe.
- Not deployed yet.

## Roadmap

1. ✅ Backend: auth, personal pantry, consumption, expiry
2. ✅ React client: auth, dashboard, pantry pages
3. Households: invitations, roles, household switcher, settings
4. Recipes, the Food Rescue Engine, consumption history, waste tracking
5. Shopping list, analytics, external recipe API with fallback
6. Deployment, Postman collection, diagrams, report
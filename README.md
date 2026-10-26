# FreshTrack — Food Inventory & Waste Prevention (MERN)

**Status: Phase 1 complete (backend foundation).** Auth, personal/household scoping, and pantry CRUD + consume are implemented. React client, recipes, Food Rescue Engine, waste, shopping list and analytics come in later phases (see Roadmap).

## Architecture

```
React (Vite, Bootstrap)  --Axios (cookies)-->  Express API /api/v1  --Mongoose-->  MongoDB
                                                  |
   request -> rateLimit -> protect (who are you?) -> resolveScope (which data may you touch?)
           -> validate (zod) -> controller (HTTP only) -> service (business logic) -> model
                                                  |
                                      centralised errorHandler -> { success:false, error:{...} }
```

Layering rule: **routes** wire middleware, **controllers** translate HTTP, **services** hold business logic, **models** define data. Nothing else touches the database.

### Authentication vs authorization (two separate middleware)
- `protect` — authentication. Verifies a JWT stored in an **httpOnly, SameSite cookie** (not readable by JS, so XSS cannot steal it) and loads the user from the DB. Passwords are hashed with bcrypt (cost 12). Login returns one generic error for unknown email and wrong password.
- `resolveScope` — authorization. Builds `req.scope` server-side:
  - no household given → personal scope (`ownerId = req.user._id`)
  - `x-household-id` header (or `?householdId=`) → the user must be a **member in the database**, otherwise 404 (existence is not leaked)
  - roles: `owner`, `member` (read/write), `viewer` (read-only; blocked by `requireWrite`)
- The client never sends an `ownerId`; zod strips it, and every query is built from `req.scope.filter`.

### Key design decisions (good viva answers)
| Decision | Why |
|---|---|
| Expiry status computed on read, never stored | A stored status goes stale at midnight. `utils/expiry.js` is the single source of truth; list filters translate a status into a date-range query so DB filtering and display agree. |
| Personal XOR household via `scopePlugin` | Mongoose pre-validate hook guarantees exactly one of `ownerId`/`householdId`. |
| Consume uses one conditional atomic update (`quantity >= requested`, `$inc`) | Two concurrent requests can never drive stock negative, even without transactions. |
| `runInTransaction` with fallback | Atlas/replica sets get true transactions (item + event written together); a standalone local mongod falls back safely. |
| `InventoryEvent` is append-only and stores `itemName` | History/analytics survive item deletion. |
| Sort field whitelist + escaped regex search + zod-typed query | Prevents NoSQL operator injection and arbitrary-field sorting. |

## Setup
Requires Node 18+ and MongoDB (local, or a free MongoDB Atlas cluster).

```bash
cd server
cp .env.example .env        # then edit MONGODB_URI and JWT_SECRET
npm install
npm run dev                 # http://localhost:5000/api/v1/health
npm test                    # 26 tests, no database needed
```

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Connection string (required) |
| `JWT_SECRET` | Long random string (required, ≥16 chars) |
| `PORT` | API port (default 5000) |
| `CLIENT_URL` | Allowed CORS origin (default http://localhost:5173) |
| `SESSION_DAYS` | Cookie/JWT lifetime (default 7) |
| `COOKIE_SAMESITE` | `lax` (default) or `none` for cross-site hosting (forces Secure) |
| `BCRYPT_ROUNDS` | Hash cost (default 12) |

## API contract (base `/api/v1`)
Responses: `{ success, data, meta? }` or `{ success:false, error:{ message, details? } }`.

| Method & path | Status | Notes |
|---|---|---|
| POST `/auth/register`, `/auth/login`, `/auth/logout`; GET `/auth/me` | ✅ | Sets/clears session cookie |
| POST/GET `/households`, GET/PATCH `/households/:id` | ✅ | Create makes you owner; rename is owner-only |
| Invitations, member role change/removal | Phase 3 | |
| POST/GET `/pantry/items` | ✅ | GET query: `search, category, location, status, sort, order, page, limit` |
| GET/PUT/PATCH/DELETE `/pantry/items/:itemId` | ✅ | PUT = full replace, PATCH = partial |
| POST `/pantry/items/:itemId/consume` | ✅ | `{quantity, note?}`; 409 if more than available |
| GET `/pantry/expiring`, `/pantry/summary` | ✅ | `?days=5&includeExpired=true` |
| Recipes, waste, shopping list, analytics | Phases 4–5 | |

Switch to a household by adding header `x-household-id: <id>` to any `/pantry` request.

## Manual test checklist (Postman, needs MongoDB)
1. Register → note the `Set-Cookie`; `GET /auth/me` returns you. Logout → `/auth/me` is 401.
2. `POST /pantry/items` with `quantity: 0` or `-1` → 400. Valid body → 201 with `expiryStatus`.
3. Create items expiring yesterday / in 2 days / in 30 days; check `?status=expired|expiring_soon|fresh` and `GET /pantry/summary`.
4. `POST .../consume` with more than available → 409; within range → quantity drops.
5. Second user: `GET /pantry/items/<first user's id>` → 404.
6. Create a household as user A; as user B send `x-household-id: <A's household>` → 404.
7. Try `sort=passwordHash` → 400; try `ownerId` in a POST body → ignored.

## Verified vs not yet verified
- **Verified here:** all files load; 26 automated tests pass (expiry boundaries, validation rules, auth gate, malformed JSON, 404 shape, logout).
- **Not verified here:** anything that needs a live MongoDB (register → login round trip, CRUD, scope isolation, consume, transactions). Run the checklist above before moving on.

## Known limitations
- Expiry dates are compared by UTC day; a user in India may see a status flip ~5.5 hours off local midnight.
- Floating-point quantities (e.g. repeated 0.1 consumption) can leave tiny residues; rounding is a later refinement.
- Date labels are treated as labels only; the app never claims food is safe.

## Roadmap
1. ✅ Backend foundation (this milestone)
2. React client: Vite, router, layout, auth context, pantry pages
3. Invitations & member management, household selector
4. Recipe seed (20 recipes), matching, Food Rescue Engine, consumption history, waste
5. Shopping list, analytics, external recipe API with fallback
6. Polish, deployment, Postman collection, diagrams, report

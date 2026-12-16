# FreshTrack API

Base path `/api/v1`. JSON in, JSON out.
Success: `{ "success": true, "data": ..., "meta": ... }`. Failure: `{ "success": false, "error": { "message": "...", "code": "...", "details": [...] } }`.
Authentication is a session cookie set by login. Add the header `x-household-id: <id>` to work in a household instead of your personal pantry.
A Postman collection with 64 ready-made requests is in `docs/FreshTrack.postman_collection.json`.

Status codes used: 200 OK, 201 Created, 204 No Content, 400 validation failed, 401 not logged in, 403 not allowed for your role, 404 not found (also used for households you do not belong to), 409 conflict (duplicate, over-consumption, already done), 410 invitation expired or used, 429 too many attempts.

## Auth
| Method and path | Purpose |
|---|---|
| POST `/auth/register` | Create account, start session (201) |
| POST `/auth/login` | Start session |
| POST `/auth/logout` | End session |
| GET `/auth/me` | Current user |
| PATCH `/auth/me` | Update name, alert window (1 to 14), units, dietary preferences |

## Pantry (scoped to personal pantry or household)
| Method and path | Purpose |
|---|---|
| GET `/pantry/items` | List. Query: `search, category, location, status, sort, order, page, limit` |
| POST `/pantry/items` | Create (quantity must be above 0) |
| GET, PUT, PATCH, DELETE `/pantry/items/:itemId` | Read, replace, partial update, delete |
| POST `/pantry/items/:itemId/consume` | Record use; 409 if more than available |
| GET `/pantry/expiring` | Items needing attention. Query: `days, includeExpired` |
| GET `/pantry/summary` | Counts for the dashboard |
| GET `/pantry/history` | Inventory events. Query: `eventType, from, to, page, limit` |

## Households
| Method and path | Purpose |
|---|---|
| POST, GET `/households` | Create (you become owner), list yours |
| GET, PATCH `/households/:id` | View with members, rename (owner only) |
| GET, POST `/households/:id/invitations` | Owner lists or creates an invitation (token returned once) |
| DELETE `/households/:id/invitations/:invitationId` | Owner revokes |
| POST `/households/invitations/accept` | Body `{token}`; needs the invited email |
| PATCH `/households/:id/members/:userId` | Owner sets role `member` or `viewer` |
| DELETE `/households/:id/members/:userId` | Owner removes anyone but themselves; others may only leave |

## Recipes and Food Rescue
| Method and path | Purpose |
|---|---|
| GET `/recipes` | Catalogue. Query: `search, tag, maxMinutes, favorites, page, limit` |
| POST `/recipes/match` | Recipes ranked for the active pantry. Body: `dietary[], includeExpired, minCoverage, weights` |
| GET `/recipes/:recipeId` | Detail with per-ingredient availability |
| POST, DELETE `/recipes/favorites/:recipeId` | Save or unsave (per user) |
| GET `/rescue` | Priority-scored items. Query: `limit, horizonDays, wExpiry, wQuantity, wUsefulness` |

## Waste
| Method and path | Purpose |
|---|---|
| POST `/waste` | Record against a pantry item (reduces stock) or as free text |
| GET `/waste` | List. Query: `from, to, reason, page, limit` |
| GET `/waste/summary` | Totals, by reason, by category, top items (default last 30 days) |

## Shopping list
| Method and path | Purpose |
|---|---|
| GET, POST `/shopping-list` | Pending and bought items; add (duplicates rejected) |
| GET `/shopping-list/suggestions` | Low-stock items with a suggested amount |
| PATCH, DELETE `/shopping-list/:itemId` | Edit or mark bought; remove |
| POST `/shopping-list/:itemId/purchase` | Mark bought; with `addToPantry: true` it is added once only |

## Analytics (query: `from, to, unit=week|month`, range at most one year)
| Method and path | Purpose |
|---|---|
| GET `/analytics/dashboard` | Headline numbers |
| GET `/analytics/waste-trends` | Waste per period, by category, top items, totals |
| GET `/analytics/consumption` | Uses per period, inventory changes, top used items |
| GET `/analytics/expiry` | Current pantry by expiry status |

## Not implemented
`GET /recipes/external/search` (external recipe API) and household invitations by email. Both are listed under future work in the report.
